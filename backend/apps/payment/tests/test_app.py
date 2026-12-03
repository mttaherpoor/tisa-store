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
