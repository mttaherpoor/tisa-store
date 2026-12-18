from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase

import os
from pathlib import Path
import tempfile
from unittest.mock import patch

from config.services.secrets import read_secret, secret_is_configured


class SecretFileTests(SimpleTestCase):
    def test_file_takes_precedence_and_only_trims_line_endings(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'secret'
            path.write_text(' secret value \n', encoding='utf-8')
            with patch.dict(os.environ, {'TEST_SECRET': 'environment', 'TEST_SECRET_FILE': str(path)}, clear=True):
                self.assertEqual(read_secret('TEST_SECRET'), ' secret value ')
                self.assertTrue(secret_is_configured('TEST_SECRET'))

    def test_environment_fallback_and_missing_value(self):
        with patch.dict(os.environ, {'TEST_SECRET': 'environment'}, clear=True):
            self.assertEqual(read_secret('TEST_SECRET'), 'environment')
        with patch.dict(os.environ, {}, clear=True):
            self.assertFalse(secret_is_configured('TEST_SECRET'))
            with self.assertRaises(ImproperlyConfigured):
                read_secret('TEST_SECRET')

    def test_invalid_or_empty_file_never_falls_back_to_environment(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'secret'
            with patch.dict(os.environ, {'TEST_SECRET': 'fallback', 'TEST_SECRET_FILE': str(path)}, clear=True):
                with self.assertRaises(ImproperlyConfigured):
                    read_secret('TEST_SECRET')
                path.write_text('\n', encoding='utf-8')
                with self.assertRaises(ImproperlyConfigured):
                    read_secret('TEST_SECRET')

    def test_production_settings_read_all_secret_files(self):
        import subprocess
        import sys

        with tempfile.TemporaryDirectory() as directory:
            paths = {}
            for name in ('DJANGO_SECRET_KEY', 'DJANGO_POSTGRES_PASSWORD', 'DJANGO_TELEGRAM_BOT_TOKEN', 'DJANGO_TELEGRAM_WEBHOOK_SECRET', 'DJANGO_ZARINPAL_MERCHANT_ID'):
                path = Path(directory) / name
                path.write_text(f'{name}-test-value\n', encoding='utf-8')
                paths[f'{name}_FILE'] = str(path)
            environment = {
                'DJANGO_SETTINGS_MODULE': 'config.setting.production',
                'DJANGO_ALLOWED_HOSTS': 'localhost',
                'DJANGO_CSRF_TRUSTED_ORIGINS': 'http://localhost',
                'DJANGO_POSTGRES_DB': 'test',
                'DJANGO_POSTGRES_USER': 'test',
                'DJANGO_POSTGRES_HOST': 'localhost',
                'DJANGO_TELEGRAM_BOT_USERNAME': 'test_bot',
                **paths,
            }
            script = '''
from django.conf import settings
assert settings.SECRET_KEY == 'DJANGO_SECRET_KEY-test-value'
assert settings.DATABASES['default']['PASSWORD'] == 'DJANGO_POSTGRES_PASSWORD-test-value'
assert settings.TELEGRAM_BOT_TOKEN == 'DJANGO_TELEGRAM_BOT_TOKEN-test-value'
assert settings.TELEGRAM_WEBHOOK_SECRET == 'DJANGO_TELEGRAM_WEBHOOK_SECRET-test-value'
assert settings.ZARINPAL_MERCHANT_ID == 'DJANGO_ZARINPAL_MERCHANT_ID-test-value'
'''
            result = subprocess.run([sys.executable, '-c', script], env=environment, capture_output=True, text=True, timeout=30)  # noqa: S603 -- static test script
            self.assertEqual(result.returncode, 0, result.stderr)
