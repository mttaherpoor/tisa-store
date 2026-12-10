from django import template
from django.conf import settings
from django.templatetags.static import static
from django.utils.html import strip_tags

import re

register = template.Library()


@register.simple_tag(takes_context=True)
def seo_metadata(context):
    request = context['request']
    obj = context.get('product') or context.get('post') or context.get('learning_path')
    title = f'{obj.title} | TisaVista' if obj else 'TisaVista | GIS & Spatial Intelligence'
    text = (getattr(obj, 'short_description', '') or getattr(obj, 'description', '') or getattr(obj, 'text', '')) if obj else ''
    description = re.sub(r'\s+', ' ', strip_tags(text)).strip()[:160] or 'Learn GIS, Python, spatial analysis and urban planning through practical projects.'
    site_path = request.path.removeprefix('/api/v1/site')
    private = site_path.startswith(('/accounts/', '/cart/', '/order/', '/payment/', '/admin/'))
    origin = settings.SITE_URL.rstrip('/')
    image = origin + static('images/og-cover.webp')
    if obj and getattr(obj, 'image', None):
        image = obj.image.url
        if image.startswith('/'):
            image = origin + image
    canonical = origin + site_path
    page = request.GET.get('page', '')
    if page.isascii() and page.isdigit() and int(page) > 1:
        canonical += '?page=' + str(int(page))
    return {'title': title, 'description': description, 'canonical': canonical, 'image': image,
            'robots': 'noindex, nofollow' if private else 'index, follow',
            'locale': 'fa_IR' if request.LANGUAGE_CODE.startswith('fa') else 'en_US'}
