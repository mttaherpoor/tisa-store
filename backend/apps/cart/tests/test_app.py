from django.test import Client, TestCase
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

    def test_guest_cart_mutations_require_csrf(self):
        client = Client(enforce_csrf_checks=True)
        for name, args in (("cart:cart_add", [self.product.id]),
                           ("cart:cart_remove", [self.product.id]),
                           ("cart:cart_clear", [])):
            with self.subTest(name=name):
                self.assertEqual(client.post(reverse(name, args=args)).status_code, 403)

    def test_remove_rejects_get_without_mutating_cart(self):
        self.set_cart()
        response = self.client.get(reverse("cart:cart_remove", args=[self.product.id]))
        self.assertEqual(response.status_code, 405)
        self.assertIn(str(self.product.id), self.client.session["cart"])

    def test_remove_accepts_post(self):
        self.set_cart()
        response = self.client.post(reverse("cart:cart_remove", args=[self.product.id]))
        self.assertEqual(response.status_code, 302)
        self.assertNotIn(str(self.product.id), self.client.session["cart"])

    def test_iteration_does_not_store_product_objects_in_session(self):
        self.set_cart()
        response = self.client.get(reverse("cart:cart_detail"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            self.client.session["cart"],
            {str(self.product.id): {"quantity": 1}},
        )

    def test_unavailable_course_cannot_be_added_through_either_cart_route(self):
        self.product.inventory = 0
        self.product.save()
        legacy = self.client.post(reverse('cart:cart_add', args=[self.product.pk]), {'quantity': 1})
        api = self.client.post('/api/v1/cart/', {'product_id': self.product.pk, 'quantity': 1}, content_type='application/json')
        self.assertEqual(legacy.status_code, 404)
        self.assertEqual(api.status_code, 400)
        self.assertFalse(self.client.session.get('cart'))
