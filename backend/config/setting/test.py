"""Isolated test configuration; never uses application database credentials."""
import getpass
import os
from unittest.mock import patch
import uuid

from environs import Env

# Shared settings are imported with isolated values and never load a local .env.
_test_environment = {
    'DJANGO_SETTINGS_MODULE': 'config.setting.test',
    'DJANGO_SECRET_KEY': 'tests-only-not-for-production',
    'DJANGO_DEBUG': 'False',
    'DJANGO_ALLOWED_HOSTS': 'testserver,localhost,127.0.0.1',
    'DJANGO_CSRF_TRUSTED_ORIGINS': 'http://localhost',
    'DJANGO_ZARINPAL_MERCHANT_ID': 'test-only',
}
with patch.dict(os.environ, _test_environment, clear=True), patch.object(Env, 'read_env'):
    from .base import *

# Local PostgreSQL 17 uses peer authentication. CI can override these defaults.
_remote_test_host = os.environ.get('TISA_TEST_POSTGRES_HOST')
DATABASES = {'default': {
    'ENGINE': 'django.db.backends.postgresql',
    'NAME': os.environ.get('TISA_TEST_POSTGRES_DB', 'postgres'),
    'USER': os.environ.get('TISA_TEST_POSTGRES_USER', 'postgres' if _remote_test_host else getpass.getuser()),
    'PASSWORD': os.environ.get('TISA_TEST_POSTGRES_PASSWORD', 'postgres' if _remote_test_host else ''),
    'HOST': _remote_test_host or '/var/run/postgresql',
    'PORT': os.environ.get('TISA_TEST_POSTGRES_PORT', '5432' if _remote_test_host else '5434'),
    'OPTIONS': {'connect_timeout': 5},
    'TEST': {'NAME': 'test_tisa_' + uuid.uuid4().hex[:12]},
}}

SECURE_SSL_REDIRECT = False
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']

REST_FRAMEWORK = {
    **REST_FRAMEWORK,
    'DEFAULT_THROTTLE_RATES':
        {
        'anon': '10000/minute',
        'user': '10000/minute',
        'comment': '10000/minute',
        'contact': '10000/minute'
        }
}

# Browser runs opt in explicitly and always use a caller-provided temporary database.
if os.environ.get('TISA_E2E') == '1':
    if not os.environ.get('TISA_E2E_DB'):
        raise RuntimeError('TISA_E2E_DB is required for browser tests')
    TISA_E2E = True
    TELEGRAM_CONSOLE = True
    TELEGRAM_BOT_USERNAME = 'tisa_local_test_bot'
    DEBUG = True
    ALLOWED_HOSTS = ['localhost', '127.0.0.1']
    DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': os.environ['TISA_E2E_DB']}}
    ZARINPAL_MERCHANT_ID = 'e2e-disabled'
    SITE_URL = 'http://127.0.0.1:8099'
