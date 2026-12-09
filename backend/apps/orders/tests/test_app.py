from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from unittest.mock import patch

from apps.products.models import Category, Product

from ..forms import OrderForm
from ..models import Order, OrderItem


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

    def test_invalid_legacy_checkout_preserves_values_for_react_and_cart(self):
        response = self.client.post(reverse("order_create"), {
            **self.checkout_data(), "phone_number": "", "order_notes": "<note>",
        })
        self.assertContains(response, 'data-page="checkout"')
        self.assertEqual(response.context["react_data"]["values"]["order_notes"], "<note>")
        self.assertTrue(response.context["react_data"]["errors"])
        self.assertFalse(Order.objects.exists())
        self.assertIn(str(self.product.pk), self.client.session["cart"])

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
        with patch("apps.orders.services.OrderItem.objects.bulk_create", side_effect=RuntimeError("item creation failed")), self.assertRaises(RuntimeError):
            self.client.post(reverse("order_create"), self.checkout_data())
        self.assertFalse(Order.objects.filter(user=self.user).exists())
        self.assertFalse(OrderItem.objects.exists())
        self.assertIn(str(self.product.id), self.client.session["cart"])

    def test_legacy_repeated_post_reuses_order(self):
        self.client.post(reverse('order_create'), self.checkout_data())
        self.client.post(reverse('order_create'), self.checkout_data())
        self.assertEqual(Order.objects.count(), 1)

    def test_legacy_checkout_rejects_inactive_product(self):
        self.product.active = False
        self.product.save()
        response = self.client.post(reverse('order_create'), self.checkout_data())
        self.assertEqual(response.status_code, 200)
        self.assertFalse(Order.objects.exists())

    def test_legacy_checkout_rejects_zero_price(self):
        self.product.price = 0
        self.product.save()
        self.client.post(reverse('order_create'), self.checkout_data())
        self.assertFalse(Order.objects.exists())

    def test_legacy_checkout_rejects_unavailable_course(self):
        self.product.inventory = 0
        self.product.save()
        self.client.post(reverse('order_create'), self.checkout_data())
        self.assertFalse(Order.objects.exists())
        self.assertIn(str(self.product.pk), self.client.session['cart'])
