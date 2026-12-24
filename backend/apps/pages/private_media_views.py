"""Serve site content images only while their content is public or viewable by staff."""

from django.db.models import Q
from django.http import FileResponse, HttpResponseNotFound
from django.utils import timezone
from django.utils.cache import patch_cache_control, patch_vary_headers
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_safe

from .private_media import private_content_storage
from .site_models import HeroSection, PromotionalBanner, SiteSettings


def _staff_can_view(request, model):
    user = request.user
    return (
        user.is_authenticated
        and user.is_active
        and user.is_staff
        and (user.has_perm(f'pages.view_{model}') or user.has_perm(f'pages.change_{model}'))
    )


@never_cache
@require_safe
def site_content_image(request, kind, image_id):
    prefix = 'site-settings' if kind == 'legacy' else 'private-site-settings'
    name = f'{prefix}/{image_id}.webp'
    matching = Q(desktop_image=name) | Q(mobile_image=name)
    allowed = False
    if _staff_can_view(request, 'herosection') and HeroSection.objects.filter(matching).exists():
        allowed = True
    if _staff_can_view(request, 'promotionalbanner') and PromotionalBanner.objects.filter(matching).exists():
        allowed = True
    if not allowed:
        hero = HeroSection.objects.filter(settings__show_hero=True, is_active=True).first()
        selected_hero_id = hero.pk if hero and name in (hero.desktop_image.name, hero.mobile_image.name) else None
        hero_conflict = HeroSection.objects.filter(matching).exclude(pk=selected_hero_id).exists()
        now = timezone.now()
        public_banner = (
            Q(settings__show_banners=True, is_active=True, placement='home')
            & (Q(starts_at__isnull=True) | Q(starts_at__lte=now))
            & (Q(ends_at__isnull=True) | Q(ends_at__gt=now))
        )
        banners = PromotionalBanner.objects.filter(matching)
        banner_conflict = banners.exclude(public_banner).exists()
        brand = (
            kind == 'legacy'
            and SiteSettings.objects.filter(
                Q(logo=name) | Q(logo_dark=name) | Q(favicon=name) | Q(default_og_image=name)
            ).exists()
        )
        allowed = (
            not hero_conflict
            and not banner_conflict
            and (bool(selected_hero_id) or banners.filter(public_banner).exists() or brand)
        )
    if not allowed:
        return HttpResponseNotFound()
    try:
        image = private_content_storage().open(name, 'rb')
    except FileNotFoundError:
        return HttpResponseNotFound()
    response = FileResponse(image, content_type='image/webp')
    response['X-Content-Type-Options'] = 'nosniff'
    response['Content-Disposition'] = 'inline'
    patch_cache_control(response, private=True, no_store=True, max_age=0)
    patch_vary_headers(response, ('Cookie',))
    return response


@never_cache
def deny_site_media(request):
    """Keep malformed or private media paths away from development static serving."""
    return HttpResponseNotFound()
