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
        response = self.client.get("/courses/?q=gis")
        self.assertEqual(response.status_code, 200)

    def test_product_list_url_by_name(self):
        response = self.client.get(reverse("product-list"))
        self.assertEqual(response.status_code, 200)

    def test_retired_product_routes_are_unavailable(self):
        for path in ('/products/', '/api/v1/products/', '/api/v1/product-categories/'):
            with self.subTest(path=path):
                self.assertEqual(self.client.get(path).status_code, 404)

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
        response = self.client.get(f"/courses/{self.product1.slug}/")
        self.assertEqual(response.status_code, 200)

    def test_product_detail_url_by_name(self):
        response = self.client.get(reverse("product-detail", args=[self.product1.slug]))
        self.assertEqual(response.status_code, 200)

    def test_product_details_on_product_detail_page(self):
        response = self.client.get(f"/courses/{self.product1.slug}/")
        self.assertContains(response, self.product1.title)
        self.assertContains(response, self.product1.title)

    def test_status_404_if_product_id_not_exist(self):
        response = self.client.get(reverse("product-detail", args=["missing-product"]))
        self.assertEqual(response.status_code, 404)

    def test_draft_product_not_show_in_products_api(self):
        response = self.client.get('/api/v1/courses/')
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
