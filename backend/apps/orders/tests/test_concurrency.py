from django.contrib.auth import get_user_model
from django.db import close_old_connections, connection
from django.test import RequestFactory, TransactionTestCase, override_settings

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import Mock, patch
from uuid import uuid4

from apps.payment.services import start_payment
from apps.products.models import Category, Product

from ..models import Order, OrderItem
from ..services import OrderConflict, create_checkout


@override_settings(DEBUG=True, ZARINPAL_MERCHANT_ID='mock')
class ConcurrentOrderTests(TransactionTestCase):
    def setUp(self):
        if not connection.features.has_select_for_update:
            self.skipTest('Requires database row locking')
        self.user = get_user_model().objects.create_user(username='concurrent', email='concurrent@example.com')
        category = Category.objects.create(title='GIS')
        self.product = Product.objects.create(title='GIS', slug='gis', category=category, price=100, inventory=1)

    def concurrent(self, operation):
        barrier = Barrier(2)
        def call():
            close_old_connections()
            request = RequestFactory().post('/')
            request.user = self.user
            request.session = {'cart': {str(self.product.pk): {'quantity': 1}}}
            try:
                barrier.wait(timeout=10)
                return operation(request)
            finally:
                connection.close()
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(call) for _ in range(2)]
            return [future.result(timeout=30) for future in futures]

    def test_parallel_checkout_uses_one_order(self):
        data = {'checkout_key':uuid4(), 'first_name':'Test', 'last_name':'Buyer', 'phone_number':'09120000000'}
        results = self.concurrent(lambda request: create_checkout(request, dict(data)))
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(OrderItem.objects.count(), 1)
        self.assertEqual({order.pk for order, created in results}, {Order.objects.get().pk})
        self.assertEqual(sum(created for order, created in results), 1)

    @patch('apps.payment.services.requests.post')
    def test_parallel_payment_starts_call_gateway_once(self, post):
        order = Order.objects.create(user=self.user, first_name='Test', last_name='Buyer', phone_number='09120000000')
        OrderItem.objects.create(order=order, product=self.product, price=100, quantity=1)
        post.return_value = Mock(raise_for_status=Mock(), json=Mock(return_value={'data':{'code':100,'authority':'parallel-authority'}}))
        def start(request):
            try:
                return start_payment(request, order.pk)
            except OrderConflict:
                return None
        results = self.concurrent(start)
        self.assertEqual(post.call_count, 1)
        self.assertTrue(any(result and result.endswith('/parallel-authority') for result in results))
        self.assertTrue(all(result is None or result.endswith('/parallel-authority') for result in results))

    def test_parallel_product_slug_insert_enforces_uniqueness(self):
        from django.db import IntegrityError

        def insert(request):
            try:
                Product.objects.create(title='Duplicate', slug='same-slug', category=self.product.category, price=100, inventory=0)
                return 'created'
            except IntegrityError:
                return 'duplicate'
        self.assertCountEqual(self.concurrent(insert), ['created', 'duplicate'])
        self.assertEqual(Product.objects.filter(slug='same-slug').count(), 1)

    @patch('apps.payment.views.requests.post')
    def test_simultaneous_callbacks_verify_once_without_holding_order_lock(self, post):
        from django.test import Client

        from threading import Event

        from apps.payment.models import PaymentAttempt

        order = Order.objects.create(user=self.user, first_name='Test', last_name='Buyer', phone_number='1')
        OrderItem.objects.create(order=order, product=self.product, price=100, quantity=1)
        PaymentAttempt.objects.create(order=order, status='ready', authority='callback-race', amount=1000, sandbox=True)
        entered, release = Event(), Event()

        def verify(*args, **kwargs):
            entered.set()
            if not release.wait(10):
                raise TimeoutError('test did not release gateway')
            return Mock(raise_for_status=Mock(), json=Mock(return_value={'data': {'code': 100, 'ref_id': 123}}))

        def callback():
            close_old_connections()
            try:
                return Client().get('/api/v1/site/payment/callback/', {'Authority': 'callback-race', 'Status': 'OK'}).status_code
            finally:
                connection.close()

        post.side_effect = verify
        with ThreadPoolExecutor(max_workers=2) as pool:
            first = pool.submit(callback)
            self.assertTrue(entered.wait(10))
            try:
                second = pool.submit(callback)
                self.assertEqual(second.result(timeout=5), 302)
            finally:
                release.set()
            self.assertEqual(first.result(timeout=10), 302)
        order.refresh_from_db()
        self.assertTrue(order.is_paid)
        post.assert_called_once()

    def test_simultaneous_legacy_first_posts_share_checkout(self):
        from django.test import Client
        from django.urls import reverse

        client = Client()
        client.force_login(self.user)
        session = client.session
        session['cart'] = {str(self.product.pk): {'quantity': 1}}
        session.save()
        cookies = client.cookies.copy()
        barrier = Barrier(2)

        def checkout():
            close_old_connections()
            try:
                browser = Client()
                browser.cookies = cookies.copy()
                barrier.wait(timeout=10)
                return browser.post(reverse('order_create'), {
                    'first_name': 'Test', 'last_name': 'Buyer', 'phone_number': '09120000000',
                }).status_code
            finally:
                connection.close()

        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(checkout) for _ in range(2)]
            self.assertEqual([future.result(timeout=30) for future in futures], [302, 302])
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(OrderItem.objects.count(), 1)

    def test_parallel_orders_do_not_consume_digital_availability(self):
        def checkout(request):
            data = {'checkout_key': uuid4(), 'first_name': 'Test', 'last_name': 'Buyer', 'phone_number': '09120000000'}
            return create_checkout(request, data)
        results = self.concurrent(checkout)
        self.assertEqual(sum(created for order, created in results), 2)
        self.product.refresh_from_db()
        self.assertEqual(self.product.inventory, 1)
        self.assertEqual(Order.objects.count(), 2)
