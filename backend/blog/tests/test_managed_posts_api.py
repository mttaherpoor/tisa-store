from rest_framework.test import APIClient

from django.contrib.auth import get_user_model
from django.test import TestCase

from ..models import Category, Post


class ManagedPostsApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        users = get_user_model()
        cls.author = users.objects.create_user(username='editor', email='editor@example.test', is_staff=True)
        cls.other = users.objects.create_user(username='other', email='other@example.test', is_staff=True)
        cls.reader = users.objects.create_user(username='reader', email='reader@example.test')
        cls.admin = users.objects.create_superuser(username='admin', email='admin@example.test', password='Password-483!')
        cls.category = Category.objects.create(name='GIS')
        cls.post = Post.objects.create(title='Draft', slug='draft', text='Draft text', category=cls.category, author=cls.author, status='drf')

    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.url = '/api/v1/manage/posts/'

    def login(self, user):
        self.client.force_login(user)
        self.client.get('/api/v1/me/')
        return {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}

    def test_guest_and_nonstaff_cannot_create_posts(self):
        payload = {'title': 'New', 'text': 'Content', 'category': self.category.pk, 'status': 'drf'}
        self.assertEqual(self.client.post(self.url, payload, format='json').status_code, 403)
        headers = self.login(self.reader)
        self.assertEqual(self.client.post(self.url, payload, format='json', **headers).status_code, 403)
        self.assertEqual(Post.objects.count(), 1)

    def test_staff_creation_requires_csrf_and_assigns_current_author(self):
        headers = self.login(self.author)
        payload = {'title': 'New Article', 'text': 'Content', 'category': self.category.pk, 'status': 'drf', 'author': self.other.pk}
        self.assertEqual(self.client.post(self.url, payload, format='json').status_code, 403)
        response = self.client.post(self.url, payload, format='json', **headers)
        self.assertEqual(response.status_code, 201)
        post = Post.objects.get(pk=response.data['id'])
        self.assertEqual(post.author, self.author)
        self.assertEqual(post.slug, 'new-article')
        self.assertEqual(self.client.get('/api/v1/posts/new-article/').status_code, 404)

    def test_only_author_or_superuser_can_view_or_modify_draft(self):
        detail = f'{self.url}{self.post.pk}/'
        self.assertEqual(self.client.get(detail).status_code, 403)
        headers = self.login(self.other)
        self.assertEqual(self.client.get(detail).status_code, 404)
        self.assertEqual(self.client.patch(detail, {'title': 'Hacked'}, format='json', **headers).status_code, 404)
        self.assertEqual(self.client.delete(detail, **headers).status_code, 404)
        self.assertEqual(self.client.get(self.url).data['count'], 0)
        headers = self.login(self.author)
        self.assertEqual(self.client.get(detail).status_code, 200)
        self.assertEqual(self.client.patch(detail, {'title': 'Updated'}, format='json', **headers).status_code, 200)
        headers = self.login(self.admin)
        self.assertEqual(self.client.get(detail).status_code, 200)
        self.assertEqual(self.client.delete(detail, **headers).status_code, 204)

    def test_slug_validation_prevents_new_duplicates(self):
        headers = self.login(self.author)
        payload = {'title': 'Draft', 'text': 'Content', 'category': self.category.pk, 'status': 'drf'}
        response = self.client.post(self.url, payload, format='json', **headers)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Post.objects.count(), 1)
