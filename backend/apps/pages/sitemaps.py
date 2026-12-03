from django.conf import settings
from django.contrib.sitemaps import Sitemap
from django.urls import reverse

from types import SimpleNamespace
from urllib.parse import urlsplit

from apps.blog.models import Post
from apps.learning.models import LearningPath
from apps.products.models import Product


class PublicSitemap(Sitemap):
    def get_urls(self, page=1, site=None, protocol=None):
        origin = urlsplit(settings.SITE_URL)
        return super().get_urls(page, SimpleNamespace(domain=origin.netloc), origin.scheme)


class StaticSitemap(PublicSitemap):
    def items(self):
        return ['home', 'aboutus', 'contactus', 'product-list', 'post-list', 'learning_path_list']

    def location(self, item):
        return reverse(item)


class ProductSitemap(PublicSitemap):
    def items(self):
        return Product.objects.filter(active=True).order_by('pk')

    def lastmod(self, obj):
        return obj.datetime_modified


class PostSitemap(PublicSitemap):
    def items(self):
        return Post.objects.filter(status='pub').order_by('pk')

    def lastmod(self, obj):
        return obj.datetime_modified


class LearningSitemap(PublicSitemap):
    def items(self):
        return LearningPath.objects.filter(is_active=True).order_by('pk')

    def lastmod(self, obj):
        return obj.datetime_modified


sitemaps = {'pages': StaticSitemap, 'products': ProductSitemap, 'posts': PostSitemap, 'learning': LearningSitemap}
