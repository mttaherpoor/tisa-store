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
    if settings.FRONTEND_ASSETS_FROM_PROXY:
        return format_html(
            '<link rel="stylesheet" href="{}"><script type="module" src="{}"></script>',
            static("home/entry.css"), static("home/entry.js"),
        )

    manifests = (
        Path(settings.BASE_DIR.parent) / "frontend/dist/.vite/manifest.json",
        Path(settings.BASE_DIR) / "static/home/.vite/manifest.json",
    )
    manifest = next((candidate for candidate in manifests if candidate.is_file()), None)
    if manifest is None:
        return ""
    entry = json.loads(manifest.read_text())["src/main.tsx"]
    styles = format_html_join("", '<link rel="stylesheet" href="{}">', ((static("home/" + css),) for css in entry.get("css", [])))
    return format_html('{}<script type="module" src="{}"></script>', styles, static("home/" + entry["file"]))
