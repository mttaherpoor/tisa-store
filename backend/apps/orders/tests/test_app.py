from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from apps.products.models import Category, Product

from ..forms import OrderForm
from ..models import Order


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

    def test_checkout_page_rejects_legacy_post(self):
        response = self.client.post(reverse("order_create"), self.checkout_data())
        self.assertEqual(response.status_code, 405)
        self.assertFalse(Order.objects.exists())

    def test_legacy_payment_process_is_unavailable(self):
        self.assertEqual(self.client.get('/payment/process/').status_code, 404)

    def test_checkout_form_includes_address(self):
        self.assertIn("address", OrderForm().fields)
