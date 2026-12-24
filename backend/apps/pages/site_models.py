# ruff: noqa: RUF001
"""Public presentation settings. No credentials or authorization controls belong here."""

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.validators import URLValidator
from django.db import IntegrityError, models, transaction
from django.db.models import F, Q

from typing import ClassVar
from uuid import uuid4

from apps.core.validators import validate_and_convert_image

from .private_media import private_content_storage


def public_url(value):
    if not value:
        return
    if any(ord(c) < 32 or ord(c) == 127 for c in value) or '\\' in value:
        raise ValidationError('نشانی نامعتبر است.')
    if value.startswith('/') and not value.startswith('//'):
        return
    URLValidator(schemes=['http', 'https'])(value)


def image_path(instance, filename):
    return f'site-settings/{uuid4().hex}.webp'


def private_image_path(instance, filename):
    return f'private-site-settings/{uuid4().hex}.webp'


def validate_upload(value):
    if not getattr(value, '_committed', True):
        validate_and_convert_image(value)


class SafeImageField(models.ImageField):
    def __init__(self, *args, **kwargs):
        kwargs.setdefault('upload_to', image_path)
        kwargs.setdefault('blank', True)
        kwargs.setdefault('validators', [validate_upload])
        super().__init__(*args, **kwargs)

    def pre_save(self, instance, add):
        value = getattr(instance, self.attname)
        if value and not value._committed:
            data = validate_and_convert_image(value)
            value.save('image.webp', ContentFile(data), save=False)
        return super().pre_save(instance, add)


class PrivateContentImageField(SafeImageField):
    def __init__(self, *args, **kwargs):
        kwargs.setdefault('upload_to', private_image_path)
        kwargs.setdefault('storage', private_content_storage)
        super().__init__(*args, **kwargs)


class ValidatedQuerySet(models.QuerySet):
    def update(self, **kwargs):
        raise NotImplementedError('Use validated model save() for public settings.')

    def bulk_create(self, *args, **kwargs):
        raise NotImplementedError('Use validated model save() for public settings.')

    def bulk_update(self, *args, **kwargs):
        raise NotImplementedError('Use validated model save() for public settings.')


class ValidatedModel(models.Model):
    objects = ValidatedQuerySet.as_manager()

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        self.full_clean(validate_unique=False, validate_constraints=False)
        return super().save(*args, **kwargs)


class SiteSettings(ValidatedModel):
    id = models.PositiveSmallIntegerField(primary_key=True, default=1, editable=False)
    site_name = models.CharField('نام سایت', max_length=120, default='تیسا ویستا')
    site_name_en = models.CharField('نام انگلیسی', max_length=120, default='TisaVista')
    site_description = models.TextField('معرفی سایت', blank=True)
    logo = SafeImageField('لوگو')
    logo_dark = SafeImageField('لوگوی حالت تیره')
    favicon = SafeImageField('نماد مرورگر')
    default_og_image = SafeImageField('تصویر پیش‌فرض شبکه‌های اجتماعی')
    seo_title = models.CharField('عنوان سئو صفحه نخست', max_length=160, blank=True)
    seo_description = models.CharField('توضیح سئو صفحه نخست', max_length=300, blank=True)
    robots_index_enabled = models.BooleanField('اجازه نمایه‌سازی صفحات عمومی', default=True)
    support_phone = models.CharField('تلفن پشتیبانی', max_length=80, blank=True)
    support_email = models.EmailField('ایمیل پشتیبانی', blank=True)
    support_telegram = models.CharField('نشانی تلگرام پشتیبانی', max_length=500, blank=True, validators=[public_url])
    contact_address = models.TextField('نشانی', blank=True)
    working_hours = models.CharField('ساعات کاری', max_length=255, blank=True)
    footer_description = models.TextField('توضیح پابرگ', blank=True)
    copyright_text = models.CharField('متن حق نشر', max_length=255, blank=True)
    show_hero = models.BooleanField('نمایش بخش اصلی', default=True)
    show_banners = models.BooleanField('نمایش بنرها', default=True)
    show_featured_products = models.BooleanField('نمایش دوره‌های منتخب', default=True)
    show_social_links = models.BooleanField('نمایش شبکه‌های اجتماعی', default=True)

    class Meta:
        verbose_name = 'تنظیمات سایت'
        verbose_name_plural = 'تنظیمات سایت'
        constraints: ClassVar = [models.CheckConstraint(condition=Q(pk=1), name='pages_site_settings_singleton_pk')]

    def save(self, *args, **kwargs):
        if self.pk not in (None, 1):
            raise ValidationError('تنها شناسه مجاز ۱ است.')
        self.pk = 1
        if self._state.adding:
            kwargs['force_insert'] = True
        return super().save(*args, **kwargs)

    @classmethod
    def initialize(cls):
        try:
            with transaction.atomic():
                return cls.objects.get_or_create(pk=1)[0]
        except IntegrityError:
            return cls.objects.get(pk=1)

    def __str__(self):
        return self.site_name


