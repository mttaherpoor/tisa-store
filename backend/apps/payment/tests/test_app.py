from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.urls import reverse

from unittest.mock import Mock, patch

import requests

from apps.orders.models import Order, OrderItem
from apps.products.models import Category, Product


@override_settings(ZARINPAL_MERCHANT_ID="test-merchant", DEBUG=True)
class PaymentSecurityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        user_model = get_user_model()
        cls.user = user_model.objects.create_user(
            username="payment-user",
            email="payment@example.com",
            password="test-password-123",
        )
        cls.other_user = user_model.objects.create_user(
            username="other-payment-user",
            email="other-payment@example.com",
            password="test-password-123",
        )
        category = Category.objects.create(title="Payment")
        cls.product = Product.objects.create(
            title="Payment product",
            category=category,
            slug="payment-product",
            description="Payment",
            price=500,
            inventory=1,
            active=True,
        )

    def create_order(self, user=None, authority=""):
        order = Order.objects.create(
            user=user or self.user,
            first_name="Test",
            last_name="Buyer",
            phone_number="09120000000",
            zarinpal_authority=authority,
        )
        OrderItem.objects.create(
            order=order,
            product=self.product,
            quantity=1,
            price=self.product.price,
        )
        if authority:
            from apps.payment.models import PaymentAttempt
            PaymentAttempt.objects.create(order=order, authority=authority, status='ready', amount=5000, sandbox=True)
        return order

    def set_order_session(self, order, include_cart=True):
        session = self.client.session
        session["order_id"] = order.id
        if include_cart:
            session["cart"] = {str(self.product.id): {"quantity": 1}}
        session.save()

    def test_payment_process_requires_authentication(self):
        response = self.client.get(reverse("payment:payment_process"))
        self.assertEqual(response.status_code, 302)
        self.assertIn(reverse("account_login"), response.url)

    def test_payment_process_rejects_another_users_order(self):
        order = self.create_order(user=self.other_user)
        self.client.force_login(self.user)
        self.set_order_session(order)

        response = self.client.get(reverse("payment:payment_process"))

        self.assertEqual(response.status_code, 404)

    @patch("apps.payment.views.requests.post")
    def test_payment_process_saves_authority_after_valid_response(self, post):
        order = self.create_order()
        self.client.force_login(self.user)
        self.set_order_session(order)
        post.return_value = Mock(
            json=Mock(return_value={"data": {"code": 100, "authority": "authority-1"}, "errors": []}),
            raise_for_status=Mock(),
        )

        response = self.client.get(reverse("payment:payment_process"))

        self.assertEqual(response.status_code, 302)
        self.assertIn("StartPay/authority-1", response.url)
        order.refresh_from_db()
        self.assertEqual(order.zarinpal_authority, "authority-1")
        self.assertEqual(post.call_args.kwargs["timeout"], 10)
        self.assertEqual(post.call_args.kwargs["json"]["callback_url"], "http://testserver/payment/callback/")

    @patch("apps.payment.views.requests.post", side_effect=requests.Timeout)
    def test_payment_process_handles_gateway_timeout(self, post):
        order = self.create_order()
        self.client.force_login(self.user)
        self.set_order_session(order)

        response = self.client.get(reverse("payment:payment_process"))

        self.assertRedirects(response, reverse("order_create"))
        order.refresh_from_db()
        self.assertEqual(order.zarinpal_authority, "")

    @patch("apps.payment.views.requests.post")
    def test_successful_callback_marks_order_paid_and_clears_cart(self, post):
        order = self.create_order(authority="authority-2")
        self.set_order_session(order)
        post.return_value = Mock(
            json=Mock(
                return_value={
                    "data": {"code": 100, "ref_id": 12345},
                    "errors": [],
                }
            ),
            raise_for_status=Mock(),
        )

        response = self.client.get(
            reverse("payment:payment_callback"),
            {"Authority": "authority-2", "Status": "OK"},
        )

        self.assertRedirects(response, reverse("home"))
        order.refresh_from_db()
        self.assertTrue(order.is_paid)
        self.assertEqual(order.zarinpal_ref_id, "12345")
        self.assertNotIn("order_id", self.client.session)
        self.assertFalse(self.client.session.get("cart"))

    @patch("apps.payment.views.requests.post")
    def test_malformed_callback_response_does_not_mark_order_paid(self, post):
        order = self.create_order(authority="authority-3")
        self.set_order_session(order)
        post.return_value = Mock(
            json=Mock(return_value={"data": [], "errors": {"code": -1}}),
            raise_for_status=Mock(),
        )

        response = self.client.get(
            reverse("payment:payment_callback"),
            {"Authority": "authority-3", "Status": "OK"},
        )

        self.assertRedirects(response, reverse("home"))
        order.refresh_from_db()
        self.assertFalse(order.is_paid)
        self.assertIn(str(self.product.id), self.client.session["cart"])


