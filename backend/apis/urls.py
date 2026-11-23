from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from rest_framework.routers import SimpleRouter

from core.views import ApiRootView, HealthCheckView, MeView, TicketViewSet, PurchasedFileViewSet, ReadinessView
from products.views import ProductViewSet, ProductCategoryViewSet, WishlistViewSet
from blog.views import PostViewSet, BlogCategoryViewSet
from learning.views import PathViewSet
from pages.views import FAQViewSet
from cart.views import CartViewSet
from orders.views import OrderViewSet

app_name = "apis"

urlpatterns = [
    path("v1/me/", MeView.as_view(), name="me"),
    path("v1/", ApiRootView.as_view(), name="root"),
    path("v1/ready/", ReadinessView.as_view(), name="ready"),
    path("v1/health/", HealthCheckView.as_view(), name="health"),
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
