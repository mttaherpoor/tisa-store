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
from ..services import create_checkout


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
        results = self.concurrent(lambda request: start_payment(request, order.pk))
        self.assertEqual(post.call_count, 1)
        self.assertEqual(results[0], results[1])
