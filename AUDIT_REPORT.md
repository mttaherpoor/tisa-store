# گزارش ممیزی فنی و تجربهٔ کاربری TisaVista

**وضعیت:** بررسی کد + اجرای محلی Docker، ۶ نوامبر ۲۰۲۶  
**شاخه:** `codex/phase-1-audit`  
**دامنه:** کد محلی Django، templateها، تنظیمات، تست‌ها و دارایی‌های موجود

> پروژه با دستور `docker compose -f docker-compose-dev.yml up -d --build` اجرا و وضعیت Django و مسیرهای اصلی بررسی شد. ممیزی دقیق بصری responsive/keyboard به‌دلیل خطای اجرای Chrome در ابزار screenshot خودکار کامل نشد؛ یافته‌های UI ترکیبی از runtime HTTP، templateها، CSS و design lint هستند.

## نتیجهٔ اجرای محلی

| بررسی | نتیجه |
|---|---|
| Docker build | موفق؛ image بک‌اند ساخته شد. |
| PostgreSQL | کانتینر فعال و آمادهٔ اتصال؛ recovery خودکار shutdown قبلی با موفقیت انجام شد. |
| Migration | `No migrations to apply` |
| Django system check | بدون خطا: `0 issues` |
| Django dev server | فعال روی `http://127.0.0.1:8080/` |
| هوم‌پیج `/` | `200`، حجم پاسخ حدود 16 KB |
| وبلاگ `/blog/` | `200` |
| تماس `/contactus/` | `200`؛ با وجود پاسخ موفق، fence خام Markdown در template ایراد است. |
| `/product/list/` | `404`؛ این مسیر متعلق به پروژه نیست. مسیر صحیح فهرست `/products/` است. |

برای جلوگیری از ورود virtualenv محلی به build context و رفع خطای Docker روی Windows، فایل `backend/.dockerignore` اضافه شد. این تغییر فقط زیرساخت اجرای dev را اصلاح می‌کند و منطق برنامه را تغییر نمی‌دهد.

## خلاصه

TisaVista یک برنامهٔ Django server-rendered با PostgreSQL، django-allauth، پرداخت Zarinpal و ذخیره‌سازی MinIO/S3 است. مدل‌ها و بخش عمدهٔ منطق تجاری موجودند، اما API، OpenAPI و React هنوز در مخزن وجود ندارند.

پیشنهاد مورد تأیید برای ادامهٔ کار:

1. احراز هویت session-based فعلی حفظ شود و JWT اضافه نشود.
2. مهاجرت به‌شکل hybrid و تدریجی انجام شود؛ صفحات عمومی و مهم برای SEO فعلاً server-rendered بمانند.
3. پیش از API کردن جریان‌های حساس، ایرادهای امنیتی و checkout فعلی تثبیت شوند.
4. Django Admin مرجع مدیریت محتوا باقی بماند؛ APIهای عمومی عمدتاً read-only باشند.
5. قرارداد callback فعلی Zarinpal حفظ و پیاده‌سازی آن harden شود.
6. پیاده‌سازی React از **هوم‌پیج** آغاز شود.

## معماری فعلی

- Django 5.1.6 و Python 3.12 یا بالاتر؛ وابستگی‌ها در `backend/pyproject.toml`
- PostgreSQL 16 و تنظیمات Docker Compose
- احراز هویت django-allauth با session و تأیید ایمیل اجباری
- Bootstrap 5.3 و بخشی از وابستگی‌های CSS/فونت از CDN
- MinIO/S3 برای فایل‌های ویدیویی محافظت‌شده و URL امضاشده
- اپ‌ها: `core`, `products`, `cart`, `orders`, `payment`, `learning`, `blog`, `pages`, `persian_translate`
- DRF، React، OpenAPI، CORS و frontend build pipeline در مخزن دیده نشدند.

## موجودی دامنه و آمادگی API

| دامنه | مدل‌ها و قابلیت فعلی | آمادگی و محدودیت |
|---|---|---|
| حساب کاربری (`core`) | `CustomUser`, `Ticket`، پروفایل، تغییر رمز، پشتیبانی | API باید مالکیت user را در queryset و permission اعمال کند. |
| کاتالوگ (`products`) | `Category`, `Product`, `Comment`, `Wishlist` | فهرست فقط محصول فعال را نشان می‌دهد؛ جزئیات محصول فعال را محدود نمی‌کند. |
| رسانه (`products`, `core`) | `Video`, `VideoFile` و لینک موقت MinIO | دسترسی فایل در view بر پایهٔ سفارش پرداخت‌شدهٔ مالک کنترل می‌شود؛ قرارداد UI فعلی خراب است. |
| سبد (`cart`) | `Cart` در session و فرم quantity | منبع داده مدل نیست؛ API باید همان session را حفظ کند و قیمت را از backend بگیرد. |
| سفارش و پرداخت | `Order`, `OrderItem` و viewهای Zarinpal | حساس و آمادهٔ API write نیست؛ atomicity، idempotency و خطاپردازی نیاز به اصلاح دارند. |
| یادگیری (`learning`) | `LearningPath`, `LearningStep` | مناسب‌ترین دامنه برای API عمومی read-only؛ مسیر غیرفعال در viewهای فعلی پنهان است. |
| وبلاگ (`blog`) | `Category`, `Post`, `Comment` و PDF | فهرست پست‌های منتشرشده را می‌آورد؛ جزئیات draft را محدود نمی‌کند. |
| صفحات (`pages`) | `FAQ`، خانه، درباره، تماس | FAQ قابل خواندن است؛ مسیر ارسال ایمیل آزمایشی باید حذف/محدود شود. |
| ترجمه | فیلتر تبدیل اعداد فارسی | utility است، نه منبع API مستقل. |

