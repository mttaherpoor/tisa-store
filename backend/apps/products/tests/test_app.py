from django.contrib.auth import get_user_model
from django.shortcuts import reverse
from django.test import Client, TestCase
from django.utils.text import slugify

from ..models import Category, Product


class ProductTest(TestCase):
    @classmethod
    def setUpTestData(cls):  # if for set up data change nothing then use setUpTestData
        User = get_user_model()
        cls.user = User.objects.create(username="user1")
        cls.category = Category.objects.create(title="Electronics")

        cls.product1 = Product.objects.create(
            title="product1",
            category=cls.category,
            slug=slugify("Test Product"),
            description="This is a product1.",
            short_description="Short description",
            price=99.99,
            inventory=10,
            active=True,
        )
        cls.product2 = Product.objects.create(
            title="product2",
            category=cls.category,
            slug=slugify("Test Product2"),
            description="This is a product2.",
            short_description="Short description 2",
            price=99.99,
            inventory=3,
            active=False,
        )

    # def tearDown(self):   for def setUp(self):
    #     # Delete the file from the filesystem
    #     image_path1 = self.product1.image.path
    #     if os.path.exists(image_path1):
    #         os.remove(image_path1)

    #     image_path2 = self.product1.image.path
    #     if os.path.exists(image_path2):
    #         os.remove(image_path2)

    def test_product_model_str(self):
        product = self.product1
        self.assertEqual(str(product), product.title)

    def test_product_detail(self):
        self.assertEqual(self.product1.title, "product1")
        self.assertEqual(self.product1.description, "This is a product1.")

    def test_product_list_url(self):
        response = self.client.get("/api/v1/site/products/")
        self.assertEqual(response.status_code, 200)

    def test_product_list_url_by_name(self):
        response = self.client.get(reverse("product-list"))
        self.assertEqual(response.status_code, 200)

    def test_product_list_mounts_react_page(self):
        response = self.client.get(reverse('product-list'))
        self.assertContains(response, 'id="react-page" data-page="products"')
        self.assertTemplateUsed(response, 'react_page.html')

    def test_product_detail_mounts_react_with_auth_state(self):
        response = self.client.get(self.product1.get_absolute_url())
        self.assertContains(response, 'data-page="product-detail"')
        self.assertContains(response, f'data-product-slug="{self.product1.slug}"')
        self.assertContains(response, 'data-authenticated="false"')

    def test_product_detail_url(self):
        response = self.client.get(f"/api/v1/site/products/{self.product1.slug}/")
        self.assertEqual(response.status_code, 200)

    def test_product_detail_url_by_name(self):
        response = self.client.get(reverse("product-detail", args=[self.product1.slug]))
        self.assertEqual(response.status_code, 200)

    def test_product_details_on_product_detail_page(self):
        response = self.client.get(f"/api/v1/site/products/{self.product1.slug}/")
        self.assertContains(response, self.product1.title)
        self.assertContains(response, self.product1.title)

    def test_status_404_if_product_id_not_exist(self):
        response = self.client.get(reverse("product-detail", args=["missing-product"]))
        self.assertEqual(response.status_code, 404)

    def test_draft_product_not_show_in_products_api(self):
        response = self.client.get('/api/v1/products/')
        self.assertContains(response, self.product1.title)
        self.assertNotContains(response, self.product2.title)


class ProductSecurityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        from ..models import Wishlist

        cls.Wishlist = Wishlist
        cls.user = get_user_model().objects.create_user(
            username="security-user",
            email="security@example.com",
            password="test-password-123",
        )
        category = Category.objects.create(title="Security")
        cls.active_product = Product.objects.create(
            title="Active product", category=category, slug="active-product",
            description="Active", price=100, inventory=1, active=True,
        )
        cls.inactive_product = Product.objects.create(
            title="Inactive product", category=category, slug="inactive-product",
            description="Inactive", price=100, inventory=1, active=False,
        )

    def test_inactive_product_detail_is_not_public(self):
        response = self.client.get(self.inactive_product.get_absolute_url())
        self.assertEqual(response.status_code, 404)

    def test_wishlist_mutations_require_csrf(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        for name in ('add_to_wishlist', 'remove_from_wishlist'):
            with self.subTest(name=name):
                response = client.post(reverse(name, args=[self.active_product.id]))
                self.assertEqual(response.status_code, 403)
        self.assertFalse(self.Wishlist.objects.exists())

    def test_wishlist_mutations_reject_get(self):
        self.client.force_login(self.user)
        add_response = self.client.get(reverse("add_to_wishlist", args=[self.active_product.id]))
        remove_response = self.client.get(reverse("remove_from_wishlist", args=[self.active_product.id]))
        self.assertEqual(add_response.status_code, 405)
        self.assertEqual(remove_response.status_code, 405)
        self.assertFalse(self.Wishlist.objects.exists())

    def test_wishlist_add_accepts_post_for_active_product(self):
        self.client.force_login(self.user)
        response = self.client.post(reverse("add_to_wishlist", args=[self.active_product.id]))
        self.assertEqual(response.status_code, 302)
        self.assertTrue(self.Wishlist.objects.filter(user=self.user, product=self.active_product).exists())

    def test_wishlist_rejects_inactive_product(self):
        self.client.force_login(self.user)
        response = self.client.post(reverse("add_to_wishlist", args=[self.inactive_product.id]))
        self.assertEqual(response.status_code, 404)
        self.assertFalse(self.Wishlist.objects.exists())

    def test_wishlist_redirect_does_not_trust_external_referer(self):
        self.client.force_login(self.user)
        for name in ('add_to_wishlist', 'remove_from_wishlist'):
            with self.subTest(name=name):
                response = self.client.post(
                    reverse(name, args=[self.active_product.id]),
                    HTTP_REFERER='https://attacker.example/phishing',
                )
                self.assertEqual(response['Location'], '/')
