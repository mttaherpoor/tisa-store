from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from rest_framework.routers import SimpleRouter

from django.urls import include, path

from blog.views import BlogCategoryViewSet, PostViewSet
from cart.views import CartViewSet
from core.views import (
    ApiRootViewSet,
    HealthCheckViewSet,
    MeViewSet,
    PurchasedFileViewSet,
    ReadinessViewSet,
    TicketViewSet,
)
from learning.views import PathViewSet
from orders.views import OrderViewSet
from pages.views import FAQViewSet
from products.views import ProductCategoryViewSet, ProductViewSet, WishlistViewSet

app_name = "apis"

urlpatterns = [
    path("v1/me/", MeViewSet.as_view({'get': 'retrieve', 'patch': 'partial_update'}), name="me"),
    path("v1/", ApiRootViewSet.as_view({'get': 'list'}), name="root"),
    path("v1/ready/", ReadinessViewSet.as_view({'get': 'list'}), name="ready"),
    path("v1/health/", HealthCheckViewSet.as_view({'get': 'list'}), name="health"),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="apis:schema"), name="swagger-ui"),
    path("redoc/", SpectacularRedocView.as_view(url_name="apis:schema"), name="redoc"),
]

for application, resources in [
    ("core", [("tickets", TicketViewSet, "ticket"), ("files", PurchasedFileViewSet, "purchased-file")]),
    ("orders", [("orders", OrderViewSet, "order")]),
    ("cart", [("cart", CartViewSet, "cart")]),
    ("products", [("wishlist", WishlistViewSet, "wishlist"), ("products", ProductViewSet, "product"), ("product-categories", ProductCategoryViewSet, "product-category")]),
    ("blog", [("posts", PostViewSet, "post"), ("blog-categories", BlogCategoryViewSet, "blog-category")]),
    ("learning", [("learning-paths", PathViewSet, "learning-path")]),
    ("pages", [("faqs", FAQViewSet, "faq")]),
]:
    router = SimpleRouter()
    for prefix, viewset, basename in resources:
        router.register(prefix, viewset, basename=basename)
    urlpatterns.append(path("v1/", include((router.urls, application), namespace=application)))
