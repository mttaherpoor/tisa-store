from django.contrib import admin
from django.utils.html import format_html

from .models import FAQ
from .site_models import (
    FooterGroup,
    FooterLink,
    HeroSection,
    HomepageSection,
    PromotionalBanner,
    SiteSettings,
    SocialLink,
)


@admin.register(FAQ)
class FAQAdmin(admin.ModelAdmin):
    list_display = ("question", "order")
    ordering = ("order",)


class SocialInline(admin.TabularInline):
    model = SocialLink
    extra = 0


class FooterGroupInline(admin.TabularInline):
    model = FooterGroup
    extra = 0
    show_change_link = True


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    inlines = (SocialInline, FooterGroupInline)
    readonly_fields = ('logo_preview',)
    fieldsets = (
        ('عمومی و برند', {'fields': ('site_name', 'site_name_en', 'site_description', 'logo', 'logo_dark', 'logo_preview', 'favicon', 'default_og_image')}),
        ('سئو', {'fields': ('seo_title', 'seo_description', 'robots_index_enabled')}),
        ('تماس', {'fields': ('support_phone', 'support_email', 'support_telegram', 'contact_address', 'working_hours')}),
        ('پابرگ', {'fields': ('footer_description', 'copyright_text')}),
        ('نمایش صفحه نخست', {'fields': ('show_hero', 'show_banners', 'show_featured_products', 'show_social_links')}),
    )

    def get_form(self, request, obj=None, **kwargs):
        form = super().get_form(request, obj, **kwargs)
        hints = {
            'logo': 'تصویر JPEG، PNG یا WebP تا 10 مگابایت؛ فایل به WebP تبدیل می‌شود.',
            'favicon': 'تصویر نماد مرورگر؛ SVG پذیرفته نمی‌شود.',
            'seo_title': 'عنوان صفحه نخست؛ عنوان صفحات محصول و مقاله حفظ می‌شود.',
            'robots_index_enabled': 'این گزینه فقط بر متادیتای صفحات عمومی اثر می‌گذارد.',
            'show_social_links': 'برای پنهان کردن همه پیوندهای شبکه‌های اجتماعی غیرفعال کنید.',
        }
        for name, hint in hints.items():
            if name in form.base_fields:
                form.base_fields[name].help_text = hint
        return form

    @admin.display(description='پیش‌نمایش لوگو')
    def logo_preview(self, obj):
        return format_html('<img src="{}" alt="" style="max-width:160px;max-height:90px">', obj.logo.url) if obj and obj.logo else '—'

    def has_add_permission(self, request):
        return super().has_add_permission(request) and not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


class FooterLinkInline(admin.TabularInline):
    model = FooterLink
    extra = 0


@admin.register(FooterGroup)
class FooterGroupAdmin(admin.ModelAdmin):
    list_display = ('title', 'sort_order', 'is_active')
    list_filter = ('is_active',)
    inlines = (FooterLinkInline,)


@admin.register(HeroSection)
class HeroSectionAdmin(admin.ModelAdmin):
    list_display = ('title', 'sort_order', 'is_active')
    list_filter = ('is_active',)


@admin.register(PromotionalBanner)
class PromotionalBannerAdmin(admin.ModelAdmin):
    list_display = ('title', 'placement', 'sort_order', 'is_active', 'starts_at', 'ends_at')
    list_filter = ('placement', 'is_active', 'starts_at', 'ends_at')


@admin.register(HomepageSection)
class HomepageSectionAdmin(admin.ModelAdmin):
    list_display = ('section_key', 'title', 'sort_order', 'is_active')
    list_filter = ('is_active', 'section_key')
