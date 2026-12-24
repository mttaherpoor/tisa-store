"""Read-only, deliberately bounded public presentation contract."""

from drf_spectacular.utils import extend_schema, extend_schema_field
from rest_framework import serializers, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from django.db.models import Prefetch, Q
from django.utils import timezone
from django.utils.cache import patch_cache_control

from .site_models import (
    FooterGroup,
    FooterLink,
    HeroSection,
    HomepageSection,
    PromotionalBanner,
    SiteSettings,
    SocialLink,
)


@extend_schema_field({'type': 'string', 'nullable': True})
class PublicImageField(serializers.Field):
    def to_representation(self, value):
        return value.url if value else None


class SocialSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialLink
        fields = ('label', 'url')


class FooterLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = FooterLink
        fields = ('label', 'url')


class FooterGroupSerializer(serializers.ModelSerializer):
    links = FooterLinkSerializer(many=True, source='public_links')

    class Meta:
        model = FooterGroup
        fields = ('title', 'links')


class HeroSerializer(serializers.ModelSerializer):
    desktop_image = PublicImageField()
    mobile_image = PublicImageField()

    class Meta:
        model = HeroSection
        fields = (
            'title',
            'subtitle',
            'description',
            'desktop_image',
            'mobile_image',
            'primary_button_label',
            'primary_button_url',
            'secondary_button_label',
            'secondary_button_url',
        )


class BannerSerializer(serializers.ModelSerializer):
    desktop_image = PublicImageField()
    mobile_image = PublicImageField()

    class Meta:
        model = PromotionalBanner
        fields = ('title', 'description', 'desktop_image', 'mobile_image', 'target_url', 'placement')


class SectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageSection
        fields = ('section_key', 'title')


class SiteSettingsSerializer(serializers.ModelSerializer):
    logo = PublicImageField()
    logo_dark = PublicImageField()
    favicon = PublicImageField()
    default_og_image = PublicImageField()
    social_links = SocialSerializer(many=True, source='public_social_links')
    footer_groups = FooterGroupSerializer(many=True, source='public_footer_groups')
    hero = HeroSerializer(allow_null=True, source='public_hero')
    banners = BannerSerializer(many=True, source='public_banners')
    sections = SectionSerializer(many=True, source='public_sections')
    configured = serializers.BooleanField(source='public_configured')
    sections_configured = serializers.BooleanField(source='public_sections_configured')

    class Meta:
        model = SiteSettings
        fields = (
            'configured',
            'sections_configured',
            'site_name',
            'site_name_en',
            'site_description',
            'logo',
            'logo_dark',
            'favicon',
            'default_og_image',
            'seo_title',
            'seo_description',
            'robots_index_enabled',
            'support_phone',
            'support_email',
            'support_telegram',
            'contact_address',
            'working_hours',
            'footer_description',
            'copyright_text',
            'show_hero',
            'show_banners',
            'show_featured_products',
            'show_social_links',
            'social_links',
            'footer_groups',
            'hero',
            'banners',
            'sections',
        )


class SiteSettingsViewSet(viewsets.ViewSet):
    permission_classes = (AllowAny,)
    authentication_classes = ()
    http_method_names = ('get', 'head', 'options')

    @extend_schema(responses=SiteSettingsSerializer)
    def retrieve(self, request):
        settings = SiteSettings.objects.filter(pk=1).first()
        configured = settings is not None
        settings = settings or SiteSettings()
        settings.public_configured = configured
        settings.public_social_links = (
            list(SocialLink.objects.filter(settings_id=1, is_active=True)[:30])
            if configured and settings.show_social_links
            else []
        )
        groups = FooterGroup.objects.filter(settings_id=1, is_active=True).prefetch_related(
            Prefetch('links', queryset=FooterLink.objects.filter(is_active=True)[:30], to_attr='public_links')
        )
        settings.public_footer_groups = list(groups[:20]) if configured else []
        settings.public_hero = (
            HeroSection.objects.filter(settings_id=1, is_active=True).first()
            if configured and settings.show_hero
            else None
        )
        now = timezone.now()
        settings.public_banners = (
            list(
                PromotionalBanner.objects.filter(settings_id=1, is_active=True, placement='home')
                .filter(Q(starts_at__isnull=True) | Q(starts_at__lte=now))
                .filter(Q(ends_at__isnull=True) | Q(ends_at__gt=now))[:30]
            )
            if configured and settings.show_banners
            else []
        )
        settings.public_sections_configured = configured and HomepageSection.objects.filter(settings_id=1).exists()
        settings.public_sections = (
            list(HomepageSection.objects.filter(settings_id=1, is_active=True)[:3]) if configured else []
        )
        response = Response(SiteSettingsSerializer(settings).data)
        patch_cache_control(response, no_store=True)
        return response