## کاربران و دسترسی‌های پیاده‌سازی‌شده

- بازدیدکنندهٔ ناشناس: صفحات عمومی، کاتالوگ و cart session
- کاربر واردشده: checkout، پروفایل، wishlist، ثبت نظر و محتوای خریداری‌شده
- کارمند (`is_staff`): ایجاد مقاله و دستهٔ وبلاگ
- نویسندهٔ مقاله یا superuser: ویرایش/حذف طبق شروط viewها
- staff و superuser: Django Admin
- دسترسی به محتوای خریداری‌شده از نقش مجزا نمی‌آید؛ از وجود سفارش پرداخت‌شده نتیجه‌گیری می‌شود.

## صفحات و مسیرهای کاربر

### صفحات عمومی

| URL | صفحه/قابلیت | شواهد |
|---|---|---|
| `/` | هوم‌پیج: معرفی، بنیان‌گذاران، مسیرها، منابع، محصولات و FAQ | `backend/pages/views.py`, `backend/pages/templates/pages/home.html` |
| `/aboutus/` | داستان، تیم و معرفی | `backend/pages/templates/pages/aboutus.html` |
| `/contactus/` | فرم تماس و اطلاعات ارتباطی | `backend/pages/forms.py`, `backend/pages/templates/pages/contactus.html` |
| `/products/` و `/products/{slug}/` | فهرست و جزئیات محصول/دوره | `backend/products/urls.py`, `backend/products/views.py` |
| `/learning/` و `/learning/{slug}/` | فهرست مسیر و گام‌های یادگیری | `backend/learning/urls.py`, `backend/learning/views.py` |
| `/blog/` و `/blog/{slug}/` | فهرست، دسته‌بندی، مقاله و دیدگاه | `backend/blog/urls.py`, `backend/blog/views.py` |

### خرید و حساب

| URL | صفحه/قابلیت | محدودیت فعلی |
|---|---|---|
| `/cart/` | مشاهده و پاک‌کردن cart | حذف محصول در مسیر GET انجام می‌شود. |
| `/order/create/` | دریافت اطلاعات خریدار و ایجاد order/items | غیراتمیک است. |
| `/payment/process/`, `/payment/callback/` | ایجاد درخواست و تأیید پرداخت Zarinpal | error handling و callback شکننده هستند. |
| `/accounts/login/`, `/signup/`, `/password/...` | ورود، ثبت‌نام، تأیید ایمیل، بازیابی رمز | توسط django-allauth ارائه می‌شوند. |
| `/accounts/profile/` | پروفایل، سفارش‌ها، wishlist، امنیت و پشتیبانی | بخش‌های سفارش، wishlist و ticket در template placeholder هستند. |
| `/accounts/videos/{order_item_id}/` | فایل‌های آموزشی سفارش | قالب، endpoint دانلود متفاوتی را از URL واقعی صدا می‌زند. |

### مسیرهای واقعی پشتیبانی‌شده

- کشف دوره ← فهرست محصولات ← جزئیات ← افزودن به cart
- خرید ← ورود ← checkout ← ساخت سفارش و اقلام ← انتقال به Zarinpal ← callback و تأیید سرور
- دسترسی محتوای خریداری‌شده ← سفارش پرداخت‌شدهٔ کاربر ← فهرست ویدئو ← URL موقت MinIO
- یادگیری ← فهرست مسیر فعال ← جزئیات و گام‌ها ← پیوند اختیاری به محصول یا منبع خارجی
- مطالعهٔ وبلاگ ← فهرست منتشرشده ← مقاله ← ثبت نظر برای کاربر واردشده
- حساب ← تغییر پروفایل/رمز و ایجاد ticket؛ نمایش کامل تاریخچه در UI هنوز پیاده نشده است.

## یافته‌های UI/UX و دسترس‌پذیری

این موارد از خواندن کد به دست آمده‌اند و بازبینی بصری مرورگر محسوب نمی‌شوند.

### اولویت بالا

- **RTL و زبان سند نادرست تنظیم شده‌اند:** زبان پیش‌فرض تنظیمات فارسی است، اما سند پایه `lang="en" dir="ltr"` دارد. متن فارسی، ترتیب صفحه‌خوان و جهت کنترل‌ها ممکن است ناسازگار باشند. `backend/templates/_base.html:7` و `backend/config/settings.py:172`.
- **محتوای پروفایل ناقص نمایش داده می‌شود:** view سفارش‌ها و ticketها را فراهم می‌کند، اما template فقط متن placeholder دارد. `backend/core/views.py:36` و `backend/core/templates/core/profile.html:57`.
- **منوی Learning Paths به فهرست محصولات می‌رود:** لینک header به `product-list` اشاره دارد، نه `learning_path_list`. `backend/templates/header.html:51`.
- **تماس دارای markup خام اشتباه است:** فایل template با خط Markdown یعنی ```` ```django ```` آغاز و با ```` ``` ```` پایان می‌یابد. `backend/pages/templates/pages/contactus.html:1`.
- **فونت CSS با فونت‌های بارگذاری‌شده سازگار نیست:** CSS از `Vazir` نام می‌برد، در حالی که template پایه Inter/Vazirmatn و فایل‌های IRANSansX را دارد. `backend/static/css/style.css:1`, `backend/templates/_base.html:39`.
- **فایل تصویری پیش‌فرض محصول در static موجود نیست:** `Product.DEFAULT_IMAGE` به `images/defaults/default-product.jpg` اشاره می‌کند، اما چنین فایلی در فهرست assetها دیده نشد. `backend/products/models.py:43`.

