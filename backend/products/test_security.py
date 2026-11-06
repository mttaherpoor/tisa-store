from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import Category, Product, Wishlist


class ProductSecurityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create_user(
            username="security-user",
            email="security@example.com",
            password="test-password-123",
        )
        category = Category.objects.create(title="Security")
        cls.active_product = Product.objects.create(
            title="Active product",
            category=category,
            slug="active-product",
            description="Active",
            price=100,
            inventory=1,
            active=True,
        )
        cls.inactive_product = Product.objects.create(
            title="Inactive product",
            category=category,
            slug="inactive-product",
            description="Inactive",
            price=100,
            inventory=1,
            active=False,
        )

    def test_inactive_product_detail_is_not_public(self):
        response = self.client.get(self.inactive_product.get_absolute_url())
        self.assertEqual(response.status_code, 404)

    def test_wishlist_mutations_reject_get(self):
        self.client.force_login(self.user)

        add_response = self.client.get(
            reverse("add_to_wishlist", args=[self.active_product.id])
        )
        remove_response = self.client.get(
            reverse("remove_from_wishlist", args=[self.active_product.id])
        )

        self.assertEqual(add_response.status_code, 405)
        self.assertEqual(remove_response.status_code, 405)
        self.assertFalse(Wishlist.objects.exists())

    def test_wishlist_add_accepts_post_for_active_product(self):
        self.client.force_login(self.user)

        response = self.client.post(
            reverse("add_to_wishlist", args=[self.active_product.id])
        )

        self.assertEqual(response.status_code, 302)
        self.assertTrue(
            Wishlist.objects.filter(
                user=self.user,
                product=self.active_product,
            ).exists()
        )

    def test_wishlist_rejects_inactive_product(self):
        self.client.force_login(self.user)

        response = self.client.post(
            reverse("add_to_wishlist", args=[self.inactive_product.id])
        )

        self.assertEqual(response.status_code, 404)
        self.assertFalse(Wishlist.objects.exists())
