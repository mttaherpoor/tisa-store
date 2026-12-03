"""Load the Vite entry only when a production build is available."""
from django import template
from django.conf import settings
from django.templatetags.static import static
from django.utils.html import format_html, format_html_join

import json
from pathlib import Path

register = template.Library()

@register.simple_tag
def home_assets():
    manifest = Path(settings.BASE_DIR) / "static/home/.vite/manifest.json"
    if not manifest.exists():
        return ""
    entry = json.loads(manifest.read_text())["src/main.tsx"]
    styles = format_html_join("", '<link rel="stylesheet" href="{}">', ((static("home/" + css),) for css in entry.get("css", [])))
    return format_html('{}<script type="module" src="{}"></script>', styles, static("home/" + entry["file"]))