### اولویت متوسط

- طراحی با Bootstrap card، shadow و heroهای gradient تکرار شده است؛ بخش‌های محصول، وبلاگ، cart و حساب تفاوت بصری کمی دارند.
- هوم‌پیج تصویر hero بزرگ و تصاویر تیم دارد؛ تصویر hero حدود ۲ مگابایت است و برای سرعت بهتر بهینه‌سازی می‌خواهد.
- چند صفحه عنوان‌های تکراری یا سلسله‌مراتب heading ضعیف دارند؛ contact دو `h1` رندر می‌کند و profile درون `main` اصلی، `main` دیگری دارد.
- پیوند سبد خرید فقط آیکون دارد و نام قابل‌دسترسی ندارد؛ برخی آیکون‌ها نیز معنای screen-reader پنهان نشده‌اند.
- فرم‌ها عمدتاً label/form field دارند و CSRF در templateها استفاده شده، ولی focus، اندازهٔ هدف لمسی و صفحه‌کلید در مرورگر آزمایش نشده‌اند.
- صفحه‌های server-rendered loading state ندارند؛ empty state در چند فهرست موجود است. در React باید loading، empty و error از ابتدا طراحی شوند.
- قیمت در چند template با `$` نشان داده می‌شود، اما backend قیمت را به‌صورت Toman نگه می‌دارد و برای Zarinpal به Rial تبدیل می‌کند؛ نمایش واحد باید یکدست شود.
- base template برای `og:image` و favicon به مسیرهایی اشاره می‌کند که در static بررسی‌شده دیده نشدند.

### بررسی ایستای design lint

اسکریپت lint طراحی روی ۳۴ فایل، ۸۸ failure و ۷ warning گزارش کرد: ۱۷ مورد gradient، ۶۳ shadow، ۴ divider ظریف و ۴ استفاده از ستارهٔ متنی برای امتیاز. این نتیجه ارزیابی الگوهای کد است و نمرهٔ نهایی کیفیت صفحه نیست.

## ایرادهای فنی و امنیتی

### بحرانی/بالا

1. **ارسال ایمیل با GET:** `/send-email/` بدون فرم یا احراز هویت، ایمیل ثابت می‌فرستد. این عملیات باید حذف یا به POST معتبر با کنترل CSRF منتقل شود. `backend/pages/urls.py:11`, `backend/pages/views.py:55`.
2. **تغییر wishlist با GET:** افزودن و حذف wishlist از مسیرهای GET انجام می‌شوند؛ این رفتار در برابر CSRF و crawler ناخواسته مناسب نیست. `backend/products/urls.py:21`.
3. **حذف cart item با GET:** مسیر حذف decorator `require_POST` ندارد. `backend/cart/urls.py:9`, `backend/cart/views.py:40`.
4. **جزئیات محصول غیرفعال عمومی است:** فهرست محصولات active را فیلتر می‌کند، ولی `ProductDetailView` queryset را محدود نکرده است. `backend/products/views.py:26`, `backend/products/views.py:43`.
5. **جزئیات draft وبلاگ عمومی است:** فهرست فقط `status="pub"` را می‌آورد، اما detail از queryset منتشرشده استفاده نمی‌کند. `backend/blog/views.py:24`, `backend/blog/views.py:40`.
6. **Checkout اتمیک نیست:** order و itemها جداگانه ذخیره می‌شوند؛ خطا می‌تواند سفارش نیمه‌کاره بسازد. cart نیز قبل از تأیید پرداخت پاک می‌شود. `backend/orders/views.py:19`.
7. **اتصال Zarinpal شکننده است:** timeout/exception و اعتبارسنجی ساختار پاسخ مشخص نیست؛ کد authority را قبل از بررسی خطا می‌خواند. شرط بررسی خطای callback نیز expression اشتباهی دارد. `backend/payment/views.py:43`, `backend/payment/views.py:51`, `backend/payment/views.py:85`.
8. **شروع پرداخت مالک سفارش را کنترل نمی‌کند:** view سفارش را فقط با شناسهٔ session می‌خواند و decorator ورود ندارد. پیش از API یا تغییر flow، مالکیت order باید server-side enforce شود. `backend/payment/views.py:14`.

### متوسط

- `Cart.add()` در حالت معمول مقدار quantity را جایگزین می‌کند، نه به آن اضافه؛ رفتار فعلی باید به‌عنوان business rule تثبیت شود. `backend/cart/cart.py:22`.
- فرم `OrderForm` فیلد address را در `fields` ندارد، در حالی که widget آن تنظیم شده و template قبلی انتظار آدرس داشت. `backend/orders/forms.py:5`.
- `PostListView` query پارامتر `category` می‌خواند، اما route دسته‌بندی `category_name` را در path قرار می‌دهد.
- `free_resources_url` پارامتر `free_resources=true` تولید می‌کند، اما view فهرست پست‌ها این پارامتر را اعمال نمی‌کند.
- احتمال N+1 در propertyهای `LearningPath.total_steps`, `total_projects`, `total_hours` و templateهایی که آن‌ها را برای هر مسیر می‌خوانند وجود دارد.
- CKEditor content با `|safe` نمایش داده می‌شود؛ دسترسی نویسندگان و پاک‌سازی HTML باید بررسی شود.
- `django-rosetta` و مسیر upload ویرایشگر در URL configuration هستند؛ دسترسی production باید بررسی و محدود شود.