class OrderedContent(ValidatedModel):
    settings = models.ForeignKey(SiteSettings, on_delete=models.CASCADE)
    sort_order = models.PositiveIntegerField('ترتیب نمایش', default=0)
    is_active = models.BooleanField('فعال', default=True)

    class Meta:
        abstract = True
        ordering: ClassVar = ['sort_order', 'pk']


class SocialLink(OrderedContent):
    label = models.CharField('نام شبکه', max_length=80)
    url = models.CharField('نشانی', max_length=500, validators=[public_url])

    class Meta(OrderedContent.Meta):
        verbose_name = 'شبکه اجتماعی'
        verbose_name_plural = 'شبکه‌های اجتماعی'

    def __str__(self):
        return self.label


class FooterGroup(OrderedContent):
    title = models.CharField('عنوان گروه', max_length=120)

    class Meta(OrderedContent.Meta):
        verbose_name = 'گروه پیوند پابرگ'
        verbose_name_plural = 'گروه‌های پیوند پابرگ'

    def __str__(self):
        return self.title


class FooterLink(ValidatedModel):
    group = models.ForeignKey(FooterGroup, on_delete=models.CASCADE, related_name='links')
    label = models.CharField('عنوان پیوند', max_length=120)
    url = models.CharField('نشانی', max_length=500, validators=[public_url])
    sort_order = models.PositiveIntegerField('ترتیب نمایش', default=0)
    is_active = models.BooleanField('فعال', default=True)

    class Meta:
        ordering: ClassVar = ['sort_order', 'pk']
        verbose_name = 'پیوند پابرگ'
        verbose_name_plural = 'پیوندهای پابرگ'

    def __str__(self):
        return self.label


class HeroSection(OrderedContent):
    title = models.CharField('عنوان', max_length=200)
    subtitle = models.CharField('زیرعنوان', max_length=200, blank=True)
    description = models.TextField('توضیح', blank=True)
    desktop_image = PrivateContentImageField('تصویر دسکتاپ')
    mobile_image = PrivateContentImageField('تصویر موبایل')
    primary_button_label = models.CharField('متن دکمه اصلی', max_length=100, blank=True)
    primary_button_url = models.CharField('نشانی دکمه اصلی', max_length=500, blank=True, validators=[public_url])
    secondary_button_label = models.CharField('متن دکمه دوم', max_length=100, blank=True)
    secondary_button_url = models.CharField('نشانی دکمه دوم', max_length=500, blank=True, validators=[public_url])

    class Meta(OrderedContent.Meta):
        verbose_name = 'بخش اصلی صفحه نخست'
        verbose_name_plural = 'بخش‌های اصلی صفحه نخست'

    def __str__(self):
        return self.title


class PromotionalBanner(OrderedContent):
    title = models.CharField('عنوان', max_length=200)
    description = models.TextField('توضیح', blank=True)
    desktop_image = PrivateContentImageField('تصویر دسکتاپ')
    mobile_image = PrivateContentImageField('تصویر موبایل')
    target_url = models.CharField('نشانی مقصد', max_length=500, blank=True, validators=[public_url])
    placement = models.CharField('جایگاه', max_length=20, choices=[('home', 'صفحه نخست')], default='home')
    starts_at = models.DateTimeField('شروع نمایش', blank=True, null=True)
    ends_at = models.DateTimeField('پایان نمایش', blank=True, null=True)

    class Meta(OrderedContent.Meta):
        verbose_name = 'بنر تبلیغاتی'
        verbose_name_plural = 'بنرهای تبلیغاتی'
        constraints: ClassVar = [
            models.CheckConstraint(
                condition=Q(starts_at__isnull=True) | Q(ends_at__isnull=True) | Q(starts_at__lt=F('ends_at')),
                name='pages_banner_valid_interval',
            )
        ]

    def clean(self):
        if self.starts_at and self.ends_at and self.starts_at >= self.ends_at:
            raise ValidationError({'ends_at': 'پایان نمایش باید بعد از شروع باشد.'})

    def __str__(self):
        return self.title


class HomepageSection(OrderedContent):
    section_key = models.CharField(
        'بخش',
        max_length=30,
        choices=[('learning-paths', 'مسیرهای یادگیری'), ('products', 'دوره‌ها'), ('posts', 'منابع رایگان')],
    )
    title = models.CharField('عنوان جایگزین', max_length=160, blank=True)

    class Meta(OrderedContent.Meta):
        verbose_name = 'چیدمان صفحه نخست'
        verbose_name_plural = 'چیدمان صفحه نخست'
        constraints: ClassVar = [
            models.UniqueConstraint(fields=['settings', 'section_key'], name='pages_unique_home_section')
        ]

    def __str__(self):
        return self.get_section_key_display()
