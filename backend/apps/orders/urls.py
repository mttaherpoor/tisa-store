from django.urls import path

from .views import CheckoutPageViewSet

urlpatterns = [
    path('create/', CheckoutPageViewSet.as_view({'get': 'checkout'}), name='order_create'),
]
