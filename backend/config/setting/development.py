"""Settings for local development and non-production previews."""
from config.services.secrets import read_secret, secret_is_configured

from .base import *

DEBUG = env.bool('DJANGO_DEBUG', True)
SECURE_SSL_REDIRECT = env.bool('DJANGO_SECURE_SSL_REDIRECT', not DEBUG)
SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG

# Environment-specific values fall back to the existing deployment variables.
def _database_value(key):
    if key == 'PASSWORD':
        specific_name = 'DJANGO_DEVELOPMENT_POSTGRES_PASSWORD'
        return read_secret(specific_name if secret_is_configured(specific_name) else 'DJANGO_POSTGRES_PASSWORD')
    specific = env(f'DJANGO_DEVELOPMENT_POSTGRES_{key}', default=None)
    return specific if specific is not None else env(f'DJANGO_POSTGRES_{key}')


DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': _database_value('DB'),
        'USER': _database_value('USER'),
        'PASSWORD': _database_value('PASSWORD'),
        'HOST': _database_value('HOST'),
        'PORT': env.int('DJANGO_DEVELOPMENT_POSTGRES_PORT', default=env.int('DJANGO_POSTGRES_PORT', 5432)),
    },
}
TELEGRAM_CONSOLE = DEBUG and env.bool('DJANGO_TELEGRAM_CONSOLE', False)
