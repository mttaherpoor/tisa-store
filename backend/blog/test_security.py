from django.contrib.auth import get_user_model
from django.test import TestCase

from .models import Category, Post


class BlogSecurityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        author = get_user_model().objects.create_user(
            username="blog-author",
            email="blog-author@example.com",
            password="test-password-123",
        )
        category = Category.objects.create(name="Security")
        cls.draft = Post.objects.create(
            title="Private draft",
            category=category,
            slug="private-draft",
            text="Draft content",
            author=author,
            status="drf",
        )

    def test_draft_detail_is_not_public(self):
        response = self.client.get(self.draft.get_absolute_url())
        self.assertEqual(response.status_code, 404)
