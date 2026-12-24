from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from rest_framework.permissions import IsAdminUser
from rest_framework.routers import DefaultRouter

from django.urls import include, path

from apps.blog.views import BlogCategoryViewSet, ManagedPostViewSet, PostViewSet
from apps.cart.views import CartViewSet
from apps.core import auth_views
from apps.core.views import (
    ApiRootViewSet,
    HealthCheckViewSet,
    MeViewSet,
    PurchasedFileViewSet,
    ReadinessViewSet,
    TicketViewSet,
)
from apps.learning.views import PathViewSet
from apps.orders.views import OrderViewSet
from apps.pages.site_api import SiteSettingsViewSet
from apps.pages.views import ContactMessageViewSet, FAQViewSet, HomeContextViewSet
from apps.products.views import ProductCategoryViewSet, ProductViewSet, WishlistViewSet

api_patterns = [
    path("auth/telegram/", auth_views.create_link),
    path("auth/telegram/code/", auth_views.send_code),
    path("auth/telegram/verify/", auth_views.verify_code),
    path("auth/logout/", auth_views.end_session),
    path("me/", MeViewSet.as_view({'get': 'retrieve', 'patch': 'partial_update'}), name="me"),
    path("", ApiRootViewSet.as_view({'get': 'list'}), name="root"),
    path("ready/", ReadinessViewSet.as_view({'get': 'list'}), name="ready"),
    path("health/", HealthCheckViewSet.as_view({'get': 'list'}), name="health"),
    path("site-settings/", SiteSettingsViewSet.as_view({"get": "retrieve"}), name="site-settings"),
    path("home-context/", HomeContextViewSet.as_view({"get": "retrieve"}), name="home-context"),
    path("schema/", SpectacularAPIView.as_view(permission_classes=[IsAdminUser]), name="schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="apis:schema", permission_classes=[IsAdminUser]), name="swagger-ui"),
    path("redoc/", SpectacularRedocView.as_view(url_name="apis:schema", permission_classes=[IsAdminUser]), name="redoc"),
]

for application, resources in [
    ("core", [("tickets", TicketViewSet, "ticket"), ("files", PurchasedFileViewSet, "purchased-file")]),
    ("orders", [("orders", OrderViewSet, "order")]),
    ("cart", [("cart", CartViewSet, "cart")]),
    ("courses", [("wishlist", WishlistViewSet, "wishlist"), ("courses", ProductViewSet, "course"), ("course-categories", ProductCategoryViewSet, "course-category")]),
    ("blog", [("posts", PostViewSet, "post"), ("blog-categories", BlogCategoryViewSet, "blog-category"), ("manage/posts", ManagedPostViewSet, "managed-post")]),
    ("learning", [("learning-paths", PathViewSet, "learning-path")]),
    ("pages", [("faqs", FAQViewSet, "faq"), ("contact-messages", ContactMessageViewSet, "contact-message")]),
]:
    router = DefaultRouter()
    for prefix, viewset, basename in resources:
        router.register(prefix, viewset, basename=basename)
    api_patterns.append(path("", include((router.urls, application), namespace=application)))

urlpatterns = [
    path("", include((api_patterns, "apis"), namespace="apis")),
]
