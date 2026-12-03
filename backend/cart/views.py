from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from django.contrib import messages
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404, redirect, render
from django.utils.decorators import method_decorator
from django.utils.translation import gettext as _
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_POST

from products.models import Product

from .cart import Cart
from .forms import AddToCartProductForm
from .serializers import CartSerializer, CartWriteSerializer


def cart_detail_view(request):
    cart = Cart(request)

    for item in cart:
        item['product_update_quantity_form'] = AddToCartProductForm(initial={
            'quantity': item['quantity'],
            'inplace': True,
        })

    return render(request, 'cart/cart_detail.html', {
        'cart': cart,
    })


@require_POST
def add_to_cart_view(request, product_id):
    cart = Cart(request)

    product = get_object_or_404(Product, id=product_id)
    form = AddToCartProductForm(request.POST)

    if form.is_valid():
        cleaned_data = form.cleaned_data
        quantity = cleaned_data['quantity']
        cart.add(product, quantity, replace_current_quantity=cleaned_data['inplace'])

    return redirect(request.META.get('HTTP_REFERER', '/'))
    return redirect('product-list')
    return redirect('cart:cart_detail')

@require_POST
def remove_from_cart(request, product_id):
    cart = Cart(request)

    product = get_object_or_404(Product, id=product_id)

    cart.remove(product)

    return redirect('cart:cart_detail')

@require_POST
def clear_cart(request):
    cart = Cart(request)

    if len(cart):
        cart.clear()
        messages.success(request, _('All products successfully removed from your cart'))
    else:
        messages.warning(request, _('Your cart is already empty'))

    return redirect('product-list')




@method_decorator(csrf_protect, name='dispatch')
class CartViewSet(viewsets.GenericViewSet):
    permission_classes = [AllowAny]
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
