from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.exceptions import ImproperlyConfigured
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone

from datetime import timedelta
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from uuid import uuid4

from PIL import Image

from apps.pages.private_media import private_content_storage
from apps.pages.site_models import HeroSection, PromotionalBanner, SiteSettings


def uploaded_image():
    content = BytesIO()
    Image.new('RGB', (8, 8), 'red').save(content, 'PNG')
    return SimpleUploadedFile('image.png', content.getvalue(), content_type='image/png')


class PrivateMediaTests(TestCase):
    def setUp(self):
        self.directory = TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.public_root = Path(self.directory.name) / 'public'
        self.private_root = Path(self.directory.name) / 'private'
        self.settings_override = override_settings(
            MEDIA_ROOT=str(self.public_root), SITE_CONTENT_PRIVATE_ROOT=str(self.private_root)
        )
        self.settings_override.enable()
        self.addCleanup(self.settings_override.disable)
        self.site = SiteSettings.initialize()

    def test_scheduled_banner_has_no_public_file_and_is_gated(self):
        now = timezone.now()
        banner = PromotionalBanner.objects.create(
            settings=self.site, title='Future', starts_at=now + timedelta(hours=1), desktop_image=uploaded_image()
        )
        name, url = banner.desktop_image.name, banner.desktop_image.url
        self.assertTrue((self.private_root / name).is_file())
        self.assertFalse((self.public_root / name).exists())
        self.assertTrue(url.startswith('/site-content/'))
        response = self.client.get(url)
        self.assertEqual(response.status_code, 404)
        self.assertIn('no-store', response['Cache-Control'])
        self.assertEqual(self.client.get('/media/' + name).status_code, 404)
        self.assertEqual(self.client.get('/api/v1/site-settings/').json()['banners'], [])

        banner.starts_at = now - timedelta(hours=1)
        banner.ends_at = now + timedelta(hours=1)
        banner.save()
        self.assertEqual(self.client.get('/api/v1/site-settings/').json()['banners'][0]['desktop_image'], url)
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'image/webp')
        self.assertEqual(response['Content-Disposition'], 'inline')
        self.assertIn('no-store', response['Cache-Control'])
        self.assertTrue(b''.join(response.streaming_content).startswith(b'RIFF'))
        banner.is_active = False
        banner.save()
        self.assertEqual(self.client.get(url).status_code, 404)
        banner.is_active = True
        banner.ends_at = now - timedelta(minutes=1)
        banner.save()
        self.assertEqual(self.client.get(url).status_code, 404)

    def test_only_selected_hero_and_enabled_flags_are_public(self):
        hero = HeroSection.objects.create(
            settings=self.site, title='First', sort_order=0, desktop_image=uploaded_image()
        )
        second = HeroSection.objects.create(
            settings=self.site, title='Second', sort_order=1, desktop_image=uploaded_image()
        )
        self.assertEqual(self.client.get(hero.desktop_image.url).status_code, 200)
        self.assertEqual(self.client.get(second.desktop_image.url).status_code, 404)
        self.site.show_hero = False
        self.site.save()
        self.assertEqual(self.client.get(hero.desktop_image.url).status_code, 404)
        banner = PromotionalBanner.objects.create(settings=self.site, title='Banner', desktop_image=uploaded_image())
        self.site.show_banners = False
        self.site.save()
        self.assertEqual(self.client.get(banner.desktop_image.url).status_code, 404)

    def test_only_authorized_staff_can_preview_draft(self):
        banner = PromotionalBanner.objects.create(
            settings=self.site, title='Draft', is_active=False, desktop_image=uploaded_image()
        )
        user = get_user_model().objects.create_user(mobile='09120000123', is_staff=True)
        self.client.force_login(user)
        self.assertEqual(self.client.get(banner.desktop_image.url).status_code, 404)
        user.user_permissions.add(
            Permission.objects.get(content_type__app_label='pages', codename='view_promotionalbanner')
        )
        user = get_user_model().objects.get(pk=user.pk)
        self.client.force_login(user)
        response = self.client.get(banner.desktop_image.url)
        self.assertEqual(response.status_code, 200)
        self.assertIn('no-store', response['Cache-Control'])
        self.assertIn('Cookie', response['Vary'])
        self.assertTrue(b''.join(response.streaming_content).startswith(b'RIFF'))
        self.client.logout()
        self.assertEqual(self.client.get(banner.desktop_image.url).status_code, 404)
        self.assertEqual(self.client.post(banner.desktop_image.url).status_code, 405)

    def test_legacy_file_is_preserved_and_available_through_guarded_route(self):
        name = f'site-settings/{uuid4().hex}.webp'
        default_storage.save(name, ContentFile(b'legacy-bytes'))
        banner = PromotionalBanner.objects.create(settings=self.site, title='Legacy', desktop_image=name)
        response = self.client.get(banner.desktop_image.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b''.join(response.streaming_content), b'legacy-bytes')
        self.assertTrue(default_storage.exists(name))
        banner.is_active = False
        banner.save()
        self.assertEqual(self.client.get(banner.desktop_image.url).status_code, 404)
        self.assertTrue(default_storage.exists(name))

    def test_legacy_read_uses_storage_api_not_local_paths(self):
        name = f'site-settings/{uuid4().hex}.webp'
        banner = PromotionalBanner.objects.create(settings=self.site, title='Remote', desktop_image=name)
        with patch('apps.pages.private_media.default_storage') as storage:
            storage.exists.return_value = True
            storage.open.return_value = ContentFile(b'remote-image')
            response = self.client.get(banner.desktop_image.url)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(b''.join(response.streaming_content), b'remote-image')
            storage.open.assert_called_once_with(name, 'rb')

    def test_missing_new_private_file_never_falls_back_to_public_storage(self):
        banner = PromotionalBanner.objects.create(settings=self.site, title='Private', desktop_image=uploaded_image())
        name = banner.desktop_image.name
        (self.private_root / name).unlink()
        with patch('apps.pages.private_media.default_storage') as storage:
            self.assertEqual(self.client.get(banner.desktop_image.url).status_code, 404)
            storage.open.assert_not_called()
            storage.exists.assert_not_called()

    def test_public_media_cannot_be_chosen_for_private_storage(self):
        with (
            override_settings(SITE_CONTENT_PRIVATE_ROOT=str(self.public_root / 'unsafe')),
            self.assertRaises(ImproperlyConfigured),
        ):
            private_content_storage().save('site-settings/test.webp', ContentFile(b'test'))

    @override_settings(SITE_URL='https://example.test')
    def test_django_home_returns_fresh_metadata_in_html_without_javascript(self):
        self.site.seo_title = 'عنوان اول'
        self.site.seo_description = 'توضیح اول'
        self.site.robots_index_enabled = False
        self.site.default_og_image = uploaded_image()
        self.site.favicon = uploaded_image()
        self.site.save()
        response = self.client.get('/')
        self.assertContains(response, '<title>\n    عنوان اول\n  </title>', html=True)
        self.assertContains(response, '<meta property="og:title" content="عنوان اول">', html=True)
        self.assertContains(response, '<meta name="description" content="توضیح اول">', html=True)
        self.assertContains(response, '<meta name="robots" content="noindex, nofollow">', html=True)
        self.assertContains(response, '<link rel="canonical" href="https://example.test/">', html=True)
        self.assertContains(
            response,
            f'<meta property="og:image" content="https://example.test{self.site.default_og_image.url}">',
            html=True,
        )
        self.assertContains(response, f'<link rel="icon" href="{self.site.favicon.url}">', html=True)
        self.assertIn('no-store', response['Cache-Control'])
        self.site.seo_title = 'عنوان دوم'
        self.site.save()
        self.assertContains(self.client.get('/'), '<meta property="og:title" content="عنوان دوم">', html=True)
