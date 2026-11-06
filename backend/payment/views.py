import json
import logging

import requests
from django.conf import settings
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import HttpRequest
from django.shortcuts import get_object_or_404, redirect, reverse

from cart.cart import Cart
from orders.models import Order


logger = logging.getLogger(__name__)

METHOD = ["sandbox", "payment"]
ZARINPAL_TIMEOUT_SECONDS = 10


def _zarinpal_method():
    return METHOD[0] if settings.DEBUG else METHOD[1]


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
    if len(cart):
        cart.clear()
    request.session.pop("order_id", None)


@login_required
def payment_process(request: HttpRequest):
    order_id = request.session.get("order_id")
    order = get_object_or_404(
        Order,
        id=order_id,
        user=request.user,
        is_paid=False,
    )

    method = _zarinpal_method()
    rial_total_price = order.get_total_price() * 10
    request_data = {
        "merchant_id": settings.ZARINPAL_MERCHANT_ID,
        "amount": rial_total_price,
        "description": f"#{order.id}:{order.user.first_name} {order.user.last_name}",
        "callback_url": request.build_absolute_uri(
            reverse("payment:payment_callback")
        ),
    }

    try:
        response = requests.post(
            f"https://{method}.zarinpal.com/pg/v4/payment/request.json",
            json=request_data,
            headers=_zarinpal_headers(),
            timeout=ZARINPAL_TIMEOUT_SECONDS,
        )
        payload = _read_zarinpal_response(response)
    except (requests.RequestException, ValueError, TypeError):
        logger.exception("Zarinpal payment request failed for order %s", order.id)
        messages.error(request, "ارتباط با درگاه پرداخت برقرار نشد. دوباره تلاش کنید.")
        return redirect("order_create")

    data = payload.get("data")
    authority = data.get("authority") if isinstance(data, dict) else None
    if not authority:
        logger.warning(
            "Zarinpal rejected payment request for order %s: %s",
            order.id,
            payload.get("errors"),
        )
        messages.error(request, "درگاه پرداخت درخواست را نپذیرفت.")
        return redirect("order_create")

    order.zarinpal_authority = authority
    order.save(update_fields=["zarinpal_authority", "datetime_modified"])
    return redirect(f"https://{method}.zarinpal.com/pg/StartPay/{authority}")


def payment_callback_view(request: HttpRequest):
    payment_authority = request.GET.get("Authority")
    payment_status = request.GET.get("Status")

    if not payment_authority:
        messages.error(request, "اطلاعات بازگشت از درگاه کامل نیست.")
        return redirect("home")

    order = get_object_or_404(Order, zarinpal_authority=payment_authority)

    if order.is_paid:
        _finish_paid_order_session(request, order)
        messages.info(request, "این تراکنش قبلاً با موفقیت ثبت شده است.")
        return redirect("home")

    if payment_status != "OK":
        messages.error(request, "تراکنش ناموفق بود!")
        return redirect("home")

    method = _zarinpal_method()
    request_data = {
        "merchant_id": settings.ZARINPAL_MERCHANT_ID,
        "amount": order.get_total_price() * 10,
        "authority": payment_authority,
    }

    try:
        response = requests.post(
            f"https://{method}.zarinpal.com/pg/v4/payment/verify.json",
            json=request_data,
            headers=_zarinpal_headers(),
            timeout=ZARINPAL_TIMEOUT_SECONDS,
        )
        payload = _read_zarinpal_response(response)
    except (requests.RequestException, ValueError, TypeError):
        logger.exception("Zarinpal verification failed for order %s", order.id)
        messages.error(request, "تأیید پرداخت ممکن نشد. لطفاً با پشتیبانی تماس بگیرید.")
        return redirect("home")

    data = payload.get("data")
    if not isinstance(data, dict):
        logger.warning(
            "Zarinpal returned invalid verification data for order %s: %s",
            order.id,
            payload.get("errors"),
        )
        messages.error(request, "پاسخ درگاه پرداخت معتبر نبود.")
        return redirect("home")

    payment_code = data.get("code")
    if payment_code not in (100, 101):
        error = payload.get("errors") or data
        logger.warning(
            "Zarinpal rejected verification for order %s: %s",
            order.id,
            error,
        )
        messages.error(request, "تأیید تراکنش ناموفق بود.")
        return redirect("home")

    with transaction.atomic():
        locked_order = Order.objects.select_for_update().get(pk=order.pk)
        if not locked_order.is_paid:
            locked_order.is_paid = True
            locked_order.zarinpal_ref_id = str(data.get("ref_id", ""))
            locked_order.zarinpal_data = json.dumps(data, ensure_ascii=False)
            locked_order.save(
                update_fields=[
                    "is_paid",
                    "zarinpal_ref_id",
                    "zarinpal_data",
                    "datetime_modified",
                ]
            )

    _finish_paid_order_session(request, order)
    if payment_code == 101:
        messages.warning(request, "پرداخت قبلاً در درگاه ثبت شده بود و سفارش تأیید شد.")
    else:
        messages.success(request, "پرداخت شما با موفقیت انجام شد.")
    return redirect("home")
