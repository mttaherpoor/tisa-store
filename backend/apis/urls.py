from django.urls import path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

from .views import ApiRootView, HealthCheckView


app_name = "apis"

urlpatterns = [
    path("v1/", ApiRootView.as_view(), name="root"),
    path("v1/health/", HealthCheckView.as_view(), name="health"),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "docs/",
        SpectacularSwaggerView.as_view(url_name="apis:schema"),
        name="swagger-ui",
    ),
    path(
        "redoc/",
        SpectacularRedocView.as_view(url_name="apis:schema"),
        name="redoc",
    ),
]
