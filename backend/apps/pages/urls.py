from django.contrib.sitemaps.views import sitemap
from django.urls import path, re_path

from . import private_media_views, views
from .sitemaps import sitemaps

urlpatterns = [
    re_path(r'^media/site-settings/(?P<image_id>[a-f0-9]{32}(?:_[A-Za-z0-9]{7})?)\.webp$', private_media_views.site_content_image, {'kind': 'legacy'}, name='legacy-site-media'),
    re_path(r'^site-content/(?P<kind>private|legacy)/(?P<image_id>[a-f0-9]{32}(?:_[A-Za-z0-9]{7})?)\.webp$', private_media_views.site_content_image, name='site-content-image'),
    re_path(r'^media/(?:site-settings|private-site-settings)(?:/.*)?$', private_media_views.deny_site_media),
    path("robots.txt", views.PublicPageViewSet.as_view({"get": "robots"}), name="robots"),
    path("sitemap.xml", sitemap, {"sitemaps": sitemaps}, name="sitemap"),
    path("", views.PublicPageViewSet.as_view({'get': 'home'}), name="home"),
    path("aboutus/", views.PublicPageViewSet.as_view({'get': 'about'}), name="aboutus"),
    # path("free-resources/", views.FreeResourcesPageView.as_view(), name="free_resources"),
    # path("startup/", views.StartupPageView.as_view(), name="startup"),
    path("contactus/", views.PublicPageViewSet.as_view({'get': 'contact', 'post': 'contact'}), name="contactus"),
]
