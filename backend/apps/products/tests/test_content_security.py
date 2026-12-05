from django.test import TestCase

from apps.products.models import Category, Product


class ProductContentSecurityTests(TestCase):
    def test_description_is_cleaned_when_saved_and_when_legacy_content_is_served(self):
        html = '<p>Safe<script>alert(1)</script><a href="javascript:alert(1)" onclick="alert(1)">link</a></p>'
        category = Category.objects.create(title='Security')
        product = Product.objects.create(title='Product', slug='product', category=category,
                                         description=html, price=100, inventory=1)
        self.assertNotIn('script', product.description)
        Product.objects.filter(pk=product.pk).update(description=html)
        api_response = self.client.get('/api/v1/products/product/')
        page_response = self.client.get('/api/v1/site/products/product/')
        self.assertEqual(api_response.status_code, 200)
        self.assertEqual(page_response.status_code, 200)
        self.assertContains(page_response, 'data-page="product-detail"')
        for content in (api_response.json()['description'],):
            self.assertIn('<p>Safe', content)
            self.assertNotIn('<script>alert(1)</script>', content)
            self.assertNotIn('javascript:alert(1)', content)
            self.assertNotIn('onclick="alert(1)"', content)
