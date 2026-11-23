from .test_settings import *
from pathlib import Path
TISA_E2E = True
DEBUG = True
ALLOWED_HOSTS = ['localhost', '127.0.0.1']
DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': str(Path('/tmp/tisa-e2e.sqlite3'))}}
ZARINPAL_MERCHANT_ID = 'e2e-disabled'
SITE_URL = 'http://127.0.0.1:8099'
