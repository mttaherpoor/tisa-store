from django import template
from django.conf import settings
from django.templatetags.static import static
from django.utils.html import strip_tags

import re

from apps.pages.site_models import SiteSettings

register = template.Library()


@register.simple_tag(takes_context=True)
def seo_metadata(context):
    request = context['request']
    obj = context.get('product') or context.get('post') or context.get('learning_path')
    title = f'{obj.title} | TisaVista' if obj else 'TisaVista | GIS & Spatial Intelligence'
    text = (getattr(obj, 'short_description', '') or getattr(obj, 'description', '') or getattr(obj, 'text', '')) if obj else ''
    description = re.sub(r'\s+', ' ', strip_tags(text)).strip()[:160] or 'Learn GIS, Python, spatial analysis and urban planning through practical projects.'
    config = SiteSettings.objects.filter(pk=1).first()
    site_path = request.path
    if obj and config:
        title = f'{obj.title} | {config.site_name_en}'
    if config and site_path == '/':
        title = config.seo_title or title
        description = config.seo_description or description
    private = site_path.startswith(('/accounts/', '/cart/', '/order/', '/payment/', '/admin/'))
    origin = settings.SITE_URL.rstrip('/')
    image = origin + static('images/og-cover.webp')
    if config and config.default_og_image:
        image = config.default_og_image.url
        if image.startswith('/'):
            image = origin + image
    if obj and getattr(obj, 'image', None):
        image = obj.image.url
        if image.startswith('/'):
            image = origin + image
    canonical = origin + site_path
    page = request.GET.get('page', '')
    if page.isascii() and page.isdigit() and int(page) > 1:
        canonical += '?page=' + str(int(page))
    return {'site_name': config.site_name_en if config else 'TisaVista',
            'favicon': config.favicon.url if config and config.favicon else static('images/favicon.png'),
            'home_title': config.seo_title if config and site_path == '/' else '',
            'title': title, 'description': description, 'canonical': canonical, 'image': image,
            'robots': 'noindex, nofollow' if private or (config and not config.robots_index_enabled) else 'index, follow',
            'locale': 'fa_IR' if request.LANGUAGE_CODE.startswith('fa') else 'en_US'}
