from rest_framework.test import APIClient

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings

from unittest.mock import Mock, patch
from uuid import uuid4

import requests

from apps.products.models import Category, Product, Video, VideoFile

from ..models import Order


@override_settings(DEBUG=True, ZARINPAL_MERCHANT_ID='mock-merchant')
class OrderApiTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(mobile='09120000001')
        self.other = User.objects.create_user(mobile='09120000002')
        category = Category.objects.create(title='GIS')
        self.product = Product.objects.create(title='Course', slug='course', category=category, price=500, inventory=10)
        video = Video.objects.create(product=self.product, title='Lesson')
        self.file = VideoFile.objects.create(video=video, file='protected/course/lesson.mp4', filename='lesson.mp4')
        self.client = APIClient(enforce_csrf_checks=True)
        self.client.force_login(self.user)
        self.client.get('/api/v1/me/')
        self.headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        session = self.client.session
        session['cart'] = {str(self.product.pk): {'quantity': 1}}
        session.save()
        self.data = {'checkout_key': str(uuid4()), 'first_name':'Test', 'last_name':'Buyer', 'phone_number':'09120000000'}

    def test_partial_discount_applies_to_cart_and_order(self):
        self.product.discount_percent = 25
        self.product.save()
        cart = self.client.get('/api/v1/cart/').data
        self.assertEqual(cart['items'][0]['product']['original_price'], 500)
        self.assertEqual(cart['items'][0]['product']['price'], 375)
        self.assertEqual(cart['total_price'], 375)
        order = self.order()
        self.assertFalse(order.is_paid)
        self.assertEqual(order.get_total_price(), 375)

    def test_free_registration_preserves_paid_cart_and_grants_files_once(self):
        self.product.discount_percent = 100
        self.product.save()
        paid = Product.objects.create(title='Paid', slug='paid', category=self.product.category, price=100, inventory=1)
        self.client.post('/api/v1/cart/', {'product_id': paid.pk}, **self.headers)
        url = '/api/v1/orders/enroll/'
        for _ in range(2):
            response = self.client.post(url, {'product_ids': [self.product.pk]}, format='json', **self.headers)
            self.assertEqual(response.status_code, 204)
        order = Order.objects.get(user=self.user, is_paid=True)
        self.assertEqual(order.get_total_price(), 0)
        self.assertEqual(len(self.client.get(f'/api/v1/orders/{order.pk}/files/').data), 1)
        self.assertEqual(self.client.get('/api/v1/cart/').data['total_price'], 100)
        self.assertEqual(list(self.client.session['cart']), [str(paid.pk)])
        self.assertEqual(self.client.post(f'/api/v1/orders/{order.pk}/pay/', **self.headers).status_code, 409)

    def test_enrollment_rechecks_server_price(self):
        response = self.client.post('/api/v1/orders/enroll/', {'product_ids': [self.product.pk], 'price': 0},
                                    format='json', **self.headers)
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Order.objects.exists())

    def test_zero_base_price_completes_checkout_without_payment(self):
        self.product.price = 0
        self.product.save()
        self.assertTrue(self.order().is_paid)
        self.assertFalse(self.client.session.get('cart'))

    def checkout(self):
        return self.client.post('/api/v1/orders/checkout/', self.data, format='json', **self.headers)

    def order(self):
        response = self.checkout()
        self.assertEqual(response.status_code, 201)
        return Order.objects.get(pk=response.data['id'])

    @patch('apps.core.services.boto3.client')
    @patch('apps.payment.services.requests.post')
    def test_checkout_payment_callback_and_download_end_to_end(self, post, s3):
        order = self.order()
        self.assertEqual(self.checkout().status_code, 200)
        self.assertEqual(Order.objects.count(), 1)
        post.return_value = Mock(raise_for_status=Mock(), json=Mock(return_value={'data':{'code':100,'authority':'mock-authority'}}))
        url = f'/api/v1/orders/{order.pk}/pay/'
        self.assertEqual(self.client.post(url, **self.headers).status_code, 200)
        self.assertEqual(self.client.post(url, **self.headers).status_code, 200)
        self.assertEqual(post.call_count, 1)
        self.assertEqual(post.call_args.kwargs['json']['amount'], 5000)
        self.assertTrue(self.client.session['cart'])
        post.return_value.json.return_value = {'data':{'code':100,'ref_id':123}}
        self.client.get('/payment/callback/', {'Authority':'mock-authority','Status':'OK'})
        self.client.get('/payment/callback/', {'Authority':'mock-authority','Status':'OK'})
        self.assertEqual(post.call_count, 2)
        order.refresh_from_db()
        self.assertTrue(order.is_paid)
        self.assertFalse(self.client.session.get('cart'))
        files = self.client.get(f'/api/v1/orders/{order.pk}/files/')
        self.assertEqual(files.status_code, 200)
        self.assertNotIn('protected/', str(files.data))
        self.assertNotIn('download_url', str(files.data))
        s3.return_value.generate_presigned_url.return_value = 'https://storage.example/signed-test'
        response = self.client.post(f'/api/v1/files/{self.file.pk}/download/', **self.headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['expires_in'], 600)
        self.assertIn('no-store', response['Cache-Control'])
        self.assertEqual(s3.return_value.generate_presigned_url.call_args.kwargs['ExpiresIn'], 600)

    @patch('apps.payment.services.requests.post')
    def test_cart_survives_gateway_redirect_and_cancellation_until_retry_succeeds(self, post):
        order = self.order()
        original_cart = {str(self.product.pk): {'quantity': 1}}
        post.return_value = Mock(raise_for_status=Mock(), json=Mock(return_value={'data': {'code': 100, 'authority': 'first-attempt'}}))
        pay_url = f'/api/v1/orders/{order.pk}/pay/'
        self.assertEqual(self.client.post(pay_url, **self.headers).status_code, 200)
        self.assertEqual(self.client.session['cart'], original_cart)
        self.client.get('/payment/callback/', {'Authority': 'first-attempt', 'Status': 'NOK'})
        self.assertEqual(self.client.session['cart'], original_cart)
        order.refresh_from_db()
        self.assertFalse(order.is_paid)

        post.return_value.json.return_value = {'data': {'code': 100, 'authority': 'second-attempt'}}
        self.assertEqual(self.client.post(pay_url, **self.headers).status_code, 200)
        self.assertEqual(self.client.session['cart'], original_cart)
        post.return_value.json.return_value = {'data': {'code': 100, 'ref_id': 123}}
        self.client.get('/payment/callback/', {'Authority': 'second-attempt', 'Status': 'OK'})
        order.refresh_from_db()
        self.assertTrue(order.is_paid)
        self.assertFalse(self.client.session.get('cart'))

    def test_ownership_and_unpaid_entitlements(self):
        order = self.order()
        self.assertEqual(self.client.get(f'/api/v1/orders/{order.pk}/files/').status_code, 403)
        self.assertEqual(self.client.post(f'/api/v1/files/{self.file.pk}/download/', **self.headers).status_code, 404)
        order.user = self.other
        order.is_paid = True
        order.save()
        for path in (f'/api/v1/orders/{order.pk}/', f'/api/v1/orders/{order.pk}/files/'):
            self.assertEqual(self.client.get(path).status_code, 404)
        self.assertEqual(self.client.get('/api/v1/orders/').data['count'], 0)
        self.assertEqual(self.client.post(f'/api/v1/orders/{order.pk}/pay/', **self.headers).status_code, 404)
        self.assertEqual(self.client.post(f'/api/v1/files/{self.file.pk}/download/', **self.headers).status_code, 404)

    def test_mutations_require_csrf_and_orders_are_readonly(self):
        order = self.order()
        for url in ('/api/v1/orders/checkout/', f'/api/v1/orders/{order.pk}/pay/', f'/api/v1/files/{self.file.pk}/download/'):
            self.assertEqual(self.client.post(url, self.data, format='json').status_code, 403)
        self.assertEqual(self.client.patch(f'/api/v1/orders/{order.pk}/', {'is_paid':True}, format='json', **self.headers).status_code, 405)

    def test_checkout_snapshots_price_and_ignores_client_payment_state(self):
        self.data.update({'price':1,'is_paid':True,'user':self.other.pk})
        order = self.order()
        self.assertFalse(order.is_paid)
        self.assertEqual(order.user, self.user)
        self.product.price = 999
        self.product.save()
        self.assertEqual(order.get_total_price(), 500)
        payload = self.client.get(f'/api/v1/orders/{order.pk}/').data
        for field in ('zarinpal_authority','zarinpal_data','zarinpal_ref_id','checkout_key','user'):
            self.assertNotIn(field, payload)

    def test_idempotency_rejects_changed_payload(self):
        self.order()
        self.data['first_name'] = 'Different'
        self.assertEqual(self.checkout().status_code, 409)
        self.assertEqual(Order.objects.count(), 1)

    def test_checkout_rejects_inactive_or_missing_products(self):
        self.product.active = False
        self.product.save()
        self.assertEqual(self.checkout().status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_checkout_rejects_course_made_unavailable_after_added_to_cart(self):
        self.product.inventory = 0
        self.product.save()
        self.assertEqual(self.checkout().status_code, 400)
        self.assertFalse(Order.objects.exists())
        self.assertIn(str(self.product.pk), self.client.session['cart'])

    @patch('apps.orders.services.OrderItem.objects.bulk_create', side_effect=RuntimeError('rollback'))
    def test_checkout_is_atomic(self, create):
        with self.assertRaises(RuntimeError):
            self.checkout()
        self.assertEqual(Order.objects.count(), 0)
        self.assertTrue(self.client.session['cart'])

    @patch('apps.payment.services.requests.post', side_effect=requests.Timeout)
    def test_gateway_timeout_does_not_mark_paid_or_clear_cart(self, post):
        order = self.order()
        self.assertEqual(self.client.post(f'/api/v1/orders/{order.pk}/pay/', **self.headers).status_code, 502)
        order.refresh_from_db()
        self.assertFalse(order.is_paid)
        self.assertFalse(order.zarinpal_authority)
        self.assertTrue(self.client.session['cart'])
        self.assertEqual(post.call_count, 1)

    @patch('apps.payment.services.requests.post')
    def test_callback_preserves_new_cart_items_and_accepts_verified_101(self, post):
        order = self.order()
        order.zarinpal_authority = 'verified-already'
        order.save()
        from apps.payment.models import PaymentAttempt
        PaymentAttempt.objects.create(order=order, authority='verified-already', status='ready', amount=5000, sandbox=True)
        session = self.client.session
        session['cart'] = {str(self.product.pk): {'quantity':3}}
        session.save()
        post.return_value = Mock(raise_for_status=Mock(), json=Mock(return_value={'data':{'code':101,'ref_id':456}}))
        self.client.get('/payment/callback/', {'Authority':'verified-already','Status':'OK'})
        order.refresh_from_db()
        self.assertTrue(order.is_paid)
        self.assertEqual(self.client.session['cart'][str(self.product.pk)]['quantity'], 2)
        self.client.get('/payment/callback/', {'Authority':'verified-already','Status':'OK'})
        self.assertEqual(self.client.session['cart'][str(self.product.pk)]['quantity'], 2)

    def test_legacy_download_route_is_unavailable(self):
        self.assertEqual(self.client.get(f'/accounts/api/video/{self.file.pk}/stream/').status_code, 404)

    @patch('apps.payment.services.requests.post')
    def test_cancelled_callback_and_missing_reference_do_not_grant_access(self, post):
        order = self.order()
        order.zarinpal_authority = 'cancelled'
        order.save()
        from apps.payment.models import PaymentAttempt
        PaymentAttempt.objects.create(order=order, authority='cancelled', status='ready', amount=5000, sandbox=True)
        self.client.get('/payment/callback/', {'Authority':'cancelled','Status':'NOK'})
        post.assert_not_called()
        post.return_value = Mock(raise_for_status=Mock(), json=Mock(return_value={'data':{'code':100}}))
        attempt = PaymentAttempt.objects.get(authority='cancelled')
        self.assertEqual(attempt.status, 'cancelled')
        attempt.status = 'ready'
        attempt.save()
        self.client.get('/payment/callback/', {'Authority':'cancelled','Status':'OK'})
        order.refresh_from_db()
        self.assertFalse(order.is_paid)
        self.assertTrue(self.client.session['cart'])

    def test_anonymous_cannot_list_orders_or_request_files(self):
        client = APIClient()
        self.assertEqual(client.get('/api/v1/orders/').status_code, 403)
        self.assertEqual(client.post(f'/api/v1/files/{self.file.pk}/download/').status_code, 403)

    @patch('apps.core.services.boto3.client')
    def test_signing_failure_returns_retryable_error_without_caching(self, s3):
        from botocore.exceptions import BotoCoreError
        order = self.order()
        order.is_paid = True
        order.save()
        s3.side_effect = BotoCoreError()
        response = self.client.post(f'/api/v1/files/{self.file.pk}/download/', **self.headers)
        self.assertEqual(response.status_code, 503)
        self.assertIn('no-store', response['Cache-Control'])

    def test_checkout_key_cannot_be_replayed_by_another_user(self):
        self.order()
        self.client.force_login(self.other)
        self.client.get('/api/v1/me/')
        self.headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        self.assertEqual(self.checkout().status_code, 409)
        self.assertEqual(Order.objects.count(), 1)

    def test_non_numeric_order_and_file_identifiers_return_404(self):
        self.assertEqual(self.client.get('/api/v1/orders/invalid/').status_code, 404)
        self.assertEqual(self.client.post('/api/v1/files/invalid/download/', **self.headers).status_code, 404)


class FinancialHistoryTests(TestCase):
    def test_order_protects_owner_and_product_and_preserves_product_snapshot(self):
        from django.db.models.deletion import ProtectedError

        from apps.orders.models import OrderItem
        from apps.orders.serializers import OrderItemSerializer

        user = get_user_model().objects.create_user(mobile='09120000003')
        category = Category.objects.create(title='History')
        product = Product.objects.create(title='Original', slug='original', category=category, price=100, inventory=0)
        order = Order.objects.create(user=user, first_name='A', last_name='B', phone_number='1')
        item = OrderItem.objects.create(order=order, product=product, price=100)
        product.title = 'Changed'
        product.slug = 'changed'
        product.save()
        self.assertEqual(OrderItemSerializer(item).data['title'], 'Original')
        self.assertEqual(OrderItemSerializer(item).data['slug'], 'original')
        with self.assertRaises(ProtectedError):
            product.delete()
        with self.assertRaises(ProtectedError):
            user.delete()
        self.assertEqual(order.get_total_price(), 100)

    def test_zero_price_out_of_stock_rejected_by_checkout_service(self):
        from rest_framework.exceptions import ValidationError

        from django.test import RequestFactory

        from apps.orders.services import create_checkout

        user = get_user_model().objects.create_user(mobile='09120000004')
        category = Category.objects.create(title='Zero')
        product = Product.objects.create(title='Zero', slug='zero', category=category, price=0, inventory=0)
        request = RequestFactory().post('/')
        request.user = user
        request.session = {'cart': {str(product.pk): {'quantity': 1}}}
        with self.assertRaises(ValidationError):
            create_checkout(request, {'checkout_key': uuid4(), 'first_name': 'A', 'last_name': 'B', 'phone_number': '1'})
        self.assertFalse(Order.objects.exists())
