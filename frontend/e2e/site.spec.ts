import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('account pages share a responsive layout and link to each other', async ({ page, baseURL }, testInfo) => {
  const fa = true;
  await page.context().addCookies([{ name: 'django_language', value: fa ? 'fa' : 'en', url: baseURL! }]);
  await page.goto('/accounts/login/');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: fa ? 'ورود به حساب' : 'Sign in' })).toBeVisible();
  const password = main.getByLabel(fa ? 'رمز عبور' : 'Password', { exact: true });
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveAttribute('placeholder', fa ? 'رمز عبورتان را وارد کنید' : 'Enter your password');
  await expect(main.getByLabel(fa ? 'ایمیل یا نام کاربری' : 'Email or username')).toHaveAttribute(
    'placeholder', fa ? 'ایمیل یا نام کاربری‌تان را وارد کنید' : 'Enter your email or username',
  );
  await expect(main.getByText(fa ? 'حساب ندارید؟' : 'Don’t have an account?')).toBeVisible();
  const reveal = main.getByRole('button', { name: fa ? 'نمایش رمز عبور' : 'Show password' });
  await expect(reveal).toHaveCSS(fa ? 'left' : 'right', '0px');
  await expect(main.getByRole('link', { name: fa ? 'ساخت حساب' : 'Create an account' })).toHaveAttribute('href', '/accounts/signup/');

  await page.goto('/accounts/signup/');
  await expect(main.getByRole('heading', { name: fa ? 'ساخت حساب' : 'Create an account' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto('/accounts/password/reset/');
  await expect(main.getByRole('heading', { name: fa ? 'بازیابی رمز عبور' : 'Reset your password' })).toBeVisible();
  await expect(main.getByRole('link', { name: fa ? 'بازگشت به ورود' : 'Back to sign in' })).toHaveAttribute('href', '/accounts/login/');
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations).toEqual([]);
});

test('frontend serves the prerendered homepage and restores payment notices from the API', async ({ page, request }, testInfo) => {
  test.skip(!process.env.TISA_E2E_BASE_URL, 'Requires the frontend service');
  const fa = true;
  const response = await request.get('/', { headers: { 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'django_language=en' } });
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(html).toMatch(/^<!DOCTYPE html>/i);
  expect(html).toContain(`<html lang="${fa ? 'fa' : 'en'}" dir="${fa ? 'rtl' : 'ltr'}">`);
  expect(html).toContain('data-prerendered=""');
  expect(html).toContain(fa ? 'هوش مکانی برای برنامه‌ریزی شهری،' : 'Spatial Intelligence for Urban Planning,');
  expect(html).toContain(fa ? 'تیساویستا | هوش مکانی برای برنامه‌ریزی و پشتیبانی تصمیم‌گیری' : 'TisaVista | Spatial Intelligence for Planning');
  expect(html).toContain(`href="${new URL('/', response.url()).href}"`);
  expect(html).not.toContain('storefront-origin.invalid');

  await page.goto('/payment/callback/');
  await expect(page.getByRole('alert')).toHaveText('اطلاعات بازگشت از درگاه کامل نیست.');
  const context = page.waitForResponse(result => new URL(result.url()).pathname === '/api/v1/home-context/');
  await page.reload();
  await context;
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('language stays Persian across pages with English browser preferences', async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: 'django_language', value: 'en', url: baseURL! }]);
  for (const path of ['/', '/courses/', '/learning/', '/blog/']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  }
});

