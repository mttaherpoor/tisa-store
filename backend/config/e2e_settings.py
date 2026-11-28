from .test_settings import *
from pathlib import Path
import os
TISA_E2E = True
DEBUG = True
ALLOWED_HOSTS = ['localhost', '127.0.0.1']
DATABASES = {'default': {'ENGINE': 'django.db.backends.sqlite3', 'NAME': os.environ.get('TISA_E2E_DB', str(Path('/tmp/tisa-e2e.sqlite3')))}}
ZARINPAL_MERCHANT_ID = 'e2e-disabled'
SITE_URL = 'http://127.0.0.1:8099'
