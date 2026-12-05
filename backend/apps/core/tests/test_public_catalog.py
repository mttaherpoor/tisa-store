from rest_framework.test import APIClient

from django.contrib.auth import get_user_model
from django.test import TestCase

from apps.blog.models import Category as BlogCategory, Post
from apps.learning.models import LearningPath, LearningStep
from apps.pages.models import FAQ
from apps.products.models import Category, Product


class PublicCatalogTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(title="Courses")
        cls.product = Product.objects.create(title="Public", slug="public", category=cls.category, price=100, inventory=1)
        cls.hidden = Product.objects.create(title="Hidden", slug="hidden", category=cls.category, price=100, inventory=1, active=False)
        author = get_user_model().objects.create_user(username="writer", email="writer@example.com")
        category = BlogCategory.objects.create(name="News")
        for status in ("pub", "drf"):
            Post.objects.create(title=status, slug=status, category=category, author=author, status=status)
        cls.path = LearningPath.objects.create(title="Path", slug="path")
        LearningPath.objects.create(title="Hidden path", slug="hidden", is_active=False)
        LearningStep.objects.create(path=cls.path, title="Step", course=cls.hidden)
        FAQ.objects.create(question="Why?", answer="Because")

    def setUp(self):
        self.client = APIClient()

    def test_private_content_is_hidden_even_by_slug(self):
        for resource in ("products", "learning-paths"):
            self.assertEqual(self.client.get(f"/api/v1/{resource}/hidden/").status_code, 404)
        self.assertEqual(self.client.get("/api/v1/posts/drf/").status_code, 404)
        self.assertEqual(self.client.get("/api/v1/products/").data["count"], 1)
        self.assertEqual(self.client.get("/api/v1/posts/").data["count"], 1)
        data = self.client.get("/api/v1/learning-paths/path/").data
        self.assertIsNone(data["steps"][0]["course"])

    def test_public_endpoints_are_paginated_and_read_only(self):
        for resource in ("products", "product-categories", "posts", "blog-categories", "learning-paths", "faqs"):
            url = f"/api/v1/{resource}/"
            response = self.client.get(url, {"page_size": 1})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(len(response.data["results"]), 1)
            expected_status = 403 if resource == 'blog-categories' else 405
            self.assertEqual(self.client.post(url, {}).status_code, expected_status)
        for method in (self.client.put, self.client.patch, self.client.delete):
            self.assertEqual(method("/api/v1/products/public/").status_code, 405)

    def test_filters_and_validation(self):
        url = "/api/v1/products/"
        self.assertEqual(self.client.get(url, {"search": "missing"}).data["count"], 0)
        self.assertEqual(self.client.get(url, {"category": self.category.pk}).data["count"], 1)
        self.assertEqual(self.client.get(url, {"category": "invalid"}).status_code, 400)
        self.assertEqual(self.client.get("/api/v1/posts/", {"free_resources": "false"}).data["count"], 0)

    def test_product_filters_accept_legacy_category_title_and_description_search(self):
        self.product.description = 'Distinctive mapping lesson'
        self.product.save()
        url = '/api/v1/products/'
        self.assertEqual(self.client.get(url, {'category_title': 'Courses', 'search': 'mapping'}).data['count'], 1)
        self.assertEqual(self.client.get(url, {'category_title': 'Missing'}).data['count'], 0)

    def test_query_count_stays_bounded(self):
        with self.assertNumQueries(2):
            self.assertEqual(self.client.get("/api/v1/products/").status_code, 200)
        with self.assertNumQueries(3):
            self.assertEqual(self.client.get("/api/v1/learning-paths/").status_code, 200)

    def test_private_fields_are_not_serialized(self):
        data = self.client.get("/api/v1/posts/pub/").data
        for field in ("author", "pdf", "status"):
            self.assertNotIn(field, data)
