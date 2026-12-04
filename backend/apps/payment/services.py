from rest_framework.exceptions import APIException

from django.conf import settings
from django.db import transaction
from django.urls import reverse

import re

import requests

from apps.orders.models import Order
from apps.orders.services import OrderConflict

from .models import PaymentAttempt


class GatewayUnavailable(APIException):
    status_code = 502
    default_detail = 'ارتباط با درگاه برقرار نشد. وضعیت سفارش را بررسی کنید و در صورت نیاز با پشتیبانی تماس بگیرید.'
    default_code = 'gateway_unavailable'


def gateway_sandbox():
    return settings.DEBUG if settings.ZARINPAL_SANDBOX is None else settings.ZARINPAL_SANDBOX


def start_payment(request, order_id):
    with transaction.atomic():
        order = Order.objects.select_for_update().get(pk=order_id, user=request.user)
        if order.is_paid:
            raise OrderConflict('این سفارش قبلاً پرداخت شده است.')
        if order.payment_review_required:
            raise OrderConflict('وضعیت پرداخت نیاز به بررسی پشتیبانی دارد.')
        attempt = order.payment_attempts.filter(status__in=['requesting', 'unknown', 'ready', 'verifying', 'verify_unknown']).first()
        if attempt:
            if attempt.status != PaymentAttempt.Status.READY:
                raise OrderConflict('وضعیت پرداخت در حال بررسی است؛ لطفاً با پشتیبانی تماس بگیرید.')
            method = 'sandbox' if attempt.sandbox else 'payment'
            request.session['order_id'] = order.pk
            return f'https://{method}.zarinpal.com/pg/StartPay/{attempt.authority}'
        amount = order.get_total_price() * 10
        if amount <= 0:
            raise GatewayUnavailable('مبلغ سفارش معتبر نیست.')
        attempt = PaymentAttempt.objects.create(order=order, status='requesting', amount=amount, sandbox=gateway_sandbox())

    method = 'sandbox' if attempt.sandbox else 'payment'
    try:
        response = requests.post(
            f'https://{method}.zarinpal.com/pg/v4/payment/request.json',
            json={'merchant_id': settings.ZARINPAL_MERCHANT_ID, 'amount': amount,
                  'description': f'Order #{order.pk}',
                  'callback_url': request.build_absolute_uri(reverse('payment:payment_callback'))},
            headers={'accept': 'application/json', 'content-type': 'application/json'}, timeout=10,
        )
        response.raise_for_status()
        payload = response.json()
        data = payload.get('data') if isinstance(payload, dict) else None
        authority = data.get('authority') if isinstance(data, dict) else None
        errors = payload.get('errors') if isinstance(payload, dict) else None
        if isinstance(errors, dict) and type(errors.get('code')) is int and errors['code'] < 0:
            PaymentAttempt.objects.filter(pk=attempt.pk, status='requesting').update(status='failed')
            raise GatewayUnavailable('درگاه درخواست پرداخت را رد کرد؛ دوباره تلاش کنید.')
        if not isinstance(data, dict) or data.get('code') != 100 or not isinstance(authority, str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,255}', authority):
            raise ValueError('Invalid gateway response')
    except (requests.RequestException, ValueError, TypeError) as exc:
        PaymentAttempt.objects.filter(pk=attempt.pk, status='requesting').update(status='unknown')
        raise GatewayUnavailable() from exc
    with transaction.atomic():
        order = Order.objects.select_for_update().get(pk=order.pk)
        attempt = PaymentAttempt.objects.select_for_update().get(pk=attempt.pk)
        attempt.authority = authority
        attempt.status = 'ready'
        attempt.save(update_fields=['authority', 'status', 'updated_at'])
        order.zarinpal_authority = authority
        order.save(update_fields=['zarinpal_authority', 'datetime_modified'])
    request.session['order_id'] = order.pk
    return f'https://{method}.zarinpal.com/pg/StartPay/{authority}'
