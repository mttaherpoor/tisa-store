from django.contrib import admin
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, connection, transaction
from django.test import RequestFactory, TestCase, TransactionTestCase, override_settings
from django.test.utils import CaptureQueriesContext
from django.utils import timezone

from datetime import timedelta
from io import BytesIO
from tempfile import TemporaryDirectory
from unittest import skipUnless

from PIL import Image

from apps.pages.admin import SiteSettingsAdmin
from apps.pages.site_models import (
    FooterGroup,
    FooterLink,
    HeroSection,
    HomepageSection,
    PromotionalBanner,
    SiteSettings,
    SocialLink,
)


class SiteSettingsTests(TestCase):
    def test_missing_settings_are_safe_and_read_only(self):
        response = self.client.get('/api/v1/site-settings/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['site_name'], 'تیسا ویستا')
        self.assertFalse(response.json()['configured'])
        self.assertFalse(SiteSettings.objects.exists())
        self.assertIn('no-store', response['Cache-Control'])
        self.assertEqual(self.client.post('/api/v1/site-settings/', {}).status_code, 405)
        self.assertEqual(self.client.patch('/api/v1/site-settings/', {}).status_code, 405)

    def test_singleton_constraint_and_controlled_initialize(self):
        first = SiteSettings.initialize()
        self.assertEqual(first.pk, 1)
        self.assertEqual(SiteSettings.initialize().pk, 1)
        with self.assertRaises(ValidationError):
            SiteSettings(pk=2).save()
        with self.assertRaises(IntegrityError), transaction.atomic():
            SiteSettings().save()
        with self.assertRaises(IntegrityError), transaction.atomic(), connection.cursor() as cursor:
            cursor.execute('UPDATE pages_sitesettings SET id = 2 WHERE id = 1')
        with self.assertRaises(NotImplementedError):
            SiteSettings.objects.update(site_name='unsafe')

    def test_admin_form_can_create_initial_configuration(self):
        request = RequestFactory().get('/admin/')
        request.user = type('Staff', (), {'has_perm': lambda self, perm: True})()
        model_admin = SiteSettingsAdmin(SiteSettings, admin.site)
        form = model_admin.get_form(request)(data={'site_name': 'تیسا ویستا', 'site_name_en': 'TisaVista'})
        self.assertTrue(form.is_valid(), form.errors)
        self.assertEqual(form.save().pk, 1)

    def test_admin_disallows_duplicate_and_delete(self):
        obj = SiteSettings.initialize()
        request = RequestFactory().get('/admin/')
        request.user = type('Staff', (), {'has_perm': lambda self, perm: True})()
        model_admin = SiteSettingsAdmin(SiteSettings, admin.site)
        self.assertFalse(model_admin.has_add_permission(request))
        self.assertFalse(model_admin.has_delete_permission(request, obj))

    def test_urls_and_publication_validation(self):
        obj = SiteSettings.initialize()
        for url in ('javascript:alert(1)', '//evil.example', 'https://example.com\\@evil.example', 'data:text/html,x'):
            with self.subTest(url=url), self.assertRaises(ValidationError):
                SocialLink.objects.create(settings=obj, label='test', url=url)
        now = timezone.now()
        with self.assertRaises(ValidationError):
            PromotionalBanner.objects.create(settings=obj, title='bad', starts_at=now, ends_at=now)

    def test_public_allowlist_order_and_scheduling(self):
        obj = SiteSettings.initialize()
        obj.site_name_en = 'Example'
        obj.save()
        now = timezone.now()
        for title, start, end, active in [
            ('visible', now - timedelta(days=1), now + timedelta(days=1), True),
            ('future', now + timedelta(days=1), None, True),
            ('expired', None, now - timedelta(days=1), True),
            ('inactive', None, None, False),
        ]:
            PromotionalBanner.objects.create(settings=obj, title=title, starts_at=start, ends_at=end, is_active=active)
        SocialLink.objects.create(settings=obj, label='Second', url='https://example.com/', sort_order=2)
        SocialLink.objects.create(settings=obj, label='First', url='/contactus/', sort_order=1)
        group = FooterGroup.objects.create(settings=obj, title='Links')
        FooterLink.objects.create(group=group, label='Contact', url='/contactus/')
        HeroSection.objects.create(settings=obj, title='Hero')
        HomepageSection.objects.create(settings=obj, section_key='posts', is_active=False)
        HomepageSection.objects.create(settings=obj, section_key='products', sort_order=1)
        data = self.client.get('/api/v1/site-settings/').json()
        self.assertEqual(data['site_name_en'], 'Example')
        self.assertEqual([x['title'] for x in data['banners']], ['visible'])
        self.assertEqual([x['label'] for x in data['social_links']], ['First', 'Second'])
        self.assertEqual(data['footer_groups'][0]['links'][0]['url'], '/contactus/')
        self.assertEqual(data['hero']['title'], 'Hero')
        self.assertTrue(data['sections_configured'])
        self.assertEqual([x['section_key'] for x in data['sections']], ['products'])
        self.assertNotIn('id', data)
        self.assertNotIn('starts_at', data['banners'][0])
        self.assertNotIn('secret', str(data).lower())

    def test_disabled_presentation_content_is_not_returned(self):
        obj = SiteSettings.initialize()
        HeroSection.objects.create(settings=obj, title='Hidden hero')
        PromotionalBanner.objects.create(settings=obj, title='Hidden banner')
        SocialLink.objects.create(settings=obj, label='Hidden link', url='/')
        obj.show_hero = obj.show_banners = obj.show_social_links = False
        obj.save()
        data = self.client.get('/api/v1/site-settings/').json()
        self.assertIsNone(data['hero'])
        self.assertEqual(data['banners'], [])
        self.assertEqual(data['social_links'], [])

    def test_footer_groups_do_not_add_queries_per_group(self):
        obj = SiteSettings.initialize()
        group = FooterGroup.objects.create(settings=obj, title='First')
        FooterLink.objects.create(group=group, label='Link', url='/')
        self.client.get('/api/v1/site-settings/')
        with CaptureQueriesContext(connection) as initial_queries:
            self.client.get('/api/v1/site-settings/')
        for number in range(4):
            group = FooterGroup.objects.create(settings=obj, title=f'Group {number}')
            FooterLink.objects.create(group=group, label='Link', url='/')
        with CaptureQueriesContext(connection) as queries:
            response = self.client.get('/api/v1/site-settings/')
        self.assertEqual(len(response.json()['footer_groups']), 5)
        self.assertEqual(len(queries), len(initial_queries))

    def test_update_visible_and_rollback_preserves_old_value(self):
        obj = SiteSettings.initialize()
        self.assertEqual(self.client.get('/api/v1/site-settings/').json()['site_name_en'], 'TisaVista')
        obj.site_name_en = 'New'
        obj.save()
        self.assertEqual(self.client.get('/api/v1/site-settings/').json()['site_name_en'], 'New')
        try:
            with transaction.atomic():
                obj.site_name_en = 'Rolled back'
                obj.save()
                raise RuntimeError()
        except RuntimeError:
            pass
        self.assertEqual(self.client.get('/api/v1/site-settings/').json()['site_name_en'], 'New')
        SocialLink.objects.create(settings=obj, label='New', url='/')
        self.assertEqual(self.client.get('/api/v1/site-settings/').json()['social_links'][0]['label'], 'New')

    def test_server_metadata_preserves_private_noindex(self):
        obj = SiteSettings.initialize()
        obj.seo_title = 'عنوان آزمون'
        obj.seo_description = 'توضیح آزمون'
        obj.robots_index_enabled = False
        obj.save()
        response = self.client.get('/')
        self.assertContains(response, 'عنوان آزمون')
        self.assertContains(response, 'توضیح آزمون')
        self.assertContains(response, 'noindex, nofollow')

    def test_images_validate_and_reencode(self):
        with TemporaryDirectory() as directory, override_settings(MEDIA_ROOT=directory):
            image = BytesIO()
            Image.new('RGB', (8, 8), 'red').save(image, 'PNG')
            obj = SiteSettings.initialize()
            obj.logo = SimpleUploadedFile('logo.png', image.getvalue(), content_type='image/png')
            obj.save()
            self.assertTrue(obj.logo.name.endswith('.webp'))
            self.assertTrue(self.client.get('/api/v1/site-settings/').json()['logo'].startswith('/media/'))
            for name, content in [
                ('test.svg', b'<svg></svg>'),
                ('bad.png', b'not an image'),
                ('huge.png', b'x' * (10 * 1024 * 1024 + 1)),
            ]:
                obj.logo = SimpleUploadedFile(name, content)
                with self.subTest(name=name), self.assertRaises(ValidationError):
                    obj.save()


@skipUnless(connection.vendor == 'postgresql', 'Concurrent initialization requires PostgreSQL')
class SingletonConcurrencyTests(TransactionTestCase):
    def test_concurrent_initialization(self):
        from django.db import close_old_connections

        from concurrent.futures import ThreadPoolExecutor

        def initialize(_):
            close_old_connections()
            try:
                return SiteSettings.initialize().pk
            finally:
                close_old_connections()

        with ThreadPoolExecutor(max_workers=4) as executor:
            self.assertEqual(list(executor.map(initialize, range(4))), [1, 1, 1, 1])
        self.assertEqual(SiteSettings.objects.count(), 1)
