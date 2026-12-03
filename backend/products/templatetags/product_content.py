from django import template
from django.utils.safestring import mark_safe

from config.services.content import clean_rich_text

register = template.Library()


@register.filter
def product_html(value):
    return mark_safe(clean_rich_text(value))  # noqa: S308 -- sanitized with a strict allowlist
