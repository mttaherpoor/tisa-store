from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from products.models import Category, Product

from ..models import Order, OrderItem
from ..forms import OrderForm


class CheckoutTransactionTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create_user(
            username="checkout-user", email="checkout@example.com",
            password="test-password-123",
        )
        category = Category.objects.create(title="Checkout")
        cls.product = Product.objects.create(
            title="Checkout product", category=category, slug="checkout-product",
            description="Checkout", price=250, inventory=1, active=True,
        )

    def setUp(self):
        self.client.force_login(self.user)
        session = self.client.session
        session["cart"] = {str(self.product.id): {"quantity": 1}}
        session.save()

    def checkout_data(self):
        return {
            "first_name": "Test", "last_name": "Buyer",
            "phone_number": "09120000000", "order_notes": "",
        }

    def test_checkout_page_mounts_react(self):
        response = self.client.get(reverse("order_create"))
        self.assertContains(response, 'id="react-page" data-page="checkout"')
        self.assertIn(str(self.product.id), self.client.session["cart"])

    def test_legacy_checkout_requires_csrf(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        response = client.post(reverse("order_create"), self.checkout_data())
        self.assertEqual(response.status_code, 403)
        self.assertFalse(Order.objects.exists())

    def test_checkout_form_includes_address(self):
        self.assertIn("address", OrderForm().fields)

    def test_successful_checkout_keeps_cart_until_payment_confirmation(self):
        response = self.client.post(reverse("order_create"), self.checkout_data())
        self.assertRedirects(response, reverse("payment:payment_process"), fetch_redirect_response=False)
        order = Order.objects.get(user=self.user)
        self.assertTrue(OrderItem.objects.filter(order=order).exists())
        self.assertEqual(self.client.session["order_id"], order.id)
        self.assertIn(str(self.product.id), self.client.session["cart"])

    def test_order_and_items_roll_back_together_on_failure(self):
        with patch("orders.views.OrderItem.objects.create", side_effect=RuntimeError("item creation failed")):
            with self.assertRaises(RuntimeError):
                self.client.post(reverse("order_create"), self.checkout_data())
        self.assertFalse(Order.objects.filter(user=self.user).exists())
        self.assertFalse(OrderItem.objects.exists())
        self.assertIn(str(self.product.id), self.client.session["cart"])
