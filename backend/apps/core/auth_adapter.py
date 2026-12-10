from django.db import transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac

from datetime import timedelta
import logging
from smtplib import SMTPException

from allauth.account.adapter import DefaultAccountAdapter

from .models import PasswordResetWindow

logger = logging.getLogger(__name__)

RECIPIENT_COOLDOWN = timedelta(minutes=15)
GLOBAL_WINDOW = timedelta(minutes=10)
GLOBAL_LIMIT = 60


@transaction.atomic
def reserve_password_reset(email: str) -> bool:
    """Reserve a send across workers before contacting SMTP."""
    windows = PasswordResetWindow.objects.select_for_update()
    global_window, _ = windows.get_or_create(
        key='global', defaults={'expires_at': timezone.now()},
    )
    now = timezone.now()
    if global_window.expires_at <= now:
        global_window.expires_at = now + GLOBAL_WINDOW
        global_window.attempts = 0
    elif global_window.attempts >= GLOBAL_LIMIT:
        return False

    key = salted_hmac('password-reset-recipient', email.strip().lower(), algorithm='sha256').hexdigest()
    recipient, _ = windows.get_or_create(key=key, defaults={'expires_at': now})
    if recipient.expires_at > now:
        return False

    recipient.expires_at = now + RECIPIENT_COOLDOWN
    recipient.save(update_fields=['expires_at'])
    global_window.attempts += 1
    global_window.save(update_fields=['expires_at', 'attempts'])
    return True


class StoreAccountAdapter(DefaultAccountAdapter):
    def send_password_reset_mail(self, user, email, context):
        if not reserve_password_reset(email):
            return
        try:
            super().send_password_reset_mail(user, email, context)
        except (SMTPException, OSError):
            # SMTP may already have accepted the message. Keep the reservation.
            logger.warning('Password reset email delivery failed.')
