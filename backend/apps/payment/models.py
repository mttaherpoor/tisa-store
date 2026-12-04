from django.db import models
from django.db.models import Q

from typing import ClassVar


class PaymentAttempt(models.Model):
    class Status(models.TextChoices):
        REQUESTING = 'requesting'
        UNKNOWN = 'unknown'
        READY = 'ready'
        VERIFYING = 'verifying'
        VERIFY_UNKNOWN = 'verify_unknown'
        CANCELLED = 'cancelled'
        FAILED = 'failed'
        PAID = 'paid'

    order = models.ForeignKey('orders.Order', on_delete=models.PROTECT, related_name='payment_attempts')
    status = models.CharField(max_length=20, choices=Status.choices)
    authority = models.CharField(max_length=255, null=True, blank=True, unique=True)
    amount = models.PositiveBigIntegerField()
    sandbox = models.BooleanField()
    ref_id = models.CharField(max_length=150, blank=True)
    gateway_data = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints: ClassVar = [
            models.UniqueConstraint(fields=['order'], condition=Q(status__in=['requesting', 'unknown', 'ready', 'verifying', 'verify_unknown']), name='one_active_payment_attempt_per_order'),
        ]


class PaymentReconciliation(models.Model):
    attempt = models.ForeignKey(PaymentAttempt, on_delete=models.PROTECT, related_name='reconciliations')
    action = models.CharField(max_length=32)
    operator = models.CharField(max_length=150)
    evidence = models.TextField()
    previous_status = models.CharField(max_length=20)
    new_status = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)