## وضعیت تست و خط مبنا

- تست‌های `cart`, `orders`, `payment` و `core` تقریباً خالی‌اند.
- تست‌های products از ID در مسیر detail استفاده می‌کنند، درحالی‌که route با slug تعریف شده است.
- تست‌های blog به فیلد `auther` و نام routeهای قدیمی تکیه دارند؛ مدل فعلی `author` دارد.
- بعضی تست‌های pages انتظار template و متن قدیمی را دارند.
- تست‌های learning با مدل و scope فعال فعلی هم‌خوان‌ترند.
- تست کامل legacy اجرا نشد، چون چند مجموعه تست با مدل‌ها و routeهای فعلی ناسازگار و نیازمند بازنویسی‌اند. PostgreSQL محلی اجرا شد و Django system check بدون خطا بود.

## API و معماری پیشنهادی

### منابع پیشنهادی نسخهٔ اول

| منبع | عملیات پیشنهادی | کنترل اصلی |
|---|---|---|
| محصولات و دسته‌ها | فهرست/جزئیات read-only | فقط محصولات فعال؛ فیلتر و pagination محدود |
| مسیرهای یادگیری | فهرست/جزئیات read-only | فقط مسیر فعال؛ prefetch گام و محصول |
| پست و دستهٔ وبلاگ | فهرست/جزئیات read-only | فقط published؛ PDF و فیلدهای داخلی صریحاً کنترل شوند |
| FAQ | فهرست read-only | فیلدهای عمومی صریح |
| کاربر جاری | `GET /me/` | احراز هویت session |
| پروفایل و ticket | GET/PATCH و ایجاد محدود | مالکیت کاربر؛ فیلدهای admin فقط staff |
| سفارش | GET لیست/جزئیات | فقط سفارش‌های همان کاربر؛ اطلاعات درگاه پنهان |
| cart | خواندن، افزودن، تغییر تعداد و حذف | session، CSRF و قیمت محاسبه‌شده در backend |
| wishlist | خواندن، افزودن/حذف | مالکیت کاربر و متدهای unsafe با CSRF |
| پرداخت | action اختصاصی | مالکیت order، verify سرور، بدون retry خودکار |
| فایل ویدئو | فهرست و دریافت signed URL | مالک سفارش پرداخت‌شده؛ عدم افشای URL دائمی |

ساختار مرکزی پیشنهادی: `backend/apis/urls.py` برای `/api/v1/`؛ serializer/view/permission نزدیک اپ مربوطه. برای schema از `drf-spectacular` استفاده شود و routeهای `/api/schema/`, `/api/docs/`, `/api/redoc/` افزوده شوند.

## Frontend، SEO و طرح مهاجرت

- از Vite، React، TypeScript strict، pnpm، Tailwind، Axios و TanStack Query استفاده شود.
- اولین صفحهٔ React طبق تصمیم کاربر **هوم‌پیج** باشد.
- فاز اول هوم‌پیج باید به داده‌های واقعی موجود متصل شود؛ تا API کاتالوگ آماده شود، می‌توان آن را به‌عنوان React island در template Django نمایش داد تا SEO و URL فعلی حفظ شوند.
- صفحات عمومی محصول، یادگیری و وبلاگ تا تصمیم جداگانه دربارهٔ SSR/prerender در Django باقی بمانند.
- بخش‌های داده‌محور و تعاملی بعدی (پروفایل، cart، سفارش و protected content) پس از پایهٔ API مهاجرت کنند.
- session auth و same-origin حفظ شود؛ در درخواست‌های تغییردهنده CSRF token ارسال شود.
- فارسی/انگلیسی، `dir`، اعداد و تاریخ محلی در یک لایهٔ ترجمهٔ React هماهنگ شوند.
- OpenAPI باید از endpointهای واقعی تولید و اعتبارسنجی شود؛ schema منبع تولید typeهای فرانت‌اند باشد.
- frontend: Vitest/Testing Library برای اجزا و Playwright برای جریان‌های واقعی با دادهٔ ایزوله و پرداخت mock.
- deployment در فاز بعد routeهای `/api/v1/`، assetهای Vite، static/media، cookie و CSRF را روی same-origin سرو کند.

## نقشهٔ راه فازبندی‌شده

### فاز ۱ — ممیزی و تثبیت خط مبنا (گزارش حاضر)

- اجرای dev با Docker، ثبت معماری، مسیرها، نقش‌ها و جریان‌های واقعی
- ثبت ایرادهای امنیتی، checkout/payment، UI/UX، accessibility و تست
- خروجی: همین گزارش و فهرست اولویت‌بندی‌شده
- معیار خروج: تأیید دامنه و تصمیم‌های معماری ۱ تا ۶

### فاز ۲ — اصلاح ایرادهای بحرانی در Django موجود

**وضعیت اجرا: تکمیل‌شده روی شاخه `codex/phase-2-django-stabilization`**

