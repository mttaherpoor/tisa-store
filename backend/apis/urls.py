from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from rest_framework.routers import SimpleRouter

from core.views import ApiRootView, HealthCheckView
from products.views import ProductViewSet, ProductCategoryViewSet
from blog.views import PostViewSet, BlogCategoryViewSet
from learning.views import PathViewSet
from pages.views import FAQViewSet

app_name = "apis"

urlpatterns = [
    path("v1/", ApiRootView.as_view(), name="root"),
    path("v1/health/", HealthCheckView.as_view(), name="health"),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="apis:schema"), name="swagger-ui"),
    path("redoc/", SpectacularRedocView.as_view(url_name="apis:schema"), name="redoc"),
]

for application, resources in [
    ("products", [("products", ProductViewSet, "product"), ("product-categories", ProductCategoryViewSet, "product-category")]),
    ("blog", [("posts", PostViewSet, "post"), ("blog-categories", BlogCategoryViewSet, "blog-category")]),
    ("learning", [("learning-paths", PathViewSet, "learning-path")]),
    ("pages", [("faqs", FAQViewSet, "faq")]),
]:
    router = SimpleRouter()
    for prefix, viewset, basename in resources:
        router.register(prefix, viewset, basename=basename)
    urlpatterns.append(path("v1/", include((router.urls, application), namespace=application)))
