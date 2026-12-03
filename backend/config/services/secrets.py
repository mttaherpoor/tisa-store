"""Read sensitive configuration from mounted files or environment variables."""
from django.core.exceptions import ImproperlyConfigured

import os
from pathlib import Path


def secret_is_configured(name):
    return bool(os.environ.get(f'{name}_FILE')) or name in os.environ


def read_secret(name):
    path = os.environ.get(f'{name}_FILE')
    if path:
        try:
            value = Path(path).read_text(encoding='utf-8').rstrip('\r\n')
        except (OSError, UnicodeError) as exc:
            raise ImproperlyConfigured(f'Cannot read {name}_FILE') from exc
        if not value:
            raise ImproperlyConfigured(f'{name}_FILE is empty')
        return value
    if name not in os.environ:
        raise ImproperlyConfigured(f'{name} or {name}_FILE is required')
    return os.environ[name]
