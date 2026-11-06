from django.test import TestCase
from django.urls import reverse

from products.models import Category, Product


class CartSecurityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(title="Security")
        cls.product = Product.objects.create(
            title="Cart product",
            category=category,
            slug="cart-product",
            description="Cart",
            price=100,
            inventory=1,
            active=True,
        )

    def test_remove_rejects_get_without_mutating_cart(self):
        session = self.client.session
        session["cart"] = {str(self.product.id): {"quantity": 1}}
        session.save()

        response = self.client.get(
            reverse("cart:cart_remove", args=[self.product.id])
        )

        self.assertEqual(response.status_code, 405)
        self.assertIn(str(self.product.id), self.client.session["cart"])

    def test_remove_accepts_post(self):
        session = self.client.session
        session["cart"] = {str(self.product.id): {"quantity": 1}}
        session.save()

        response = self.client.post(
            reverse("cart:cart_remove", args=[self.product.id])
        )

        self.assertEqual(response.status_code, 302)
        self.assertNotIn(str(self.product.id), self.client.session["cart"])

    def test_iteration_does_not_store_product_objects_in_session(self):
        session = self.client.session
        session["cart"] = {str(self.product.id): {"quantity": 1}}
        session.save()

        response = self.client.get(reverse("cart:cart_detail"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            self.client.session["cart"],
            {str(self.product.id): {"quantity": 1}},
        )