خروجی نهایی فاز: mutationهای حساس فقط POST، محدودسازی محتوای غیرفعال، checkout اتمیک، cart تا تأیید پرداخت محفوظ، مالکیت سفارش و Zarinpal harden، RTL و مسیرهای UI اصلاح، پروفایل متصل به سفارش/wishlist/ticket واقعی و ۵۸ تست Django سبز.

- تبدیل mutationهای GET به POST + CSRF
- محدودکردن product غیرفعال و blog draft
- atomic کردن checkout و جلوگیری از پاک‌شدن زودهنگام cart
- enforce مالکیت سفارش و harden کردن Zarinpal با timeout، exception handling و idempotency
- رفع خطاهای route و placeholderهای پروفایل، RTL، واحد قیمت و template تماس
- معیار خروج: جریان خرید فعلی پایدار و تست‌های regression سبز

### فاز ۳ — پایهٔ REST API و OpenAPI

**وضعیت اجرا: تکمیل‌شده روی شاخه `codex/phase-3-api-foundation`**

خروجی نهایی فاز: DRF و `drf-spectacular`، API root نسخه‌دار، health check، session authentication بدون JWT، pagination، throttling، error envelope مشترک، schema/Swagger/ReDoc معتبر و ۶۵ تست Django سبز.

- افزودن DRF، مسیر مرکزی `/api/v1/` و `drf-spectacular`
- حفظ session authentication و CSRF؛ بدون JWT
- permission، pagination، throttling و error envelope مشترک
- schema، Swagger و ReDoc تولیدشده از endpoint واقعی
- معیار خروج: قرارداد API نسخه‌دار و قابل تولید type برای frontend

### فاز ۴ — APIهای عمومی read-only

**وضعیت اجرا: تکمیل پیاده‌سازی و تست محلی، ۲۰ نوامبر ۲۰۲۶**

شاخهٔ فاز: `codex/phase-4-public-api`. serializerها در `serializers.py` و ViewSetها در `views.py` اپ‌های products، blog، learning و pages قرار دارند. پوشهٔ apis فقط `urls.py` دارد؛ namespaceهای هر اپ زیر namespace اصلی apis ثبت شده‌اند (برای نمونه `apis:products:product-list`). ابزارهای مشترک API در `config/api.py` و تست‌های API در core نگهداری می‌شوند.

مسیرهای عمومی صفحه‌بندی‌شدهٔ `/api/v1/products/`، `/api/v1/product-categories/`، `/api/v1/posts/`، `/api/v1/blog-categories/`، `/api/v1/learning-paths/` و `/api/v1/faqs/` اضافه شدند؛ هر منبع endpoint جزئیات نیز دارد (محصول، مقاله و مسیر با slug؛ سایر منابع با ID). گام‌ها داخل مسیر یادگیری ارائه می‌شوند. جست‌وجوی `search`، فیلتر `category` برای محصول/مقاله و `free_resources=true|false` برای مقاله فراهم است. قیمت مطابق مدل به تومان است.

محصول غیرفعال، مقالهٔ draft و مسیر غیرفعال حتی در جزئیات در دسترس نیستند؛ ارجاع گام به محصول غیرفعال null است. فیلدهای نویسنده، PDF و رسانهٔ محافظت‌شده منتشر نمی‌شوند. ارتباط‌ها با select_related/prefetch_related بارگیری می‌شوند. API root پیوند منابع را ارائه می‌کند.

اعتبارسنجی: ۷۰ تست Django موفق (شامل ۵ تست جدید کاتالوگ و ۷ تست پایهٔ API) با SQLite موقت و تنظیمات آزمایشی؛ OpenAPI با `--validate --fail-on-warn` بدون خطا/هشدار تولید شد. این دور روی PostgreSQL یا مرورگر اجرا نشده است. تغییرات پایان خطوط قبلی دست‌نخورده ماندند.

- products/categories، learning paths/steps، blog/categories و FAQ
- فقط active/published؛ بهینه‌سازی `select_related/prefetch_related`
- تست permission، filtering، pagination و query count
- معیار خروج: دادهٔ هوم‌پیج بدون اتکا به context داخلی template قابل دریافت باشد

### فاز ۵ — React از هوم‌پیج

**وضعیت اجرا: پیاده‌سازی محلی روی `codex/phase-5-react-home`؛ بررسی بصری مرورگر باقی است.**

پایهٔ Vite، React، TypeScript strict، pnpm، Tailwind، Axios و TanStack Query در `frontend/` اضافه شد. چهار جزیرهٔ React برای مسیرهای یادگیری، منابع رایگان، دوره‌ها و FAQ از API واقعی same-origin استفاده می‌کنند؛ معرفی، تیم، metadata و آدرس `/` در Django باقی مانده‌اند. محتوای server-rendered در نبود JavaScript یا build در دسترس است. هوم‌پیج اکنون فقط محصول فعال و مقالهٔ منتشرشدهٔ رایگان را نمایش می‌دهد.

برچسب‌های فارسی/انگلیسی، اعداد محلی، حالت loading/empty/error، تلاش دوباره، لینک‌های قابل دسترسی، شبکهٔ responsive و FAQ با کنترل native صفحه‌کلید اضافه شد. typeهای frontend از schema واقعی در `api-schema.yml` تولید می‌شوند. build هش‌دار در `backend/static/home/` قرار می‌گیرد و template tag آن را از manifest بارگذاری می‌کند؛ راهنمای build پیش از collectstatic در `frontend/README.md` ثبت شده است.

