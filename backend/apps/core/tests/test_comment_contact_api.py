from rest_framework.test import APIClient
from rest_framework.throttling import ScopedRateThrottle

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import TestCase

from unittest.mock import patch

from apps.blog.models import Category as BlogCategory, Comment as PostComment, Post
from apps.orders.models import Order, OrderItem
from apps.products.models import Category as ProductCategory, Comment as ProductComment, Product


class CommentApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        user = get_user_model().objects.create_user(mobile='09120000001')
        cls.user = user
        product_category = ProductCategory.objects.create(title='Courses')
        cls.product = Product.objects.create(title='Public', slug='public', category=product_category, price=100, inventory=1, active=True)
        cls.inactive_product = Product.objects.create(title='Hidden', slug='hidden', category=product_category, price=100, inventory=1, active=False)
        blog_category = BlogCategory.objects.create(name='News')
        cls.post = Post.objects.create(title='Published', slug='published', category=blog_category, author=user, status='pub')
        cls.draft = Post.objects.create(title='Draft', slug='draft', category=blog_category, author=user, status='drf')

    def setUp(self):
        cache.clear()
        self.client = APIClient(enforce_csrf_checks=True)

    def login(self):
        self.client.force_login(self.user)
        self.client.get('/api/v1/me/')
        return {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}

    def test_only_approved_comments_for_public_parents_are_visible(self):
        for model, parent_field, parent, path in [
            (ProductComment, 'product', self.product, '/api/v1/courses/public/comments/'),
            (PostComment, 'post', self.post, '/api/v1/posts/published/comments/'),
        ]:
            with self.subTest(path=path):
                model.objects.create(**{parent_field: parent}, author=self.user, body='Visible', stars='5', active=True)
                model.objects.create(**{parent_field: parent}, author=self.user, body='Pending', stars='4', active=False)
                data = self.client.get(path).json()
                self.assertEqual(data['count'], 1)
                self.assertEqual(data['results'][0]['body'], 'Visible')
        self.assertEqual(self.client.get('/api/v1/courses/hidden/comments/').status_code, 404)
        self.assertEqual(self.client.get('/api/v1/posts/draft/comments/').status_code, 404)

    def purchase(self, product, paid=True, price=100):
        order = Order.objects.create(user=self.user, is_paid=paid)
        OrderItem.objects.create(order=order, product=product, price=price)

    def test_only_buyers_can_review_the_specific_course_but_blog_is_open(self):
        headers = self.login()
        payload = {'body': 'Review', 'stars': '4'}
        self.purchase(self.inactive_product)
        self.purchase(self.product, paid=False)
        self.assertContains(self.client.get('/courses/public/'), 'data-can-review="false"')
        path = '/api/v1/courses/public/comments/'
        self.assertEqual(self.client.post(path, payload, format='json', **headers).status_code, 403)
        self.assertFalse(ProductComment.objects.exists())
        self.assertEqual(self.client.post('/api/v1/posts/published/comments/', payload, format='json', **headers).status_code, 201)
        self.purchase(self.product, price=0)
        self.assertContains(self.client.get('/courses/public/'), 'data-can-review="true"')
        self.assertEqual(self.client.post(path, payload, format='json', **headers).status_code, 201)

    def test_submissions_require_session_csrf_and_moderation(self):
        self.purchase(self.product)
        paths = ('/api/v1/courses/public/comments/', '/api/v1/posts/published/comments/')
        for path in paths:
            self.assertEqual(self.client.post(path, {'body': 'Guest', 'stars': '5'}, format='json').status_code, 403)
        headers = self.login()
        for path, model in zip(paths, (ProductComment, PostComment), strict=True):
            with self.subTest(path=path):
                payload = {'body': 'New comment', 'stars': '4', 'author': 999, 'active': True}
                self.assertEqual(self.client.post(path, payload, format='json').status_code, 403)
                response = self.client.post(path, payload, format='json', **headers)
                self.assertEqual(response.status_code, 201)
                obj = model.objects.get(pk=response.data['id'])
                self.assertEqual(obj.author, self.user)
                self.assertFalse(obj.active)
                self.assertEqual(self.client.get(path).json()['count'], 0)
                self.assertEqual(self.client.post(path, {'body': '', 'stars': '9'}, format='json', **headers).status_code, 400)
        self.assertEqual(self.client.post('/api/v1/courses/hidden/comments/', {'body': 'No', 'stars': '5'}, format='json', **headers).status_code, 404)
        self.assertEqual(self.client.post('/api/v1/posts/draft/comments/', {'body': 'No', 'stars': '5'}, format='json', **headers).status_code, 404)

    def test_comment_submission_is_rate_limited(self):
        self.purchase(self.product)
        headers = self.login()
        with patch.dict(ScopedRateThrottle.THROTTLE_RATES, {'comment': '1/hour'}):
            path = '/api/v1/courses/public/comments/'
            payload = {'body': 'First', 'stars': '5'}
            self.assertEqual(self.client.post(path, payload, format='json', **headers).status_code, 201)
            self.assertEqual(self.client.post(path, payload, format='json', **headers).status_code, 429)


class ContactApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient(enforce_csrf_checks=True)
        self.url = '/api/v1/contact-messages/'
        self.payload = {'name': 'Visitor', 'email': 'visitor@example.test', 'message': 'Hello'}

    def csrf(self):
        self.client.get('/accounts/login/')
        return {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}

    def test_contact_validates_and_sends_with_reply_to(self):
        self.assertEqual(self.client.post(self.url, self.payload, format='json').status_code, 403)
        headers = self.csrf()
        self.assertEqual(self.client.post(self.url, {**self.payload, 'email': 'invalid'}, format='json', **headers).status_code, 400)
        self.assertEqual(self.client.post(self.url, {**self.payload, 'name': 'bad\nname'}, format='json', **headers).status_code, 400)
        self.assertEqual(len(mail.outbox), 0)
        self.assertEqual(self.client.post(self.url, self.payload, format='json', **headers).status_code, 201)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].reply_to, ['visitor@example.test'])
        self.assertNotEqual(mail.outbox[0].from_email, 'visitor@example.test')

    def test_contact_is_rate_limited(self):
        headers = self.csrf()
        with patch.dict(ScopedRateThrottle.THROTTLE_RATES, {'contact': '1/hour'}):
            self.assertEqual(self.client.post(self.url, self.payload, format='json', **headers).status_code, 201)
            self.assertEqual(self.client.post(self.url, self.payload, format='json', **headers).status_code, 429)
        self.assertEqual(len(mail.outbox), 1)
