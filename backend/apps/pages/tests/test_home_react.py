from django.contrib.auth import get_user_model
from django.test import TestCase

from apps.blog.models import Category as BlogCategory, Post
from apps.products.models import Category, Product


class HybridHomeTests(TestCase):
    def test_fallback_hides_nonpublic_content_and_mounts_sections(self):
        category = Category.objects.create(title='Courses')
        for active in (True, False):
            Product.objects.create(title=f'product-{active}', slug=f'product-{active}', category=category, price=100, inventory=1, active=active)
        author = get_user_model().objects.create_user(username='writer')
        category = BlogCategory.objects.create(name='News')
        for status in ('pub', 'drf'):
            Post.objects.create(title=f'post-{status}', slug=status, author=author, category=category, status=status)
        response = self.client.get('/api/v1/site/')
        self.assertContains(response, 'product-True')
        self.assertNotContains(response, 'product-False')
        self.assertContains(response, 'post-pub')
        self.assertNotContains(response, 'post-drf')
        for kind in ('products', 'posts', 'learning-paths', 'faqs'):
            self.assertContains(response, f'data-kind="{kind}"')
