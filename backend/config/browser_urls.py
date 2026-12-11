"""Public storefront routes and browser integrations."""
from django.urls import include, path, re_path
from apps.pages.views import PublicPageViewSet

from apps.core.auth_views import (
    ReactConfirmEmailView,
    ReactLoginView,
    ReactLogoutView,
    ReactPasswordResetDoneView,
    ReactPasswordResetFromKeyDoneView,
    ReactPasswordResetFromKeyView,
    ReactPasswordResetView,
    ReactSignupView,
    ReactVerificationSentView,
)

urlpatterns = [
    path('accounts/login/', ReactLoginView.as_view(), name='account_login'),
    path('accounts/logout/', ReactLogoutView.as_view(), name='account_logout'),
    path('accounts/signup/', ReactSignupView.as_view(), name='account_signup'),
    path('accounts/password/reset/', ReactPasswordResetView.as_view(), name='account_reset_password'),
    path('accounts/password/reset/done/', ReactPasswordResetDoneView.as_view(), name='account_reset_password_done'),
    path('accounts/password/reset/key/done/', ReactPasswordResetFromKeyDoneView.as_view(), name='account_reset_password_from_key_done'),
    re_path(r'^accounts/password/reset/key/(?P<uidb36>[0-9A-Za-z]+)-(?P<key>.+)/$', ReactPasswordResetFromKeyView.as_view(), name='account_reset_password_from_key'),
    path('accounts/confirm-email/', ReactVerificationSentView.as_view(), name='account_email_verification_sent'),
    re_path(r'^accounts/confirm-email/(?P<key>[-:\w]+)/$', ReactConfirmEmailView.as_view(), name='account_confirm_email'),
    path('accounts/', include('allauth.urls')),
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
