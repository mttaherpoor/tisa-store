from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase

from io import StringIO
from unittest.mock import patch

from apps.orders.models import Order
from apps.payment.models import PaymentAttempt, PaymentReconciliation
from apps.payment.reconciliation import ReconciliationError, reconcile_attempt


class PaymentReconciliationTests(TestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(username='operator-test', email='operator@example.com')
        self.order = Order.objects.create(user=user, first_name='A', last_name='B', phone_number='1')
        self.attempt = PaymentAttempt.objects.create(order=self.order, status='verifying', authority='authority', amount=1000, sandbox=True)

    @patch('apps.payment.services.requests.post')
    def test_release_verification_records_evidence_without_gateway_request(self, post):
        reconcile_attempt(self.attempt.pk, action='retry-verification', operator='support', evidence='Confirmed worker stopped and gateway status checked')
        self.attempt.refresh_from_db()
        self.assertEqual(self.attempt.status, 'verify_unknown')
        event = PaymentReconciliation.objects.get(attempt=self.attempt)
        self.assertEqual((event.previous_status, event.new_status, event.operator), ('verifying', 'verify_unknown', 'support'))
        post.assert_not_called()

    def test_insufficient_evidence_and_unconfirmed_command_change_nothing(self):
        with self.assertRaises(ReconciliationError):
            reconcile_attempt(self.attempt.pk, action='retry-verification', operator='support', evidence='short')
        with self.assertRaises(CommandError):
            call_command('reconcile_payment', self.attempt.pk, action='retry-verification', operator='support', evidence='Confirmed worker stopped and gateway status checked')
        self.attempt.refresh_from_db()
        self.assertEqual(self.attempt.status, 'verifying')
        self.assertFalse(PaymentReconciliation.objects.exists())

    def test_unknown_request_can_only_be_closed_with_investigation(self):
        self.attempt.status = 'unknown'
        self.attempt.authority = None
        self.attempt.save()
        call_command('reconcile_payment', self.attempt.pk, action='request-not-created', operator='support', evidence='Gateway confirmed that no request was created', confirm_investigation=True, stdout=StringIO())
        self.attempt.refresh_from_db()
        self.assertEqual(self.attempt.status, 'failed')
        self.assertEqual(PaymentReconciliation.objects.count(), 1)

    def test_paid_or_flagged_order_cannot_be_reconciled_by_simple_action(self):
        self.order.payment_review_required = True
        self.order.save()
        with self.assertRaises(ReconciliationError):
            reconcile_attempt(self.attempt.pk, action='retry-verification', operator='support', evidence='Confirmed worker stopped and gateway status checked')
        self.attempt.refresh_from_db()
        self.assertEqual(self.attempt.status, 'verifying')
        self.assertFalse(PaymentReconciliation.objects.exists())

    def test_inspection_is_read_only(self):
        output = StringIO()
        call_command('reconcile_payment', self.attempt.pk, stdout=output)
        self.assertIn('status=verifying', output.getvalue())
        self.assertFalse(PaymentReconciliation.objects.exists())


class PaymentMigrationPreflightTests(TestCase):
    def test_preflight_succeeds_without_mutating_data(self):
        output = StringIO()
        call_command('payment_migration_preflight', stdout=output)
        self.assertIn('duplicate_slug_groups: 0', output.getvalue())
        self.assertIn('Preflight passed', output.getvalue())

    def test_preflight_blocks_unclassified_legacy_authority(self):
        user = get_user_model().objects.create_user(username='preflight', email='preflight@example.com')
        Order.objects.create(user=user, first_name='A', last_name='B', phone_number='1', zarinpal_authority='ambiguous')
        output = StringIO()
        with self.assertRaises(CommandError):
            call_command('payment_migration_preflight', stdout=output)
        self.assertIn('unclassified_authorities: 1', output.getvalue())
        self.assertEqual(Order.objects.get().zarinpal_authority, 'ambiguous')
