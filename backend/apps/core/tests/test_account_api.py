from unittest.mock import patch

from rest_framework.test import APIClient

from django.contrib.auth import get_user_model
from django.test import TestCase

from apps.core.models import Ticket
from apps.products.models import Category, Product, Wishlist


class AccountApiTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.owner = User.objects.create_user(mobile='09120000001')
        self.other = User.objects.create_user(mobile='09120000002')
        category = Category.objects.create(title='Courses')
        self.product = Product.objects.create(title='GIS', slug='gis', category=category, price=500, inventory=10)
        self.client = APIClient(enforce_csrf_checks=True)

    def login(self):
        self.client.force_login(self.owner)
        self.client.get('/api/v1/me/')
        return {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}

    def test_private_endpoints_require_login(self):
        for path in ('me', 'tickets', 'wishlist'):
            self.assertEqual(self.client.get(f'/api/v1/{path}/').status_code, 403)

    def test_profile_ownership_and_readonly_mobile_roles(self):
        headers = self.login()
        response = self.client.patch('/api/v1/me/', {'first_name':'Updated', 'is_staff': True, 'mobile': '09120000222', 'id': self.other.pk}, format='json', **headers)
        self.assertEqual(response.status_code, 200)
        self.owner.refresh_from_db()
        self.assertEqual(self.owner.first_name, 'Updated')
        self.assertFalse(self.owner.is_staff)
        self.assertEqual(self.owner.mobile, '09120000001')
        self.assertNotIn('password', response.data)

    def test_authenticated_mutations_require_csrf(self):
        self.login()
        for method, url, data in [('patch', '/api/v1/me/', {'first_name':'No'}), ('post','/api/v1/tickets/',{'subject':'other','message':'Hi'}), ('post','/api/v1/wishlist/',{'product_id': self.product.pk})]:
            response = getattr(self.client, method)(url, data, format='json')
            self.assertEqual(response.status_code, 403)

    def test_tickets_are_owned_and_admin_fields_readonly(self):
        headers = self.login()
        other = Ticket.objects.create(user=self.other, subject='other', message='Private')
        self.assertEqual(self.client.get(f'/api/v1/tickets/{other.pk}/').status_code, 404)
        response = self.client.post('/api/v1/tickets/', {'subject':'other','message':'Help', 'user':self.other.pk,'status':'c','admin_reply':'Injected'}, format='json', **headers)
        self.assertEqual(response.status_code, 201)
        ticket = Ticket.objects.get(pk=response.data['id'])
        self.assertEqual(ticket.user, self.owner)
        self.assertEqual(ticket.status, 'o')
        self.assertFalse(ticket.admin_reply)
        self.assertEqual(self.client.get('/api/v1/tickets/').data['count'], 1)

    def test_wishlist_is_idempotent_and_owner_scoped(self):
        headers = self.login()
        other = Wishlist.objects.create(user=self.other, product=self.product)
        for status in (201, 200):
            self.assertEqual(self.client.post('/api/v1/wishlist/', {'product_id':self.product.pk}, format='json', **headers).status_code, status)
        self.assertEqual(self.client.get('/api/v1/wishlist/').data['count'], 1)
        self.assertEqual(self.client.delete(f'/api/v1/wishlist/{other.pk}/', **headers).status_code, 404)
        self.product.active = False
        self.product.save()
        self.assertEqual(self.client.post('/api/v1/wishlist/', {'product_id':self.product.pk}, format='json', **headers).status_code, 400)

    def test_guest_cart_requires_csrf_and_uses_server_prices(self):
        url = '/api/v1/cart/'
        self.assertEqual(self.client.post(url, {'product_id':self.product.pk}, format='json').status_code, 403)
        self.client.get(url)
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        data = {'product_id':self.product.pk, 'quantity':1, 'price':1}
        response = self.client.post(url, data, format='json', **headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['total_price'], 500)
        self.assertEqual(APIClient().get(url).data['count'], 0)
        self.assertEqual(self.client.get(url).data['count'], 1)
        self.assertEqual(self.client.delete(f'{url}{self.product.pk}/', **headers).data['count'], 0)

    def test_cart_quantity_validation_and_clear(self):
        self.client.get('/api/v1/cart/')
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        for quantity in (0, -1, 2, 31):
            self.assertEqual(self.client.post('/api/v1/cart/', {'product_id':self.product.pk,'quantity':quantity}, format='json', **headers).status_code, 400)
        self.client.post('/api/v1/cart/', {'product_id':self.product.pk}, format='json', **headers)
        self.assertEqual(self.client.delete('/api/v1/cart/clear/', **headers).data['count'], 0)

    def test_guest_cart_survives_login_and_can_be_saved_to_wishlist(self):
        self.client.get('/api/v1/cart/')
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        self.client.post('/api/v1/cart/', {'product_id': self.product.pk}, format='json', **headers)
        self.owner.telegram_chat_id = 123
        self.owner.save(update_fields=['telegram_chat_id'])
        with patch('apps.core.telegram.send_message') as send:
            payload = {'mobile': self.owner.mobile}
            self.assertEqual(self.client.post('/api/v1/auth/telegram/code/', payload, format='json', **headers).status_code, 204)
            payload['code'] = send.call_args.args[2]['inline_keyboard'][0][0]['copy_text']['text']
            self.assertEqual(self.client.post('/api/v1/auth/telegram/verify/', payload, format='json', **headers).status_code, 204)
        self.assertNotEqual(headers['HTTP_X_CSRFTOKEN'], self.client.cookies['csrftoken'].value)
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        self.assertEqual(self.client.get('/api/v1/cart/').data['count'], 1)
        saved = self.client.post('/api/v1/wishlist/', {'product_id': self.product.pk}, format='json', **headers)
        self.assertEqual(saved.status_code, 201)
        self.assertEqual(self.client.delete(f"/api/v1/wishlist/{saved.data['id']}/", **headers).status_code, 204)
        self.assertEqual(self.client.get('/api/v1/wishlist/').data['count'], 0)
