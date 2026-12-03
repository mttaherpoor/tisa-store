"""Browser-facing routes retained during the React migration."""
from django.urls import include, path

urlpatterns = [
    path('i18n/', include('django.conf.urls.i18n')),
    path('accounts/', include('allauth.urls')),
    path('', include('apps.pages.urls')),
    path('accounts/', include('apps.core.urls')),
    path('products/', include('apps.products.urls')),
    path('cart/', include('apps.cart.urls')),
    path('order/', include('apps.orders.urls')),
    path('payment/', include('apps.payment.urls')),
    path('blog/', include('apps.blog.urls')),
    path('learning/', include('apps.learning.urls')),
    path('ckeditor5/', include('django_ckeditor_5.urls')),
    path('rosetta/', include('rosetta.urls')),
]
