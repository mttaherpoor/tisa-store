from django.contrib.auth import get_user_model
from django.db import OperationalError
from django.test import TestCase, override_settings

from unittest.mock import patch

from apps.blog.models import Category as BlogCategory, Post
from apps.learning.models import LearningPath
from apps.products.models import Category, Product


@override_settings(SITE_URL='https://example.test')
class ReleaseTests(TestCase):
    @override_settings(FRONTEND_ASSETS_FROM_PROXY=True)
    def test_public_home_loads_frontend_entries(self):
        response = self.client.get('/?utm_source=test')
        self.assertContains(response, 'data-page="home"')
        self.assertContains(response, 'rel="canonical" href="https://example.test/"')
        self.assertContains(response, '/static/home/entry.js')
        self.assertContains(response, '/static/home/entry.css')

    def test_retired_site_prefix_is_unavailable(self):
        for path in ('', 'accounts/login/', 'products/', 'payment/callback/'):
            with self.subTest(path=path):
                self.assertEqual(self.client.get('/api/v1/site/' + path).status_code, 404)

    def test_sitemap_contains_only_public_content(self):
        category = Category.objects.create(title='GIS')
        for active in (True, False):
            Product.objects.create(title=f'Course {active}', slug=f'course-{active}', category=category, price=100, inventory=1, active=active)
            LearningPath.objects.create(title=f'Path {active}', slug=f'path-{active}', is_active=active)
        user = get_user_model().objects.create_user(username='author', email='author@example.com')
        category = BlogCategory.objects.create(name='News')
        for status in ('pub', 'drf'):
            Post.objects.create(title=status, slug=status, category=category, author=user, status=status)
        response = self.client.get('/sitemap.xml')
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'https://example.test/products/course-True/')
        self.assertNotContains(response, '/api/v1/site/products/')
        self.assertContains(response, '/blog/pub/')
        for secret in ('course-False', 'path-False', '/blog/drf/', '/accounts/', '/cart/'):
            self.assertNotContains(response, secret)

    def test_robots_and_canonical_ignore_tracking_parameters(self):
        response = self.client.get('/?utm_source=test')
        self.assertContains(response, 'href="https://example.test/"')
        self.assertContains(response, 'images/og-cover.webp')
        robots = self.client.get('/robots.txt')
        self.assertContains(robots, 'Disallow: /accounts/')
        self.assertContains(robots, 'Sitemap: https://example.test/sitemap.xml')

    def test_private_account_is_noindex(self):
        user = get_user_model().objects.create_user(username='reader', email='reader@example.com')
        self.client.force_login(user)
        self.assertContains(self.client.get('/accounts/profile/'), 'content="noindex, nofollow"')

    def test_readiness_responds_to_database_failure_without_details(self):
        self.assertEqual(self.client.get('/api/v1/ready/').status_code, 200)
        with patch('django.db.connection.cursor', side_effect=OperationalError('secret connection details')):
            response = self.client.get('/api/v1/ready/')
        self.assertEqual(response.status_code, 503)
        self.assertNotIn('secret', response.content.decode())
