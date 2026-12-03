from django.urls import path

from . import views

app_name = 'cart'

urlpatterns = [
    path('', views.CartPageViewSet.as_view({'get': 'list'}), name='cart_detail'),
    path('add/<int:product_id>/', views.CartPageViewSet.as_view({'post': 'add'}), name='cart_add'),
    path('remove/<int:product_id>/', views.CartPageViewSet.as_view({'post': 'remove'}), name='cart_remove'),
    path('clear/', views.CartPageViewSet.as_view({'post': 'clear'}), name='cart_clear'),
    # path('sidebar/', views.cart_sidebar_view, name='cart_sidebar'),    
]
