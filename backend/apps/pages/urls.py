from django.contrib.sitemaps.views import sitemap
from django.urls import path

from . import views
from .sitemaps import sitemaps

urlpatterns = [
    path("robots.txt", views.PublicPageViewSet.as_view({"get": "robots"}), name="robots"),
    path("sitemap.xml", sitemap, {"sitemaps": sitemaps}, name="sitemap"),
    path("", views.PublicPageViewSet.as_view({'get': 'home'}), name="home"),
    path("aboutus/", views.PublicPageViewSet.as_view({'get': 'about'}), name="aboutus"),
    # path("free-resources/", views.FreeResourcesPageView.as_view(), name="free_resources"),
    # path("startup/", views.StartupPageView.as_view(), name="startup"),
    path("contactus/", views.PublicPageViewSet.as_view({'get': 'contact', 'post': 'contact'}), name="contactus"),
]