اعتبارسنجی: build و TypeScript موفق؛ ۵ تست React برای loading، داده/لینک/قیمت، empty، بازیابی خطا و FAQ امن؛ ۷۱ تست Django با SQLite موقت موفق. ابزار مرورگر هنگام راه‌اندازی با خطای داخلی Statsig متوقف شد؛ تأیید بصری responsive و آزمون واقعی صفحه‌کلید هنوز انجام نشده است. این مرحله روی PostgreSQL یا production اجرا نشده و تغییرات روی برنچ فاز پنجم کامیت شده‌اند.

- Vite + React + TypeScript strict + Tailwind + TanStack Query
- شروع از هوم‌پیج طبق تصمیم کاربر، ترجیحاً به‌شکل island/hybrid برای حفظ SEO و URL فعلی
- طراحی RTL واقعی، loading/empty/error، responsive و accessibility
- معیار خروج: هوم‌پیج React به API واقعی وصل و رفتار نسخهٔ Django حفظ شده باشد

### فاز ۶ — حساب کاربری، cart و wishlist

**وضعیت اجرا: پیاده‌سازی محلی روی `codex/phase-6-account-cart`، ۲۰ نوامبر ۲۰۲۶؛ تأیید بصری مرورگر باقی است.**

APIهای `/api/v1/me/` (GET/PATCH)، `/api/v1/tickets/` (فهرست، جزئیات و ایجاد)، `/api/v1/wishlist/` (فهرست، ایجاد idempotent و حذف) و `/api/v1/cart/` (خواندن، افزودن/جایگزینی تعداد، حذف قلم و پاک‌کردن) اضافه شدند. serializer و ViewSet هر دامنه در اپ خودش قرار دارد و apis فقط مسیریابی و namespaceها را نگه می‌دارد. پروفایل نام، نام خانوادگی و تصویر با اعتبارسنجی حجم را ویرایش می‌کند؛ ایمیل و نام کاربری برای حفظ جریان تأیید حساب read-only هستند. فیلدهای مالک، وضعیت و پاسخ ادمین تیکت از ورودی کاربر پذیرفته نمی‌شوند.

سبد از همان session موجود استفاده می‌کند؛ CSRF برای مهمان نیز الزامی است، تعداد بین ۱ و ۳۰ اعتبارسنجی و قیمت فقط از دیتابیس محاسبه می‌شود. تیکت و wishlist به مالک محدودند و محصول غیرفعال قابل افزودن نیست. توکن CSRF برای هر mutation از cookie جاری خوانده می‌شود تا چرخش توکن هنگام ورود پشتیبانی شود.

پنل‌های React داخل تب‌های پروفایل، پشتیبانی و علاقه‌مندی و صفحهٔ سبد قرار گرفتند. کنترل محصول به افزودن به سبد/علاقه‌مندی متصل است؛ تغییر تعداد، حذف و مجموع سبد از پاسخ سرور به‌روز می‌شوند. سفارش‌ها، دسترسی فایل و تغییر رمز فعلاً جریان Django موجود را حفظ کرده‌اند. fallback بدون JavaScript باقی است؛ وضعیت loading/empty/error، تلاش دوباره و جلوگیری از ارسال هم‌زمان در رابط فراهم شده است.

اعتبارسنجی: ۷۹ تست Django و ۸ تست React موفق؛ شامل مالکیت بین دو حساب، CSRF برای مهمان/کاربر واردشده، فیلدهای read-only، قیمت سرور، تعداد نامعتبر، حفظ سبد پس از ورود، افزودن/حذف wishlist، به‌روزرسانی سبد React و چرخش توکن CSRF. build TypeScript و Vite موفق و OpenAPI بدون هشدار معتبر است. تست‌ها با SQLite موقت اجرا شدند؛ بررسی بصری/صفحه‌کلید مرورگر و اجرای PostgreSQL در این دور انجام نشده‌اند. تغییرات فازهای ۵ و ۶ در برنچ اختصاصی هر فاز و در کامیت‌های موضوعی ثبت شده‌اند.

- `/me/`، پروفایل، ticket، wishlist و cart session-based
- mutationهای same-origin با CSRF و ownership قطعی
- تکمیل UI حساب، wishlist و ticketها؛ حفظ بخش سفارش‌های Django تا فاز ۷
- معیار خروج: جریان ورود تا مدیریت cart/wishlist در React با تست integration

### فاز ۷ — سفارش، پرداخت و محتوای محافظت‌شده

**وضعیت اجرا: تکمیل پیاده‌سازی و تست محلی روی `codex/phase-7-orders-payment`، ۲۱ نوامبر ۲۰۲۶؛ تغییرات در کامیت‌های موضوعی روی همین برنچ ثبت شده‌اند.**

APIهای مالک‌محور فهرست/جزئیات سفارش، `POST /api/v1/orders/checkout/`، `POST /api/v1/orders/{id}/pay/`، `GET /api/v1/orders/{id}/files/` و `POST /api/v1/files/{id}/download/` اضافه شدند. serializerها و ViewSetها در اپ‌های دامنه قرار دارند و apis فقط urls دارد. migration `orders.0007_order_checkout_key` یک UUID یکتای nullable برای checkout اضافه می‌کند؛ سفارش‌های قبلی معتبر باقی می‌مانند. checkout تکراری با همان کلید و اطلاعات، همان سفارش را برمی‌گرداند؛ تغییر اطلاعات یا استفادهٔ کاربر دیگر با همان کلید 409 می‌دهد. سفارش و اقلام به‌شکل اتمیک و با قیمت دیتابیس ثبت می‌شوند؛ محصول غیرفعال یا سبد نامعتبر پذیرفته نمی‌شود.

