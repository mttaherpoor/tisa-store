from django.urls import path

from . import views
from django.contrib.sitemaps.views import sitemap
from .sitemaps import sitemaps

urlpatterns = [
    path("robots.txt", views.robots_txt, name="robots"),
    path("sitemap.xml", sitemap, {"sitemaps": sitemaps}, name="sitemap"),
    path("", views.HomePageView.as_view(), name="home"),
    path("aboutus/", views.AboutUsPageView.as_view(), name="aboutus"),
    # path("free-resources/", views.FreeResourcesPageView.as_view(), name="free_resources"),
    # path("startup/", views.StartupPageView.as_view(), name="startup"),
    path("contactus/", views.ContactUsPageView.as_view(), name="contactus"),
]
