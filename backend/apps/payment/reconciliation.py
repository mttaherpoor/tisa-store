from django.db import transaction

from apps.orders.models import Order

from .models import PaymentAttempt, PaymentReconciliation


class ReconciliationError(ValueError):
    pass


def reconcile_attempt(attempt_id, *, action, operator, evidence):
    operator = operator.strip()
    evidence = evidence.strip()

    if not operator or len(operator) > 150 or len(evidence) < 20:
        raise ReconciliationError('Operator and detailed evidence (at least 20 characters) are required.')

    with transaction.atomic():
        attempt = PaymentAttempt.objects.get(pk=attempt_id)
        order = Order.objects.select_for_update().get(pk=attempt.order_id)
        attempt = PaymentAttempt.objects.select_for_update().get(pk=attempt_id)
        before = attempt.status

        if order.is_paid or order.payment_review_required:
            raise ReconciliationError('Paid or flagged orders require a separate financial investigation.')
        if action == 'retry-verification':
            if before != PaymentAttempt.Status.VERIFYING or not attempt.authority:
                raise ReconciliationError('Only a verifying attempt with an authority can be released.')
            attempt.status = PaymentAttempt.Status.VERIFY_UNKNOWN
        elif action == 'request-not-created':
            if before != PaymentAttempt.Status.UNKNOWN or attempt.authority:
                raise ReconciliationError('Only an unknown request without authority can be closed.')
            attempt.status = PaymentAttempt.Status.FAILED
        else:
            raise ReconciliationError('Unsupported reconciliation action.')
        attempt.save(update_fields=['status', 'updated_at'])
        PaymentReconciliation.objects.create(attempt=attempt, action=action, operator=operator,
                                             evidence=evidence, previous_status=before, new_status=attempt.status)
        return attempt