class GatewayModeTests(TestCase):
    @override_settings(DEBUG=False, ZARINPAL_SANDBOX=True)
    def test_sandbox_can_be_enabled_without_debug(self):
        from apps.payment.views import _zarinpal_method

        self.assertEqual(_zarinpal_method(), 'sandbox')

    @override_settings(DEBUG=True, ZARINPAL_SANDBOX=False)
    def test_sandbox_can_be_disabled_with_debug(self):
        from apps.payment.views import _zarinpal_method

        self.assertEqual(_zarinpal_method(), 'payment')

    @override_settings(DEBUG=True, ZARINPAL_SANDBOX=None)
    def test_unset_mode_preserves_debug_fallback(self):
        from apps.payment.views import _zarinpal_method

        self.assertEqual(_zarinpal_method(), 'sandbox')


class PaymentAttemptTests(PaymentSecurityTests):
    @patch('apps.payment.services.requests.post')
    def test_gateway_request_runs_outside_atomic_block(self, post):
        from django.db import connection
        # TestCase itself wraps the test in transactions; use the savepoint depth
        # to ensure start_payment adds no lock-holding transaction around the call.
        initial_depth = len(connection.savepoint_ids)
        def gateway(*args, **kwargs):
            self.assertEqual(len(connection.savepoint_ids), initial_depth)
            return Mock(raise_for_status=Mock(), json=Mock(return_value={'data': {'code': 100, 'authority': 'new-authority'}}))
        post.side_effect = gateway
        order = self.create_order()
        self.client.force_login(self.user)
        self.set_order_session(order)
        self.client.get(reverse('payment:payment_process'))
        post.assert_called_once()

    @patch('apps.payment.services.requests.post')
    def test_cancelled_attempt_can_be_replaced(self, post):
        from apps.payment.models import PaymentAttempt
        order = self.create_order(authority='old-authority')
        self.client.get(reverse('payment:payment_callback'), {'Authority': 'old-authority', 'Status': 'NOK'})
        post.return_value = Mock(raise_for_status=Mock(), json=Mock(return_value={'data': {'code': 100, 'authority': 'new-authority'}}))
        self.client.force_login(self.user)
        self.set_order_session(order)
        self.client.get(reverse('payment:payment_process'))
        self.assertEqual(list(PaymentAttempt.objects.filter(order=order).values_list('status', flat=True)), ['cancelled', 'ready'])
        post.assert_called_once()

    @patch('apps.payment.services.requests.post', side_effect=requests.Timeout)
    def test_request_timeout_does_not_issue_duplicate_request(self, post):
        from apps.payment.models import PaymentAttempt
        order = self.create_order()
        self.client.force_login(self.user)
        self.set_order_session(order)
        self.client.get(reverse('payment:payment_process'))
        self.client.get(reverse('payment:payment_process'))
        self.assertEqual(PaymentAttempt.objects.get(order=order).status, 'unknown')
        post.assert_called_once()

    @patch('apps.payment.views.requests.post')
    def test_verify_timeout_can_retry_same_authority(self, post):
        from apps.payment.models import PaymentAttempt
        order = self.create_order(authority='retry-verify')
        post.side_effect = [requests.Timeout(), Mock(raise_for_status=Mock(), json=Mock(return_value={'data': {'code': 101, 'ref_id': 123}}))]
        callback = reverse('payment:payment_callback')
        self.client.get(callback, {'Authority': 'retry-verify', 'Status': 'OK'})
        self.assertEqual(PaymentAttempt.objects.get(order=order).status, 'verify_unknown')
        self.client.get(callback, {'Authority': 'retry-verify', 'Status': 'OK'})
        order.refresh_from_db()
        self.assertTrue(order.is_paid)
        self.assertEqual(PaymentAttempt.objects.get(order=order).status, 'paid')
        self.assertEqual(post.call_count, 2)

    @patch('apps.payment.services.requests.post')
    def test_gateway_explicit_rejection_permits_new_attempt(self, post):
        from apps.payment.models import PaymentAttempt
        order = self.create_order()
        self.client.force_login(self.user)
        self.set_order_session(order)
        post.side_effect = [Mock(raise_for_status=Mock(), json=Mock(return_value={'errors': {'code': -9}})),
                            Mock(raise_for_status=Mock(), json=Mock(return_value={'data': {'code': 100, 'authority': 'second'}}))]
        self.client.get(reverse('payment:payment_process'))
        self.client.get(reverse('payment:payment_process'))
        self.assertEqual(list(PaymentAttempt.objects.filter(order=order).values_list('status', flat=True)), ['failed', 'ready'])

    @patch('apps.payment.views.requests.post')
    def test_invalid_authority_allows_another_attempt(self, post):
        from apps.payment.models import PaymentAttempt
        order = self.create_order(authority='expired')
        post.return_value = Mock(raise_for_status=Mock(), json=Mock(return_value={'errors': {'code': -54}}))
        self.client.get(reverse('payment:payment_callback'), {'Authority': 'expired', 'Status': 'OK'})
        self.assertEqual(PaymentAttempt.objects.get(order=order).status, 'failed')
        post.return_value.json.return_value = {'data': {'code': 100, 'authority': 'replacement'}}
        self.client.force_login(self.user)
        self.set_order_session(order)
        self.client.get(reverse('payment:payment_process'))
        self.assertEqual(PaymentAttempt.objects.get(authority='replacement').status, 'ready')

    @patch('apps.payment.views.requests.post')
    def test_invalid_callback_status_does_not_cancel_attempt(self, post):
        from apps.payment.models import PaymentAttempt
        order = self.create_order(authority='missing-status')
        self.client.get(reverse('payment:payment_callback'), {'Authority': 'missing-status'})
        self.assertEqual(PaymentAttempt.objects.get(order=order).status, 'ready')
        post.assert_not_called()

    @patch('apps.payment.views.requests.post')
    def test_late_success_after_cancellation_is_verified(self, post):
        from apps.payment.models import PaymentAttempt
        order = self.create_order(authority='late-success')
        callback = reverse('payment:payment_callback')
        self.client.get(callback, {'Authority': 'late-success', 'Status': 'NOK'})
        post.return_value = Mock(raise_for_status=Mock(), json=Mock(return_value={'data': {'code': 100, 'ref_id': 123}}))
        self.client.get(callback, {'Authority': 'late-success', 'Status': 'OK'})
        order.refresh_from_db()
        self.assertTrue(order.is_paid)
        self.assertEqual(PaymentAttempt.objects.get(order=order).status, 'paid')
        post.assert_called_once()

    @patch('apps.payment.views.requests.post')
    def test_late_success_with_new_attempt_requires_reconciliation(self, post):
        from apps.payment.models import PaymentAttempt
        order = self.create_order(authority='old-late')
        callback = reverse('payment:payment_callback')
        self.client.get(callback, {'Authority': 'old-late', 'Status': 'NOK'})
        PaymentAttempt.objects.create(order=order, authority='new-active', status='ready', amount=5000, sandbox=True)
        self.client.get(callback, {'Authority': 'old-late', 'Status': 'OK'})
        order.refresh_from_db()
        self.assertFalse(order.is_paid)
        self.assertTrue(order.payment_review_required)
        self.client.force_login(self.user)
        self.set_order_session(order)
        self.client.get(reverse('payment:payment_process'))
        self.assertEqual(PaymentAttempt.objects.filter(order=order).count(), 2)
        self.assertEqual(PaymentAttempt.objects.get(authority='old-late').status, 'cancelled')
        post.assert_not_called()
