from rest_framework.exceptions import APIException, ValidationError

from django.db import IntegrityError, transaction

from apps.cart.cart import Cart
from apps.products.models import Product

from .models import Order, OrderItem


class OrderConflict(APIException):
    status_code = 409
    default_detail = 'این درخواست قبلاً با اطلاعات متفاوت ثبت شده است.'
    default_code = 'order_conflict'


def create_checkout(request, data):
    key = data['checkout_key']

    def existing_order():
        existing = Order.objects.filter(checkout_key=key).first()
        if existing is None:
            return None
        if existing.user_id != request.user.pk or any(
            getattr(existing, field) != data.get(field, '')
            for field in ('first_name', 'last_name', 'phone_number', 'address', 'order_notes')
        ):
            raise OrderConflict()
        return existing

    existing = existing_order()
    if existing:
        request.session['order_id'] = existing.pk
        return existing, False
    session_cart = Cart(request)
    session_cart.normalize_quantities()
    cart = session_cart.cart
    if not cart:
        raise ValidationError('سبد خرید خالی است.')
    try:
        quantities = {int(pk): item['quantity'] for pk, item in cart.items()}
        if len(quantities) != len(cart) or any(type(q) is not int or q != 1 for q in quantities.values()):
            raise ValueError()
    except (ValueError, TypeError, KeyError, AttributeError):
        raise ValidationError('محتوای سبد معتبر نیست.') from None
    try:
        with transaction.atomic():
            products = list(Product.objects.select_for_update().filter(pk__in=quantities, active=True, inventory__gt=0).order_by("pk"))
            if len(products) != len(quantities):
                raise ValidationError('برخی دوره‌های سبد دیگر قابل خرید نیستند.')
            if any(product.price <= 0 for product in products):
                raise ValidationError('قیمت برخی دوره‌های سبد معتبر نیست.')
            order = Order.objects.create(user=request.user, **data)
            OrderItem.objects.bulk_create([
                OrderItem(order=order, product=p, quantity=quantities[p.pk], price=p.price, product_title=p.title, product_slug=p.slug)
                for p in products
            ])
    except IntegrityError:
        existing = existing_order()
        if existing:
            request.session['order_id'] = existing.pk
            return existing, False
        raise
    request.session['order_id'] = order.pk
    return order, True
