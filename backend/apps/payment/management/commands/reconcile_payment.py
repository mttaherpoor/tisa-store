from django.core.management.base import BaseCommand, CommandError

from apps.payment.models import PaymentAttempt
from apps.payment.reconciliation import ReconciliationError, reconcile_attempt


class Command(BaseCommand):
    help = 'Inspect a payment attempt or record a manually verified reconciliation decision.'

    def add_arguments(self, parser):
        parser.add_argument('attempt_id', type=int)
        parser.add_argument('--action', choices=['retry-verification', 'request-not-created'])
        parser.add_argument('--operator')
        parser.add_argument('--evidence')
        parser.add_argument('--confirm-investigation', action='store_true')

    def handle(self, *args, **options):
        attempt = PaymentAttempt.objects.select_related('order').filter(pk=options['attempt_id']).first()
        if attempt is None:
            raise CommandError('Attempt not found.')
        if not options['action']:
            self.stdout.write(f'order={attempt.order_id} attempt={attempt.pk} status={attempt.status} authority={attempt.authority or "-"} sandbox={attempt.sandbox} amount={attempt.amount} review={attempt.order.payment_review_required}')
            return
        if not options['confirm_investigation'] or not options['operator'] or not options['evidence']:
            raise CommandError('Provide --operator, --evidence and --confirm-investigation after checking the gateway and ensuring no worker is still running.')
        try:
            attempt = reconcile_attempt(attempt.pk, action=options['action'], operator=options['operator'], evidence=options['evidence'])
        except ReconciliationError as exc:
            raise CommandError(str(exc)) from exc
        self.stdout.write(f'Attempt {attempt.pk}: {attempt.status}; decision recorded. No gateway request was sent.')
