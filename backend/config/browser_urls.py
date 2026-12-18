"""Public storefront routes and browser integrations."""
from django.urls import include, path, re_path
from apps.pages.views import PublicPageViewSet

from apps.core.auth_views import login_page, logout_page, webhook

urlpatterns = [
    path('accounts/login/', login_page, name='account_login'),
    path('accounts/logout/', logout_page, name='account_logout'),
    path('telegram/webhook/', webhook, name='telegram_webhook'),
    path('', include('apps.pages.urls')),
    path('accounts/', include('apps.core.urls')),
    path('courses/', PublicPageViewSet.as_view({'get': 'courses'}), name='product-list'),
    re_path(r'^courses/(?P<slug>[-\w\u0600-\u06FF]+)/$', PublicPageViewSet.as_view({'get': 'course'}), name='product-detail'),
    path('order/', include('apps.orders.urls')),
    path('blog/', include('apps.blog.urls')),
    path('learning/', include('apps.learning.urls')),
    path('cart/', include('apps.cart.urls')),
    path('i18n/', include('django.conf.urls.i18n')),
    path('payment/', include('apps.payment.urls')),
    path('ckeditor5/', include('django_ckeditor_5.urls')),
    path('rosetta/', include('rosetta.urls')),
]
