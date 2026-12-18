from django.conf import settings
from django.test import SimpleTestCase

import importlib
import os
from pathlib import Path
from unittest.mock import patch


class SettingsStructureTests(SimpleTestCase):
    def test_base_paths_point_to_backend(self):
        self.assertEqual(Path(settings.BASE_DIR), Path(__file__).resolve().parents[3])
        self.assertEqual(Path(settings.TEMPLATES[0]['DIRS'][0]), Path(settings.BASE_DIR) / 'templates')

    def test_environment_settings_apply_expected_security(self):
        from config.setting import base

        self.enterContext(patch.multiple(base, TELEGRAM_BOT_TOKEN='test-only', TELEGRAM_BOT_USERNAME='test_bot',
                                         TELEGRAM_WEBHOOK_SECRET='x' * 32))
        with patch.dict(os.environ, {
            'DJANGO_DEBUG': 'True',
            'DJANGO_POSTGRES_DB': 'test',
            'DJANGO_POSTGRES_USER': 'test',
            'DJANGO_POSTGRES_PASSWORD': 'test',
            'DJANGO_POSTGRES_HOST': 'localhost',
        }, clear=False):
            from config.setting import development, production

            importlib.reload(development)
            importlib.reload(production)
            self.assertTrue(development.DEBUG)
            self.assertFalse(development.SESSION_COOKIE_SECURE)
            self.assertFalse(production.DEBUG)
            self.assertTrue(production.SESSION_COOKIE_SECURE)
            self.assertTrue(production.CSRF_COOKIE_SECURE)

    def test_historical_storage_import_remains_available(self):
        from config.services.storage import VideoStorage as NewVideoStorage
        from config.storage import VideoStorage as LegacyVideoStorage

        self.assertIs(LegacyVideoStorage, NewVideoStorage)
