from django import template
from django.utils.safestring import mark_safe

from config.services.content import clean_rich_text as clean_article_html

register = template.Library()


@register.filter
def article_html(value):
    return mark_safe(clean_article_html(value))  # noqa: S308 -- sanitized with a strict allowlist
