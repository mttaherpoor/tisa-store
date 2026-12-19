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
            products = available_products(quantities)
            order = record_order(request.user, products, data)
    except IntegrityError:
        existing = existing_order()
        if existing:
            request.session['order_id'] = existing.pk
            return existing, False
        raise
    if order.is_paid:
        session_cart.clear()
    else:
        request.session['order_id'] = order.pk
    return order, True


def available_products(ids):
    products = list(Product.objects.select_for_update().filter(
        pk__in=ids, active=True, inventory__gt=0,
    ).order_by('pk'))
    if len(products) != len(ids):
        raise ValidationError('برخی دوره‌ها دیگر قابل خرید نیستند.')
    return products


def record_order(user, products, data):
    order = Order.objects.create(user=user, is_paid=all(p.final_price == 0 for p in products), **data)
    OrderItem.objects.bulk_create([
        OrderItem(order=order, product=p, price=p.final_price, product_title=p.title, product_slug=p.slug)
        for p in products
    ])
    return order


@transaction.atomic
def enroll_free(request, product_ids):
    user = request.user
    ids = set(product_ids)
    products = available_products(ids)
    if any(p.final_price != 0 for p in products):
        raise ValidationError('این دوره رایگان نیست. قیمت را دوباره بررسی کنید.')
    owned = set(OrderItem.objects.filter(
        order__user=user, order__is_paid=True, product_id__in=ids,
    ).values_list('product_id', flat=True))
    new_products = [p for p in products if p.pk not in owned]
    if new_products:
        record_order(user, new_products, {
            'first_name': user.first_name[:100], 'last_name': user.last_name[:100], 'phone_number': user.mobile,
        })
    cart = Cart(request)
    for pk in ids:
        cart.cart.pop(str(pk), None)
    cart.save()
