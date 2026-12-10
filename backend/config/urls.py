from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import IsAdminUser

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from apis.site_urls import browser_urlpatterns

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/schema', SpectacularAPIView.as_view(permission_classes=[IsAdminUser]), name='api-schema'),
    path('api/v1/docs', SpectacularSwaggerView.as_view(url_name='api-schema', permission_classes=[IsAdminUser]), name='api-docs'),
    path('api/v1/', include('apis.urls')),
    path('cart/', include('apps.cart.urls')),
    path('', include(browser_urlpatterns)),
    *static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT),
]