test('home renders API sections and fits the viewport', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', {name:'E2E GIS Course'})).toBeVisible();
  const learning = page.getByRole('region', { name: 'مسیر یادگیری', exact: true });
  await expect(learning).toHaveCount(1);
  await expect(learning.getByRole('link', { name: /E2E Learning Path/ })).toHaveAttribute('href', '/learning/e2e-path/');
  await expect(learning.getByRole('link', { name: 'مشاهده همهٔ مسیرهای یادگیری' })).toHaveAttribute('href', '/learning/');
  await expect(page.getByRole('heading', { name: 'مسیر یادگیری شما', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', {level:1})).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (testInfo.project.name.startsWith('mobile')) {
    const toggle = page.locator('button[aria-controls="mainNavbar"]');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mainNavbar')).toBeVisible();
    await expect(page.locator('#mainNavbar')).not.toHaveClass(/collapsing/);
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#mainNavbar')).toBeHidden();
  }
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze();
  expect(result.violations).toEqual([]);
});

test('theme changes the storefront and follows the saved choice across pages', async ({ page }, testInfo) => {
  const fa = true;
  const darkLabel = fa ? 'تغییر به حالت تیره' : 'Switch to dark mode';
  const lightLabel = fa ? 'تغییر به حالت روشن' : 'Switch to light mode';
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const html = page.locator('html');
  const bodyBackground = () => page.locator('body').evaluate(body => getComputedStyle(body).backgroundColor);
  const hero = page.locator('.hero');
  const heroOverlay = hero.locator('[aria-hidden="true"]');
  await expect(html).toHaveAttribute('data-theme', 'light');
  const lightBackground = await bodyBackground();
  await expect(hero).toHaveCSS('background-image', /hero\.webp/);
  const lightOverlay = await heroOverlay.evaluate(element => getComputedStyle(element).backgroundImage);
  const nav = page.getByRole('navigation', { name: fa ? 'ناوبری اصلی' : 'Main navigation' });
  await expect(nav.getByRole('button', { name: darkLabel })).toBeVisible();
  await expect(page.getByRole('button', { name: fa ? 'سیستم' : 'System', exact: true })).toHaveCount(0);
  await nav.getByRole('button', { name: darkLabel }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect.poll(bodyBackground).not.toBe(lightBackground);
  await expect(hero).toHaveCSS('background-image', /hero\.webp/);
  await expect.poll(() => heroOverlay.evaluate(element => getComputedStyle(element).backgroundImage)).not.toBe(lightOverlay);
  await expect(nav.locator('img')).toHaveCSS('filter', /navbar-logo-dark/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const darkAccessibility = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(darkAccessibility.violations).toEqual([]);

  await page.goto('/accounts/login/');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await nav.getByRole('button', { name: lightLabel }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
});

test('desktop navigation icons display tooltips on hover and keyboard focus', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The touch layout keeps the labels visible');
  await page.setViewportSize({ width: 1030, height: 637 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'ناوبری اصلی' });
  const courses = nav.getByRole('link', { name: 'دوره‌ها', exact: true });
  const cart = nav.getByRole('link', { name: 'سبد خرید', exact: true });
  await expect(courses.locator('svg.lucide')).toBeVisible();
  await expect(cart.locator('svg.lucide')).toBeVisible();
  await expect(courses.locator('[role="tooltip"]')).toBeHidden();
  await courses.hover();
  await expect(courses.locator('[role="tooltip"]')).toBeVisible();
  await page.mouse.move(0, 0);
  await page.keyboard.press('Tab');
  await cart.focus();
  await expect(cart.locator('[role="tooltip"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('login, cart and idempotent checkout reach an explicit mocked payment', async ({ page, baseURL }, testInfo) => {
  const fa = true;
  await page.context().addCookies([{ name: 'django_language', value: fa ? 'fa' : 'en', url: baseURL! }]);
  await page.goto('/accounts/login/');
  await page.locator('[name="login"]').fill('e2e@example.test');
  await page.locator('[name="password"]').fill('tisa-e2e-only-123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(url => url.pathname === '/');
  await page.goto('/courses/e2e-gis/');
  await expect.poll(() => page.locator('main img').first().evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.getByRole('button',{name:fa ? 'افزودن به سبد' : 'Add to cart',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText(fa ? 'ثبت شد.' : 'Saved.');
  await page.goto('/cart/');
  await expect(page.getByRole('link',{name:'E2E GIS Course',exact:true})).toBeVisible();
  const summary = page.getByRole('complementary', { name: fa ? 'خلاصه خرید' : 'Order summary' });
  await expect(summary).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await summary.getByRole('link', { name: fa ? 'ادامه خرید' : 'Continue to checkout' }).click();
  await expect(page).toHaveURL(url => url.pathname === '/order/create/');
  await page.getByLabel(fa ? 'نام' : 'Name',{exact:true}).fill('Test');
  await page.getByLabel(fa ? 'نام خانوادگی' : 'Last name',{exact:true}).fill('Buyer');
  await page.getByLabel(fa ? 'تلفن' : 'Phone',{exact:true}).fill('09120000000');
  await page.getByRole('button',{name:fa ? 'شروع سفارش تازه' : 'Start a new order'}).click();
  // Persist the order, then simulate a lost success response. An explicit retry
  // must reuse the same checkout key and return the already-created order.
  let firstOrderId: number | undefined;
  await page.route('**/api/v1/orders/checkout/', async route => {
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    firstOrderId = (await response.json()).id;
    await route.fulfill({status:503, json:{error:{message:'Simulated lost checkout response'}}});
    await page.unroute('**/api/v1/orders/checkout/');
  });
  await page.getByRole('button',{name:fa ? 'ثبت سفارش' : 'Place order',exact:true}).click();
  await expect(page.getByRole('alert').filter({hasText:'Simulated lost checkout response'})).toBeVisible();
  const retryResponse = page.waitForResponse(response => response.url().endsWith('/api/v1/orders/checkout/') && response.request().method() === 'POST');
  await page.getByRole('button',{name:fa ? 'ثبت سفارش' : 'Place order',exact:true}).click();
  const retriedOrder = await (await retryResponse).json();
  expect(firstOrderId).toBeDefined();
  expect(retriedOrder.id).toBe(firstOrderId);
  await expect(page.getByRole('button',{name:fa ? 'پرداخت با زرین‌پال' : 'Pay with Zarinpal'})).toBeVisible();
  // Returning from the gateway or refreshing must restore the same order.
  await page.reload();
  await expect(page.getByText(fa ? `سفارش ${firstOrderId} ثبت شد.` : `Order ${firstOrderId} placed.`)).toBeVisible();
  await expect(page.getByRole('button',{name:fa ? 'پرداخت با زرین‌پال' : 'Pay with Zarinpal'})).toBeVisible();
  // Never contact a real gateway from a browser smoke test.
  await page.route('**/api/v1/orders/*/pay/', route => route.fulfill({ json:{payment_url:new URL('/accounts/profile/#orders', route.request().url()).href} }));
  await page.getByRole('button',{name:fa ? 'پرداخت با زرین‌پال' : 'Pay with Zarinpal'}).click();
  await expect(page.getByRole('heading',{name:fa ? 'سفارش‌های من' : 'My orders'})).toBeVisible();
  await expect(page.getByText(fa ? /در انتظار پرداخت/ : /Awaiting payment/).first()).toBeVisible();
  await expect(page.getByRole('button',{name:fa ? /فایل‌های سفارش/ : /Files for order/})).toHaveCount(0);
  await page.goto('/cart/');
  await expect(page.getByRole('link',{name:'E2E GIS Course',exact:true})).toBeVisible();
});

test('header search shows matching courses and supports submitting the full search', async ({ page }, testInfo) => {
  const fa = true;
  const label = fa ? 'جستجوی دوره' : 'Search courses';
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: label });
  await expect(search).toBeVisible();
  expect((await search.boundingBox())?.width).toBeGreaterThan(200);
  await search.fill('E2E GIS');
  const result = page.getByRole('search', { name: label }).getByRole('link', { name: 'E2E GIS Course' });
  await expect(result).toHaveAttribute('href', '/courses/e2e-gis/');
  await search.press('Enter');
  await expect(page).toHaveURL(url => url.pathname === '/courses/' && url.searchParams.get('q') === 'E2E GIS');
  await expect(page.getByRole('searchbox', { name: label })).toHaveValue('E2E GIS');
});

test('React catalog filters courses and adds one to the cart', async ({page}, testInfo) => {
  const fa = true;
  if (testInfo.project.name === 'mobile-rtl') await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/courses/?q=E2E');
  const cartCount = page.getByRole('navigation', { name: 'ناوبری اصلی' }).locator('[data-cart-count]');
  await expect(cartCount).toHaveText('۰');
  await expect(page.getByRole('heading', {name:fa ? 'دوره‌ها' : 'Courses', exact:true})).toBeVisible();
  await expect(page.getByRole('heading', {name:'E2E GIS Course'})).toBeVisible();
  await expect(page.getByRole('searchbox', { name: fa ? 'جستجوی دوره' : 'Search courses' })).toHaveValue('E2E');
  const categoryPicker = page.locator('form[role="search"] summary');
  await categoryPicker.click();
  const categoryOptions = page.getByRole('group', { name: fa ? 'دسته‌بندی' : 'Category' });
  await expect(categoryOptions).toBeVisible();
  const bounds = await categoryOptions.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  await categoryOptions.getByRole('button', { name: 'E2E GIS', exact: true }).click();
  await expect(categoryOptions).toBeHidden();
  await page.getByRole('button', {name:fa ? 'جستجو' : 'Search', exact:true}).click();
  await expect(page).toHaveURL(url => url.pathname === '/courses/' && url.searchParams.get('category') === 'E2E GIS');
  await expect(page.getByRole('heading', {name:'E2E GIS Course'})).toBeVisible();
  await expect(categoryPicker).toHaveText('E2E GIS');
  await page.getByRole('button', {name:fa ? /افزودن به سبد/ : /Add to cart/}).click();
  await expect(page.getByRole('status')).toHaveText(fa ? 'به سبد اضافه شد.' : 'Added to cart.');
  await expect(cartCount).toHaveText('۱');
  await page.goto('/cart/');
  await expect(page.getByRole('link', {name:'E2E GIS Course', exact:true})).toBeVisible();
  await page.getByRole('button', { name: 'حذف E2E GIS Course' }).click();
  await expect(cartCount).toHaveText('۰');
});

test('React course comments submit for moderation', async ({page}, testInfo) => {
  const fa = true;
  await page.goto('/accounts/login/');
  await page.locator('[name="login"]').fill('e2e@example.test');
  await page.locator('[name="password"]').fill('tisa-e2e-only-123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(url => url.pathname === '/');
  await page.goto('/courses/e2e-gis/');
  await page.getByLabel(fa ? 'متن دیدگاه' : 'Comment', {exact:true}).fill('A helpful course');
  await page.getByRole('button', {name:fa ? 'ارسال دیدگاه' : 'Submit comment'}).click();
  await expect(page.getByRole('status')).toContainText(fa ? 'پس از تأیید' : 'after moderation');
  await page.reload();
  await expect(page.getByText('A helpful course')).toHaveCount(0);
});

test('React signup requires email verification before account access', async ({page}, testInfo) => {
  const fa = true;
  const suffix = Date.now();
  await page.goto('/accounts/signup/');
  await page.locator('[name="username"]').fill(`buyer-${suffix}`);
  await page.locator('[name="email"]').fill(`buyer-${suffix}@example.test`);
  await page.locator('[name="password"]').fill('Strong-password-473!');
  await page.locator('[name="password_confirmation"]').fill('Strong-password-473!');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByRole('status')).toContainText(fa ? 'پیوند تأیید' : 'confirmation link');
  expect((await page.request.get('/api/v1/me/')).status()).toBe(403);
});

test('React verification sent page retains its existing route', async ({page}, testInfo) => {
  const fa = true;
  await page.goto('/accounts/confirm-email/');
  await expect(page.getByRole('status')).toContainText(fa ? 'پیوند تأیید' : 'confirmation link');
});

test('React learning paths keep their list and detail routes', async ({page}, testInfo) => {
  const fa = true;
  await page.goto('/learning/');
  await expect(page.getByRole('heading', {name:'E2E Learning Path'})).toBeVisible();
  await page.getByRole('link', {name:fa ? /مشاهده مسیر.*E2E Learning Path/ : /Explore Learning Path.*E2E Learning Path/}).click();
  await expect(page).toHaveURL(/\/learning\/e2e-path\/$/);
  await expect(page.getByRole('heading', {name:'E2E Learning Path'})).toBeVisible();
  await expect(page.getByText('A practical path.')).toBeVisible();
  await expect(page.getByRole('heading', {name:fa ? 'مراحل یادگیری' : 'Learning Journey'})).toBeVisible();
});

test('React blog list shows categories and article links', async ({page}, testInfo) => {
  const fa = true;
  await page.route('**/api/v1/posts/?*', route => route.fulfill({json:{count:1, next:null, previous:null, results:[{id:1, slug:'maps', title:'Map article', text:'<p>GIS introduction</p>', datetime_created:'2025-01-01T00:00:00Z'}]}}));
  await page.route('**/api/v1/blog-categories/?*', route => route.fulfill({json:{count:1, next:null, previous:null, results:[{id:1, name:'GIS'}]}}));
  await page.goto('/blog/');
  await expect(page.getByRole('heading', {name:'Map article'})).toBeVisible();
  await expect(page.getByText('GIS introduction')).toBeVisible();
  await expect(page.getByRole('link', {name:fa ? /ادامه مطلب.*Map article/ : /Read More.*Map article/})).toHaveAttribute('href', '/blog/maps/');
  await expect(page.getByRole('link', {name:'GIS', exact:true})).toHaveAttribute('href', '?category=GIS');
});

test('React blog article shows content and comments', async ({page}, testInfo) => {
  const fa = true;
  await page.goto('/blog/e2e-article/');
  await expect(page.getByRole('heading', {name:'E2E Article'})).toBeVisible();
  await expect(page.getByText('Article content')).toBeVisible();
  await expect(page.getByRole('heading', {name:fa ? 'دیدگاه‌ها' : 'Comments'})).toBeVisible();
});

test('React post deletion requires confirmation and removes the article', async ({page}, testInfo) => {
  const fa = true;
  await page.goto('/accounts/login/');
  await page.locator('[name="login"]').fill('e2e-editor@example.test');
  await page.locator('[name="password"]').fill('tisa-e2e-only-123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(url => url.pathname === '/');
  const id = await page.evaluate(async () => {
    const categories = await fetch('/api/v1/blog-categories/').then(res => res.json());
    const csrf = document.cookie.split('; ').find(cookie => cookie.startsWith('csrftoken='))?.slice(10) ?? '';
    const response = await fetch('/api/v1/manage/posts/', {
      method:'POST',
      headers:{'Content-Type':'application/json', 'X-CSRFToken':csrf},
      body:JSON.stringify({title:`E2E Delete ${Date.now()}`, text:'Temporary article', category:categories.results[0].id, status:'pub'}),
    });
    if (!response.ok) throw new Error(`Fixture creation failed: ${response.status}`);
    return (await response.json()).id;
  });
  const detail = `/api/v1/manage/posts/${id}/`;
  await page.goto(`/blog/${id}/delete/`);
  const label = fa ? 'حذف مقاله' : 'Delete article';
  await expect(page.getByRole('heading', {name:label})).toBeVisible();
  expect((await page.request.get(detail)).status()).toBe(200);
  await page.getByRole('button', {name:label}).click();
  await expect(page).toHaveURL(/\/blog\/$/);
  expect((await page.request.get(detail)).status()).toBe(404);
});

test('React article editor creates and updates an article with formatted content', async ({page}, testInfo) => {
  const fa = true;
  await page.addInitScript(() => localStorage.setItem('tisa-theme', 'dark'));
  await page.goto('/accounts/login/');
  await page.locator('[name="login"]').fill('e2e-editor@example.test');
  await page.locator('[name="password"]').fill('tisa-e2e-only-123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(url => url.pathname === '/');
  await page.goto('/blog/create/');
  const title = `Editor article ${Date.now()}`;
  await page.getByLabel(fa ? 'عنوان' : 'Title', {exact:true}).fill(title);
  await page.locator('[name="category"]').selectOption({index:1});
  await page.locator('[name="status"]').selectOption('pub');
  const editor = page.locator('.ck-editor__editable');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(editor).not.toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await editor.fill('Original article text');
  await page.getByRole('button', {name:fa ? 'ذخیره مقاله' : 'Save article'}).click();
  await expect(page.getByRole('heading', {name:title})).toBeVisible();
  await expect(page.getByText('Original article text')).toBeVisible();
  await page.getByRole('link', {name:/^(ویرایش|Edit)$/}).click();
  await expect(editor).toContainText('Original article text');
  await editor.fill('Updated article text');
  await page.getByRole('button', {name:fa ? 'ذخیره تغییرات' : 'Save changes'}).click();
  await expect(page.getByText('Updated article text')).toBeVisible();
});

test('React public pages retain navigation and the contact form', async ({page}, testInfo) => {
  const fa = true;
  if (testInfo.project.name === 'mobile-rtl') await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const nav = page.getByRole('navigation', {name:fa ? 'ناوبری اصلی' : 'Main navigation'});
  await expect(nav).toBeVisible();
  const toggle = nav.locator('button[aria-controls="mainNavbar"]');
  if (await toggle.isVisible()) await toggle.click();
  await nav.getByRole('link', {name:fa ? 'درباره ما' : 'About Us'}).click();
  await expect(page).toHaveURL(/\/aboutus\/$/);
  await expect(page.getByRole('heading', { level: 1, name: fa ? 'درباره ما' : 'About Us' })).toBeVisible({ timeout: 15_000 });
  await page.goto('/contactus/');
  await expect(page.getByRole('heading', { level: 1, name: fa ? 'تماس با ما' : 'Contact Us' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.getByLabel(fa ? 'نام' : 'Name', {exact:true}).fill('Test visitor');
  await page.getByLabel(fa ? 'ایمیل' : 'Email', {exact:true}).fill('contact-test@example.test');
  await page.getByLabel(fa ? 'پیام' : 'Message', {exact:true}).fill('This is an isolated browser test.');
  await page.getByRole('button', {name:fa ? 'ارسال پیام' : 'Send message', exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Your message has been sent successfully!');
});

test('React category creation saves and returns to article creation', async ({page}, testInfo) => {
  const fa = true;
  await page.goto('/accounts/login/');
  await page.locator('[name="login"]').fill('e2e-editor@example.test');
  await page.locator('[name="password"]').fill('tisa-e2e-only-123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(url => url.pathname === '/');
  await page.goto('/blog/add-category/');
  await page.getByLabel(fa ? 'نام دسته‌بندی' : 'Category name').fill(`E2E category ${Date.now()}`);
  await page.getByRole('button', {name:fa ? 'ذخیره دسته‌بندی' : 'Save category'}).click();
  await expect(page).toHaveURL(/\/blog\/create\/$/);
});

test('React password reset request keeps the response private', async ({page}, testInfo) => {
  const fa = true;
  await page.goto('/accounts/password/reset/');
  await page.locator('[name="email"]').fill('e2e@example.test');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByRole('status')).toContainText(fa ? 'اگر این ایمیل' : 'If this email is registered');
});

test('React password reset keeps the token out of the final URL', async ({page}, testInfo) => {
  const resetPath = process.env.TISA_E2E_RESET_PATH;
  test.skip(!resetPath, 'Requires an isolated reset-token fixture');
  const fa = true;
  await page.goto(resetPath!);
  await expect(page).toHaveURL(/set-password\//);
  await page.locator('[name="password1"]').fill('New-strong-password-862!');
  await page.locator('[name="password2"]').fill('New-strong-password-862!');
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByRole('status')).toContainText(fa ? 'رمز جدید' : 'new password');
});

test('React logout ends the authenticated session', async ({page}, testInfo) => {
  const fa = true;
  await page.goto('/accounts/login/');
  await page.locator('[name="login"]').fill('e2e@example.test');
  await page.locator('[name="password"]').fill('tisa-e2e-only-123');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL(url => url.pathname === '/');
  await page.goto('/accounts/logout/');
  await page.getByRole('button', {name:fa ? 'خروج' : 'Sign out', exact:true}).click();
  await page.waitForURL(url => url.pathname === '/');
  expect((await page.request.get('/api/v1/me/')).status()).toBe(403);
});
