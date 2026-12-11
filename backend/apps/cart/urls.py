from django.urls import path

from . import views

app_name = 'cart'

urlpatterns = [
    path('', views.CartPageViewSet.as_view({'get': 'list'}), name='cart_detail'),
]
