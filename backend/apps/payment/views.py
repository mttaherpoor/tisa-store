from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from django.conf import settings
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import HttpRequest
from django.shortcuts import get_object_or_404, redirect
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect

import json
import logging
from typing import ClassVar

import requests

from apps.cart.cart import Cart
from apps.orders.models import Order

from .models import PaymentAttempt

logger = logging.getLogger(__name__)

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


@method_decorator(csrf_protect, name='dispatch')
class PaymentViewSet(viewsets.ViewSet):
    schema = None
    permission_classes: ClassVar = [AllowAny]
    throttle_classes: ClassVar = []

    @method_decorator(login_required)
    def process(self, request: HttpRequest):
        order_id = request.session.get("order_id")
        order = get_object_or_404(
            Order,
            id=order_id,
            user=request.user,
            is_paid=False,
        )

        from apps.orders.services import OrderConflict

        from .services import GatewayUnavailable, start_payment
        try:
            return redirect(start_payment(request, order.pk))
        except (GatewayUnavailable, OrderConflict) as exc:
            messages.error(request, str(exc.detail))
            return redirect('order_create')


    def callback(self, request: HttpRequest):
        payment_authority = request.GET.get("Authority")
        payment_status = request.GET.get("Status")

        if not payment_authority:
            messages.error(request, "اطلاعات بازگشت از درگاه کامل نیست.")
            return redirect("home")

        attempt = get_object_or_404(PaymentAttempt, authority=payment_authority)
        with transaction.atomic():
            order = Order.objects.select_for_update().get(pk=attempt.order_id)
            attempt = PaymentAttempt.objects.select_for_update().get(pk=attempt.pk)
            if order.is_paid:
                if attempt.status == 'paid':
                    _finish_paid_order_session(request, order)
                    messages.info(request, "این تراکنش قبلاً با موفقیت ثبت شده است.")
                else:
                    if payment_status == 'OK' and not order.payment_review_required:
                        order.payment_review_required = True
                        order.save(update_fields=['payment_review_required', 'datetime_modified'])
                    logger.warning("Callback for unpaid attempt %s on paid order %s requires reconciliation", attempt.pk, order.pk)
                    messages.error(request, "وضعیت این تراکنش نیاز به بررسی پشتیبانی دارد.")
                return redirect("home")
            if payment_status == "NOK":
                if attempt.status == 'ready':
                    attempt.status = 'cancelled'
                    attempt.save(update_fields=['status', 'updated_at'])
                messages.error(request, "تراکنش ناموفق بود!")
                return redirect("home")
            if payment_status != "OK":
                messages.error(request, "وضعیت بازگشت از درگاه معتبر نیست.")
                return redirect("home")
            if attempt.status == 'cancelled':
                active = order.payment_attempts.exclude(pk=attempt.pk).filter(
                    status__in=['requesting', 'unknown', 'ready', 'verifying', 'verify_unknown'],
                ).exists()
                if active:
                    order.payment_review_required = True
                    order.save(update_fields=['payment_review_required', 'datetime_modified'])
                    logger.warning("Late callback for cancelled attempt %s on order %s with another active attempt", attempt.pk, order.pk)
                    messages.error(request, "وضعیت این تراکنش نیاز به بررسی پشتیبانی دارد.")
                    return redirect("home")
            if attempt.status == 'verifying':
                messages.info(request, "تأیید پرداخت در حال انجام است.")
                return redirect("home")
            if attempt.status not in ('ready', 'verify_unknown', 'cancelled'):
                messages.error(request, "وضعیت پرداخت نیاز به بررسی دارد.")
                return redirect("home")
            attempt.status = 'verifying'
            attempt.save(update_fields=['status', 'updated_at'])

        method = 'sandbox' if attempt.sandbox else 'payment'
        request_data = {
            "merchant_id": settings.ZARINPAL_MERCHANT_ID,
            "amount": attempt.amount,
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
            PaymentAttempt.objects.filter(pk=attempt.pk, status='verifying').update(status='verify_unknown')
            logger.exception("Zarinpal verification failed for order %s", order.id)
            messages.error(request, "تأیید پرداخت ممکن نشد. لطفاً با پشتیبانی تماس بگیرید.")
            return redirect("home")

        data = payload.get("data")
        errors = payload.get("errors")
        # Zarinpal documents these as an invalid or unknown authority.
        if isinstance(errors, dict) and errors.get('code') in (-54, -55):
            PaymentAttempt.objects.filter(pk=attempt.pk, status='verifying').update(status='failed')
            messages.error(request, "شناسه پرداخت معتبر نیست؛ می‌توانید پرداخت تازه‌ای آغاز کنید.")
            return redirect("home")
        if not isinstance(data, dict):
            PaymentAttempt.objects.filter(pk=attempt.pk, status='verifying').update(status='verify_unknown')
            logger.warning(
                "Zarinpal returned invalid verification data for order %s: %s",
                order.id,
                payload.get("errors"),
            )
            messages.error(request, "پاسخ درگاه پرداخت معتبر نبود.")
            return redirect("home")

        payment_code = data.get("code")
        reference = data.get("ref_id")
        reference_text = str(reference)
        valid_reference = (
            isinstance(reference, (str, int))
            and not isinstance(reference, bool)
            and reference_text.isascii()
            and reference_text.isdigit()
            and len(reference_text) <= 150
            and int(reference_text) > 0
        )
        if payment_code not in (100, 101) or not valid_reference:
            PaymentAttempt.objects.filter(pk=attempt.pk, status='verifying').update(status='verify_unknown')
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
            locked_attempt = PaymentAttempt.objects.select_for_update().get(pk=attempt.pk)
            if not locked_order.is_paid:
                locked_attempt.status = 'paid'
                locked_attempt.ref_id = reference_text
                locked_attempt.gateway_data = json.dumps(data, ensure_ascii=False)
                locked_attempt.save(update_fields=['status', 'ref_id', 'gateway_data', 'updated_at'])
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
