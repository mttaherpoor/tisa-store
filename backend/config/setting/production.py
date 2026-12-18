"""Settings for production deployment."""
import re

from django.core.exceptions import ImproperlyConfigured

from config.services.secrets import read_secret, secret_is_configured

from .base import *

DEBUG = False
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_SSL_REDIRECT = env.bool('DJANGO_SECURE_SSL_REDIRECT', True)

# Environment-specific values fall back to the existing deployment variables.
def _database_value(key):
    if key == 'PASSWORD':
        specific_name = 'DJANGO_PRODUCTION_POSTGRES_PASSWORD'
        return read_secret(specific_name if secret_is_configured(specific_name) else 'DJANGO_POSTGRES_PASSWORD')
    specific = env(f'DJANGO_PRODUCTION_POSTGRES_{key}', default=None)
    return specific if specific is not None else env(f'DJANGO_POSTGRES_{key}')


DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': _database_value('DB'),
        'USER': _database_value('USER'),
        'PASSWORD': _database_value('PASSWORD'),
        'HOST': _database_value('HOST'),
        'PORT': env.int('DJANGO_PRODUCTION_POSTGRES_PORT', default=env.int('DJANGO_POSTGRES_PORT', 5432)),
    },
}

if (not TELEGRAM_BOT_TOKEN or not re.fullmatch(r'[A-Za-z0-9_]{5,32}', TELEGRAM_BOT_USERNAME)
        or not re.fullmatch(r'[A-Za-z0-9_-]{32,256}', TELEGRAM_WEBHOOK_SECRET)
        or TELEGRAM_WEBHOOK_SECRET in (TELEGRAM_BOT_TOKEN, SECRET_KEY)):
    raise ImproperlyConfigured('Configure the Telegram bot and an independent webhook secret.')
