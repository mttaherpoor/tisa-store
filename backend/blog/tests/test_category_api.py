from rest_framework.test import APIClient

from django.contrib.auth import get_user_model
from django.test import TestCase

from ..models import Category


class BlogCategoryApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        user_model = get_user_model()
        cls.staff = user_model.objects.create_user(username='editor', email='editor@example.test', is_staff=True)
        cls.user = user_model.objects.create_user(username='reader', email='reader@example.test')
        Category.objects.create(name='Existing')

    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.url = '/api/v1/blog-categories/'

    def test_public_read_and_restricted_write(self):
        self.assertEqual(self.client.get(self.url).data['count'], 1)
        self.assertEqual(self.client.post(self.url, {'name': 'Guest'}, format='json').status_code, 403)
        self.client.force_login(self.user)
        self.client.get('/api/v1/me/')
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        self.assertEqual(self.client.post(self.url, {'name': 'Reader'}, format='json', **headers).status_code, 403)
        self.assertEqual(Category.objects.count(), 1)

    def test_staff_creation_requires_csrf_and_valid_data(self):
        self.client.force_login(self.staff)
        self.client.get('/api/v1/me/')
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        self.assertEqual(self.client.post(self.url, {'name': 'No CSRF'}, format='json').status_code, 403)
        self.assertEqual(self.client.post(self.url, {'name': ''}, format='json', **headers).status_code, 400)
        response = self.client.post(self.url, {'name': 'GIS', 'description': 'Resources'}, format='json', **headers)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Category.objects.get(pk=response.data['id']).name, 'GIS')
