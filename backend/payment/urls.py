from django.conf import settings
from django.urls import path

from . import views

app_name='payment'


urlpatterns = [
    path('process/', views.PaymentViewSet.as_view({'get': 'process', 'post': 'process'}), name='payment_process'),
    path('callback/', views.PaymentViewSet.as_view({'get': 'callback', 'post': 'callback'}), name='payment_callback'),
]
