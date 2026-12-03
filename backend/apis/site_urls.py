"""Browser-facing routes retained during the React migration."""
from django.urls import include, path

urlpatterns = [
    path('i18n/', include('django.conf.urls.i18n')),
    path('accounts/', include('allauth.urls')),
    path('', include('pages.urls')),
    path('accounts/', include('core.urls')),
    path('products/', include('products.urls')),
    path('cart/', include('cart.urls')),
    path('order/', include('orders.urls')),
    path('payment/', include('payment.urls')),
    path('blog/', include('blog.urls')),
    path('learning/', include('learning.urls')),
    path('ckeditor5/', include('django_ckeditor_5.urls')),
    path('rosetta/', include('rosetta.urls')),
]