شروع پرداخت با POST و CSRF، بدون retry خودکار و با قفل ردیف سفارش انجام می‌شود. authority قبلی دوباره استفاده می‌شود تا کلیک هم‌زمان آن را بازنویسی نکند. مسیر قدیمی پرداخت نیز همین سرویس را استفاده می‌کند؛ callback فعلی زرین‌پال حفظ شده، فقط پاسخ verify معتبر با کد 100/101 و ref_id معتبر پرداخت را تأیید می‌کند و callback تکراری اثر دوباره ندارد. پس از تأیید، فقط تعداد اقلام همان خرید از سبد برداشته می‌شود و اقلام جدید باقی می‌مانند. درخواست درگاه منقضی‌شده نیازمند ایجاد سفارش تازه با اقدام صریح کاربر است.

فایل‌ها فقط از سفارش پرداخت‌شدهٔ مالک قابل دریافت‌اند. metadata شامل شناسه، عنوان و نام فایل بدون مسیر داخلی است؛ URL دائمی یا کلید ذخیره‌سازی در پاسخ سفارش/کاتالوگ قرار نمی‌گیرد. لینک امضاشده با اقدام صریح دانلود، اعتبار ۶۰۰ ثانیه و پاسخ no-store صادر می‌شود. خطای امضای فایل پاسخ قابل تلاش دوباره دارد. نام رابطهٔ اشتباه در دانلود قدیمی اصلاح و منطق دسترسی/امضا مشترک شد.

React به checkout، اقدام جداگانهٔ پرداخت، سفارش‌های پرداخت‌شده/در انتظار و نمایش/دانلود فایل متصل شد؛ loading/empty/error و تلاش صریح دوباره فراهم است. کلید checkout در sessionStorage نگه داشته می‌شود تا گم‌شدن پاسخ باعث سفارش دوم نشود. لینک مستقیم تب سفارش‌ها فعال است. fallback قالب Django باقی مانده است.

اعتبارسنجی: ۹۶ تست Django روی دیتابیس آزمایشی جدا در PostgreSQL موفق، از جمله دو تست واقعی هم‌زمانی checkout و شروع پرداخت؛ ۱۰ تست React موفق؛ TypeScript/Vite build موفق و OpenAPI با `--validate --fail-on-warn` معتبر. گردش API از checkout تا callback و دریافت لینک با mock درگاه و S3 تست شد؛ مالکیت، CSRF، rollback، idempotency، timeout، callback نامعتبر، قیمت سرور، حفظ اقلام جدید سبد و عدم افشای فایل دیگران پوشش دارند. migration روی دیتابیس محلی اعمال و HTTP هوم‌پیج/API/assetهای پیش‌نمایش روی پورت ۸۰۸۰ بررسی شد. پرداخت واقعی، انتقال واقعی فایل S3 و تأیید بصری/صفحه‌کلید مرورگر در این دور انجام نشده‌اند.

- اتصال frontend به checkout تثبیت‌شده و Zarinpal
- verify سمت سرور، callback idempotent و وضعیت‌های retry-safe
- سفارش‌های مالک و signed URL ویدئو فقط پس از خرید معتبر
- معیار خروج: تست end-to-end با درگاه mock و عدم افشای فایل/سفارش دیگران

### فاز ۸ — کیفیت و استقرار

**وضعیت اجرا: پیاده‌سازی روی `codex/phase-8-release-quality`، ۲۳ نوامبر ۲۰۲۶؛ ثبت در کامیت‌های موضوعی. انتشار عمومی انجام نشده است.**

تصویر چندمرحله‌ای Docker اکنون فرانت را با lockfile می‌سازد و assetهای هش‌دار و manifest را همراه backend اجرا می‌کند. Nginx مسیریابی same-origin و cache فایل‌های هش‌دار را فراهم می‌کند؛ فرایند برنامه non-root است. readiness دیتابیس، logging کنسول، تنظیمات HTTPS و راهنمای TLS، migration، backup و rollback اضافه شد. فایل‌های محیطی، بکاپ‌ها و وابستگی‌های محلی از build context حذف شدند. import دوری تنظیمات DRF نیز با انتقال PublicViewSet به ماژول مستقل اصلاح شد.

metadata و canonical، Open Graph، robots و sitemap فقط برای محتوای عمومی اضافه شد. تصویر hero از حدود ۲ مگابایت به ۱۳۸ کیلوبایت WebP کاهش یافت؛ favicon و تصویر اشتراک‌گذاری فراهم شد. نام قابل‌دسترسی سبد، ساختار headingها و عرض منوی موبایل اصلاح شد. build سقف gzip برابر ۱۴۰ KiB برای JavaScript و ۶ KiB برای CSS را کنترل می‌کند؛ نتیجهٔ فعلی ۱۰۸۷۱۱ و ۱۱۱۳ بایت است.

