"""Isolated test configuration; never uses application database credentials."""
import os
for key, value in {
    'DJANGO_SECRET_KEY': 'tests-only-6c73a2931e80e449a4c9e73189091fdb8fe346deec636fa2',
    'DJANGO_DEBUG': 'False', 'DJANGO_ALLOWED_HOSTS': 'testserver,localhost,127.0.0.1',
    'DJANGO_CSRF_TRUSTED_ORIGINS': 'http://localhost',
    'DJANGO_POSTGRES_DB': 'test', 'DJANGO_POSTGRES_USER': 'test',
    'DJANGO_POSTGRES_PASSWORD': 'test', 'DJANGO_POSTGRES_HOST': 'localhost',
    'DJANGO_EMAIL_HOST_USER': '', 'DJANGO_EMAIL_HOST_PASSWORD': '',
    'DJANGO_ZARINPAL_MERCHANT_ID': 'test-only',
}.items():
    os.environ[key] = value
from .settings import *
DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': ':memory:'}}
if os.environ.get('TISA_TEST_POSTGRES_HOST'):
    DATABASES = {'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.environ.get('TISA_TEST_POSTGRES_DB', 'tisa_test'),
        'USER': os.environ.get('TISA_TEST_POSTGRES_USER', 'postgres'),
        'PASSWORD': os.environ.get('TISA_TEST_POSTGRES_PASSWORD', 'postgres'),
        'HOST': os.environ['TISA_TEST_POSTGRES_HOST'],
        'PORT': os.environ.get('TISA_TEST_POSTGRES_PORT', '5432'),
        'OPTIONS': {'connect_timeout': 5},
    }}
SECURE_SSL_REDIRECT = False
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']
REST_FRAMEWORK = {**REST_FRAMEWORK, 'DEFAULT_THROTTLE_RATES': {'anon': '10000/minute', 'user': '10000/minute'}}
