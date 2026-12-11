from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from django.middleware.csrf import get_token
from django.shortcuts import render
from django.utils.decorators import method_decorator
from django.utils.translation import gettext as _
from django.views.decorators.csrf import csrf_protect

from typing import ClassVar

from apps.products.models import Product

from .cart import Cart
from .serializers import CartSerializer, CartWriteSerializer


@method_decorator(csrf_protect, name='dispatch')
class CartPageViewSet(viewsets.ViewSet):
    schema = None
    throttle_classes: ClassVar = []
    permission_classes: ClassVar = [AllowAny]

    def list(self, request):
        return render(request, "react_page.html", {
            "react_page": "cart",
            "react_page_title": _("Shopping Cart"),
        })

@method_decorator(csrf_protect, name='dispatch')
class CartViewSet(viewsets.GenericViewSet):
    permission_classes: ClassVar = [AllowAny]
    queryset = Product.objects.none()
    serializer_class = CartSerializer

    def snapshot(self, request):
        get_token(request)
        cart = Cart(request)
        products = Product.objects.filter(pk__in=cart.cart.keys(), active=True).select_related('category')
        items = [{'product': p, 'quantity': cart.cart[str(p.pk)]['quantity'],
                  'total_price': p.price * cart.cart[str(p.pk)]['quantity']} for p in products]
        return Response(CartSerializer({'items': items, 'count': sum(i['quantity'] for i in items),
                                      'total_price': sum(i['total_price'] for i in items)}, context={'request': request}).data)

    def list(self, request):
        return self.snapshot(request)

    @extend_schema(request=CartWriteSerializer, responses=CartSerializer)
    def create(self, request):
        data = CartWriteSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        Cart(request).add(data.validated_data['product_id'], data.validated_data['quantity'], replace_current_quantity=True)
        return self.snapshot(request)

    @extend_schema(responses={200: CartSerializer})
    def destroy(self, request, pk=None):
        cart = Cart(request)
        cart.cart.pop(str(pk), None)
        cart.save()
        return self.snapshot(request)

    @action(detail=False, methods=['delete'])
    def clear(self, request):
        Cart(request).clear()
        return self.snapshot(request)