CI شامل PostgreSQL، تست‌های Django و React، بررسی قرارداد OpenAPI و Playwright/axe است. تنظیمات مستقل تست و seed محافظت‌شدهٔ مرورگر از دیتابیس و درگاه واقعی استفاده نمی‌کنند. اعتبارسنجی این دور: ۱۰۰ تست Django روی PostgreSQL موقت داخل تصویر نهایی موفق؛ SQLite نیز موفق با ردشدن دو تست مخصوص PostgreSQL؛ ۱۰ تست React و build موفق؛ schema معتبر و مطابق فایل ثبت‌شده؛ تصویر production ساخته شد و وجود manifest و نبود `.env` داخل آن بررسی شد. Compose از نظر ساختار معتبر است؛ تنظیمات توسعه برای متغیرهای محیطی موجودنبوده هشدار دارد.

چهار سناریوی Playwright دسکتاپ/موبایل شناسایی شدند، اما اجرای واقعی مرورگر و axe در این دور انجام نشد. موفقیت CI، بررسی کامل مرورگر، TLS محیط مقصد و اتصال واقعی S3/درگاه پیش از انتشار باید تأیید شوند؛ ساخت تصویر به‌معنی استقرار عمومی نیست.

- Playwright، Vitest، تست Django/API، accessibility و performance budget
- SEO metadata، sitemap/robots، image optimization و asset pipeline
- same-origin routing برای API و Vite assets، logging و health checks
- معیار خروج: checklist استقرار و rollback مستند و build قابل انتشار

### فاز ۹ — تأیید نهایی پیش از انتشار

**وضعیت: تکمیل بررسی محلی روی `codex/phase-9-release-validation`، ۲۸ نوامبر ۲۰۲۶؛ انتشار عمومی انجام نشده است.**

این مرحله ادامهٔ بررسی‌های باقی‌ماندهٔ فاز ۸ است. تست واقعی Chromium در سه محیط دسکتاپ انگلیسی، موبایل انگلیسی و موبایل فارسی RTL اجرا شد؛ نتیجهٔ آخرین اجرای مجموعهٔ شش‌سناریویی موفق ثبت شده و هیچ تست شکست‌خورده‌ای ندارد. بررسی axe برای WCAG 2 A/AA در هوم‌پیج، عرض صفحه بدون اسکرول افقی، تنها یک h1 و باز و بسته‌شدن منوی موبایل با Enter پوشش داده می‌شوند. این تأیید به همین صفحات و قواعد خودکار محدود است و جای بررسی کامل دسترس‌پذیری سایت را نمی‌گیرد.

جریان ورود، تصویر محصول، افزودن به سبد، checkout و سفارش پرداخت‌نشده در مرورگر بررسی می‌شود. برای آزمون بازیابی، سفارش واقعاً در دیتابیس تست ثبت شده ولی پاسخ موفق برای مرورگر به 503 تبدیل می‌شود؛ ارسال صریح دوباره باید همان شناسهٔ سفارش را برگرداند. انتقال پرداخت mock است و سفارش پرداخت‌نشده دکمهٔ دریافت فایل ندارد. هر اجرا دیتابیس SQLite موقت خودش را دارد و به دیتابیس سایت وابسته نیست.

اجرای مرورگر کنتراست ناکافی نوشته‌های آماری در موبایل و مسیر ناموجود تصویر پیش‌فرض محصول را آشکار کرد؛ وزن نوشته‌های آماری و مسیر تصویر به فایل WebP موجود اصلاح شدند. selector سبد، ترجمهٔ دکمهٔ منو و انتظار پایان انیمیشن در تست‌ها اصلاح شدند. ۲۹ تست مرتبط Django برای products و pages هم در محیط محلی و هم داخل تصویر نهایی موفق بودند. تصویر production با نام `tisa-store:phase9` ساخته شد. تنظیمات Nginx با `nginx -t` معتبر بود. TLS دامنهٔ مقصد، پرداخت واقعی و سیاست دسترسی S3 همچنان باید در محیط مقصد بررسی شوند.

### فاز ۱۰ — آماده‌سازی staging محلی

روی `codex/phase-10-local-staging` یک Compose مستقل برای اجرای تصویر production پشت Nginx اضافه شد. دیتابیس PostgreSQL در tmpfs و مجزا از دیتابیس سایت است؛ با توقف کانتینر داده‌های آن پاک می‌شوند. محیط تنها روی localhost:8088 در دسترس است و از اعتبارنامهٔ واقعی استفاده نمی‌کند. پس از راه‌اندازی، صفحهٔ اصلی، readiness، asset جاوااسکریپت و sitemap از Nginx پاسخ موفق دادند. راهنمای اجرا و توقف در `deploy/staging/README.md` قرار دارد. بکاپ PostgreSQL با pg_dump در یک دیتابیس جدا بازیابی شد و ۶۵ رکورد migration در نسخهٔ بازیابی‌شده تأیید شد. این بررسی HTTP محلی است؛ TLS، S3 و درگاه sandbox هنوز نیازمند محیط staging مقصد هستند.

## محدودیت‌های بررسی

- بررسی اولیهٔ مرورگر Windows ناموفق بود؛ در فاز ۹ بررسی خودکار Chromium برای هوم‌پیج، منوی موبایل و جریان خرید در دسکتاپ، موبایل و RTL اجرا شد. بررسی بصری کامل تمام صفحات هنوز انجام نشده است.
- PostgreSQL محلی استفاده شد، اما پرداخت واقعی Zarinpal انجام نشد.
- فایل `.env` در `.gitignore` است و جزو Git نیست؛ هیچ مقدار محرمانه‌ای در این گزارش درج نشده است.
- مبنای بررسی commit دارای تگ `v1.0.0` بود؛ خروجی فاز ۱ روی شاخهٔ `codex/phase-1-audit` ثبت شده است.
