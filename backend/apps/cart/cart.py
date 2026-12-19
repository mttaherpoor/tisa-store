from django.contrib import messages
from django.utils.translation import gettext as _

from apps.products.models import Product


class Cart:
    def __init__(self, request):
        """
        Initialize the cart
        """
        self.request = request

        self.session = request.session

        cart = self.session.get('cart')

        if not cart:
            cart = self.session['cart'] = {}

        self.cart = cart

    def normalize_quantities(self):
        for item in self.cart.values():
            quantity = item.get('quantity') if isinstance(item, dict) else None
            if type(quantity) is int and 1 < quantity <= 30:
                item['quantity'] = 1
                self.save()

    def add(self, product):
        self.cart[str(product.id)] = {'quantity': 1}

        messages.success(self.request, _('Product successfully added to cart'))

        self.save()

    def remove(self, product):
        """
        Remove a product from the cart
        """
        product_id = str(product.id)

        if product_id in self.cart:
            del self.cart[product_id]
            messages.success(self.request, _('Product successfully removed from cart'))
            self.save()

    def save(self):
        """
        Mark session as modified to save changes
        """
        self.session.modified = True

    def __iter__(self):
        product_ids = self.cart.keys()
        products = Product.objects.filter(id__in=product_ids)

        for product in products:
            item = self.cart[str(product.id)].copy()
            item['product_obj'] = product
            item['total_price'] = item['product_obj'].final_price * item['quantity']
            yield item

    def __len__(self):
        return len(self.cart)

    def clear(self):
        del self.session['cart']
        self.save()

    def get_total_price(self):
        products = Product.objects.filter(id__in=self.cart.keys())
        return sum(
            self.cart[str(product.id)]['quantity'] * product.final_price
            for product in products
        )

    def is_empty(self):
        return not self.cart
