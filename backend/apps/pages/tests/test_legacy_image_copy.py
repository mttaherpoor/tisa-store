from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from io import BytesIO, StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from uuid import uuid4

from apps.pages.site_models import PromotionalBanner, SiteSettings


class LegacyImageCopyTests(TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.public = Path(self.tmp.name) / 'public'
        self.private = Path(self.tmp.name) / 'private'
        self.override = override_settings(MEDIA_ROOT=str(self.public), SITE_CONTENT_PRIVATE_ROOT=str(self.private))
        self.override.enable()
        self.addCleanup(self.override.disable)
        self.site = SiteSettings.initialize()
        self.name = f'site-settings/{uuid4().hex}.webp'
        default_storage.save(self.name, ContentFile(b'original-image'))
        self.banner = PromotionalBanner.objects.create(
            settings=self.site, title='Draft', is_active=False, desktop_image=self.name
        )

    def run_copy(self, *args):
        output = StringIO()
        call_command('copy_legacy_site_images', *args, stdout=output)
        return output.getvalue()

    def test_dry_run_and_idempotent_verified_copy_preserve_source(self):
        self.assertIn('would copy: 1', self.run_copy())
        self.assertFalse(self.private.exists())
        self.assertIn('Copied: 1', self.run_copy('--apply'))
        self.assertEqual((self.private / self.name).read_bytes(), b'original-image')
        self.assertEqual((self.public / self.name).read_bytes(), b'original-image')
        self.assertIn('already verified: 1', self.run_copy('--apply'))
        self.assertEqual(PromotionalBanner.objects.get(pk=self.banner.pk).desktop_image.name, self.name)

    def test_existing_mismatch_is_not_overwritten(self):
        destination = self.private / self.name
        destination.parent.mkdir(parents=True)
        destination.write_bytes(b'different')
        with self.assertRaises(CommandError):
            self.run_copy('--apply')
        self.assertEqual(destination.read_bytes(), b'different')
        self.assertEqual((self.public / self.name).read_bytes(), b'original-image')

    def test_concurrent_copies_are_verified_and_do_not_overwrite(self):
        from concurrent.futures import ThreadPoolExecutor

        from apps.pages.management.commands.copy_legacy_site_images import _copy_verified, _source_digest
        from apps.pages.private_media import _private_storage

        expected = _source_digest(self.name)
        with ThreadPoolExecutor(max_workers=2) as executor:
            futures = [executor.submit(_copy_verified, self.name, expected, _private_storage()) for _ in range(2)]
            for future in futures:
                future.result()
        self.assertEqual((self.private / self.name).read_bytes(), b'original-image')
        self.assertEqual((self.public / self.name).read_bytes(), b'original-image')
        self.assertEqual(list((self.private / 'site-settings').glob('.site-image-copy-*')), [])

    def test_symlinked_destination_and_oversized_source_are_rejected(self):
        self.private.mkdir()
        (self.private / 'site-settings').symlink_to(self.public / 'site-settings', target_is_directory=True)
        with self.assertRaises(CommandError):
            self.run_copy('--apply')
        self.assertEqual((self.public / self.name).read_bytes(), b'original-image')
        (self.private / 'site-settings').unlink()
        with (
            patch('apps.pages.management.commands.copy_legacy_site_images.MAX_BYTES', 4),
            self.assertRaises(CommandError),
        ):
            self.run_copy('--apply')
        self.assertFalse((self.private / self.name).exists())
        self.assertTrue((self.public / self.name).exists())

    def test_shared_branding_is_rejected(self):
        self.site.logo = self.name
        self.site.save()
        with self.assertRaises(CommandError):
            self.run_copy('--apply')
        self.assertFalse(self.private.exists())
        self.assertTrue((self.public / self.name).exists())

    def test_remote_storage_and_changing_source(self):
        with patch('apps.pages.management.commands.copy_legacy_site_images.default_storage') as source:
            source.open.side_effect = lambda name, mode: BytesIO(b'remote-image')
            self.assertIn('Copied: 1', self.run_copy('--apply'))
            self.assertEqual((self.private / self.name).read_bytes(), b'remote-image')
        (self.private / self.name).unlink()
        with patch('apps.pages.management.commands.copy_legacy_site_images.default_storage') as source:
            source.open.side_effect = [BytesIO(b'first'), BytesIO(b'changed')]
            with self.assertRaises(CommandError):
                self.run_copy('--apply')
        self.assertFalse((self.private / self.name).exists())
        self.assertEqual((self.public / self.name).read_bytes(), b'original-image')

    def test_proxy_guard_preserves_branding_and_blocks_drafts_and_conflicts(self):
        legacy_url = '/media/' + self.name
        self.assertEqual(self.client.get(legacy_url).status_code, 404)
        self.site.logo = self.name
        self.site.save()
        # A file shared with unpublished content fails closed, even if it is branding.
        self.assertEqual(self.client.get(legacy_url).status_code, 404)
        self.banner.desktop_image = ''
        self.banner.save()
        response = self.client.get(legacy_url)
        self.assertEqual(response.status_code, 200)
        self.assertIn('no-store', response['Cache-Control'])
        self.assertEqual(b''.join(response.streaming_content), b'original-image')
        self.site.logo = ''
        self.site.save()
        self.assertEqual(self.client.get(legacy_url).status_code, 404)

    def test_shared_image_with_inactive_and_active_content_fails_closed(self):
        active = PromotionalBanner.objects.create(settings=self.site, title='Live', desktop_image=self.name)
        self.assertEqual(self.client.get('/media/' + self.name).status_code, 404)
        self.banner.delete()
        response = self.client.get('/media/' + self.name)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b''.join(response.streaming_content), b'original-image')
        active.is_active = False
        active.save()
        self.assertEqual(self.client.get('/media/' + self.name).status_code, 404)
