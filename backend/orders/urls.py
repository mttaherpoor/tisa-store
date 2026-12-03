from django.urls import path

from .views import CheckoutPageViewSet

urlpatterns = [
    path('create/', CheckoutPageViewSet.as_view({'get': 'checkout', 'post': 'checkout'}), name='order_create'),
]
