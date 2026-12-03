from django.contrib.auth import get_user_model
from django.core import mail
from django.test import Client, TestCase

import json

from allauth.account.models import EmailAddress, EmailConfirmationHMAC

BASE = '/api/v1/auth/browser/v1/'


class BrowserAuthTests(TestCase):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.password = 'Strong-password-473!'  # noqa: S105 -- test-only credential
        self.user = get_user_model().objects.create_user(
            username='verified', email='verified@example.com', password=self.password,
        )
        EmailAddress.objects.create(user=self.user, email=self.user.email, verified=True, primary=True)

    def csrf(self):
        self.client.get(BASE + 'config')
        return {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}

    def post_json(self, path, data, **headers):
        return self.client.post(BASE + path, json.dumps(data), content_type='application/json', **headers)

    def test_login_and_logout_require_csrf_and_use_session(self):
        payload = {'email': self.user.email, 'password': self.password}
        self.assertEqual(self.post_json('auth/login', payload).status_code, 403)
        headers = self.csrf()
        response = self.post_json('auth/login', payload, **headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get('/api/v1/me/').status_code, 200)
        self.assertEqual(self.client.delete(BASE + 'auth/session').status_code, 403)
        headers = self.csrf()
        self.assertEqual(self.client.delete(BASE + 'auth/session', **headers).status_code, 401)
        self.assertEqual(self.client.get('/api/v1/me/').status_code, 403)

    def test_unverified_signup_cannot_access_profile_until_email_confirmed(self):
        headers = self.csrf()
        response = self.post_json('auth/signup', {
            'username': 'newuser', 'email': 'newuser@example.com', 'password': self.password,
        }, **headers)
        self.assertEqual(response.status_code, 401)
        address = EmailAddress.objects.get(email='newuser@example.com')
        self.assertFalse(address.verified)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(self.client.get('/api/v1/me/').status_code, 403)
        key = EmailConfirmationHMAC(address).key
        response = self.post_json('auth/email/verify', {'key': key}, **headers)
        self.assertEqual(response.status_code, 401)
        address.refresh_from_db()
        self.assertTrue(address.verified)
        response = self.post_json('auth/login', {'email': address.email, 'password': self.password}, **self.csrf())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get('/api/v1/me/').status_code, 200)

    def test_unverified_user_cannot_log_in(self):
        self.user.emailaddress_set.update(verified=False)
        response = self.post_json('auth/login', {'email': self.user.email, 'password': self.password}, **self.csrf())
        self.assertNotEqual(response.status_code, 200)
        self.assertEqual(self.client.get('/api/v1/me/').status_code, 403)

    def test_invalid_password_does_not_create_session(self):
        response = self.post_json('auth/login', {'email': self.user.email, 'password': 'incorrect'}, **self.csrf())
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.client.get('/api/v1/me/').status_code, 403)

    def test_password_change_checks_current_password_and_keeps_current_session(self):
        self.assertEqual(self.post_json('auth/login', {'email': self.user.email, 'password': self.password}, **self.csrf()).status_code, 200)
        headers = self.csrf()
        url = 'account/password/change'
        self.assertEqual(self.post_json(url, {'current_password': 'wrong', 'new_password': 'Other-password-683!'}, **headers).status_code, 400)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(self.password))
        self.assertEqual(self.post_json(url, {'current_password': self.password, 'new_password': 'Other-password-683!'}, **headers).status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('Other-password-683!'))
        self.assertEqual(self.client.get('/api/v1/me/').status_code, 200)

    def test_guest_cart_survives_real_login(self):
        from apps.products.models import Category, Product

        category = Category.objects.create(title='Courses')
        product = Product.objects.create(title='GIS', slug='gis', category=category, price=500, inventory=1, active=True)
        headers = self.csrf()
        response = self.client.post('/api/v1/cart/', json.dumps({'product_id': product.id, 'quantity': 1}), content_type='application/json', **headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.post_json('auth/login', {'email': self.user.email, 'password': self.password}, **headers).status_code, 200)
        self.assertEqual(self.client.get('/api/v1/cart/').json()['count'], 1)
