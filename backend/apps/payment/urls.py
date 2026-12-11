from django.urls import path

from . import views

app_name='payment'


urlpatterns = [
    path('callback/', views.PaymentViewSet.as_view({'get': 'callback', 'post': 'callback'}), name='payment_callback'),
]
