from django.conf import settings

from apps.cart.cart import Cart

METHOD = ["sandbox", "payment"]
ZARINPAL_TIMEOUT_SECONDS = 10


def _zarinpal_method():
    sandbox = settings.ZARINPAL_SANDBOX
    return METHOD[0] if (settings.DEBUG if sandbox is None else sandbox) else METHOD[1]


def _zarinpal_headers():
    return {
        "accept": "application/json",
        "content-type": "application/json",
    }


def _read_zarinpal_response(response):
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, dict):
        raise ValueError("Zarinpal returned a non-object response")
    return payload


def _finish_paid_order_session(request, order):
    if request.session.get("order_id") != order.id:
        return

    cart = Cart(request)
    for item in order.items.all():
        key = str(item.product_id)
        if key in cart.cart:
            remaining = cart.cart[key]['quantity'] - item.quantity
            if remaining > 0:
                cart.cart[key]['quantity'] = remaining
            else:
                cart.cart.pop(key)
    cart.save()
    request.session.pop('order_id', None)
