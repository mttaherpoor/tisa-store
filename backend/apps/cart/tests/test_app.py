from django.test import TestCase
from django.urls import reverse

from apps.products.models import Category, Product


class CartSecurityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(title="Security")
        cls.product = Product.objects.create(
            title="Cart product", category=category, slug="cart-product",
            description="Cart", price=100, inventory=1, active=True,
        )

    def set_cart(self):
        session = self.client.session
        session["cart"] = {str(self.product.id): {"quantity": 1}}
        session.save()

    def test_cart_page_mounts_react_without_mutating_session(self):
        self.set_cart()
        response = self.client.get(reverse("cart:cart_detail"))
        self.assertContains(response, 'id="react-page" data-page="cart"')
        self.assertEqual(self.client.session["cart"], {str(self.product.id): {"quantity": 1}})

    def test_retired_cart_mutation_routes_are_unavailable(self):
        for path in (f"/cart/add/{self.product.id}/", f"/cart/remove/{self.product.id}/", "/cart/clear/"):
            with self.subTest(path=path):
                self.assertEqual(self.client.post(path).status_code, 404)

    def test_iteration_does_not_store_product_objects_in_session(self):
        self.set_cart()
        response = self.client.get(reverse("cart:cart_detail"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            self.client.session["cart"],
            {str(self.product.id): {"quantity": 1}},
        )

    def test_unavailable_course_cannot_be_added_through_api(self):
        self.product.inventory = 0
        self.product.save()
        api = self.client.post('/api/v1/cart/', {'product_id': self.product.pk, 'quantity': 1}, content_type='application/json')
        self.assertEqual(api.status_code, 400)
        self.assertFalse(self.client.session.get('cart'))

    def test_api_normalizes_old_carts_and_rejects_multiple_copies(self):
        session = self.client.session
        session["cart"] = {str(self.product.id): {"quantity": 3}}
        session.save()

        summary = self.client.get('/api/v1/cart/').json()
        self.assertEqual(summary['count'], 1)
        self.assertEqual(summary['items'][0]['quantity'], 1)
        self.assertEqual(summary['total_price'], self.product.price)
        self.assertEqual(self.client.session["cart"][str(self.product.id)]["quantity"], 1)

        for quantity, expected_status in [(2, 400), (1, 200), (1, 200)]:
            response = self.client.post('/api/v1/cart/', {'product_id': self.product.pk, 'quantity': quantity}, content_type='application/json')
            self.assertEqual(response.status_code, expected_status)
        self.assertEqual(response.json()['count'], 1)
