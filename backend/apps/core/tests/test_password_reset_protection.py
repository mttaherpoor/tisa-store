from django.contrib.auth import get_user_model
from django.core import mail
from django.db import close_old_connections
from django.test import Client, TestCase, TransactionTestCase, override_settings, skipUnlessDBFeature
from django.utils import timezone

from concurrent.futures import ThreadPoolExecutor
from smtplib import SMTPException
from threading import Barrier
from unittest.mock import patch

from apps.core.models import PasswordResetWindow

API = '/api/v1/auth/browser/v1/'
HTML_RESET = '/api/v1/site/accounts/password/reset/'
RECIPIENT = 'reset-protection@example.test'


def create_account(email):
    return get_user_model().objects.create_user(username=email, email=email)


def request_reset(email, *, legacy=False, ip='192.0.2.1'):
    client = Client(enforce_csrf_checks=True)
    client.get(API + 'config')
    headers = {'HTTP_X_CSRFTOKEN': client.cookies['csrftoken'].value, 'REMOTE_ADDR': ip}
    if legacy:
        return client.post(HTML_RESET, {'email': email}, **headers)
    return client.post(API + 'auth/password/request', {'email': email}, content_type='application/json', **headers)


@override_settings(ACCOUNT_RATE_LIMITS={'reset_password': None})
class PasswordResetProtectionTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        create_account(RECIPIENT)

    def test_limit_is_shared_across_routes_sessions_ips_and_email_case(self):
        self.assertEqual(request_reset(RECIPIENT, legacy=True).status_code, 302)
        self.assertEqual(request_reset(RECIPIENT.upper(), ip='192.0.2.2').status_code, 200)
        self.assertEqual(request_reset(RECIPIENT, legacy=True, ip='192.0.2.3').status_code, 302)
        self.assertEqual(len(mail.outbox), 1)

    def test_unknown_and_limited_requests_get_the_same_public_response(self):
        accepted = request_reset(RECIPIENT)
        unknown = request_reset('unknown@example.test')
        suppressed = request_reset(RECIPIENT)
        for response in (unknown, suppressed):
            self.assertEqual(response.status_code, accepted.status_code)
            self.assertEqual(response.json(), accepted.json())
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(PasswordResetWindow.objects.count(), 2)

    def test_can_request_another_link_after_the_cooldown(self):
        self.assertEqual(request_reset(RECIPIENT).status_code, 200)
        PasswordResetWindow.objects.exclude(key='global').update(expires_at=timezone.now())
        self.assertEqual(request_reset(RECIPIENT).status_code, 200)
        self.assertEqual(len(mail.outbox), 2)

    @patch('apps.core.auth_adapter.GLOBAL_LIMIT', 1)
    def test_global_budget_limits_requests_for_different_registered_addresses(self):
        other = 'reset-other@example.test'
        create_account(other)
        self.assertEqual(request_reset(RECIPIENT).status_code, 200)
        self.assertEqual(request_reset(other, ip='192.0.2.2').status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        PasswordResetWindow.objects.filter(key='global').update(expires_at=timezone.now())
        self.assertEqual(request_reset(other).status_code, 200)
        self.assertEqual(len(mail.outbox), 2)

    @patch('allauth.account.adapter.DefaultAccountAdapter.send_password_reset_mail', side_effect=SMTPException)
    def test_failed_delivery_does_not_trigger_repeated_sends_or_reveal_the_account(self, send):
        failed = request_reset(RECIPIENT)
        unknown = request_reset('unknown@example.test')
        self.assertEqual(failed.status_code, 200)
        self.assertEqual(failed.json(), unknown.json())
        self.assertEqual(request_reset(RECIPIENT).status_code, 200)
        send.assert_called_once()


@override_settings(ACCOUNT_RATE_LIMITS={'reset_password': None})
class PasswordResetConcurrencyTests(TransactionTestCase):
    @skipUnlessDBFeature('has_select_for_update')
    def test_simultaneous_requests_send_one_message(self):
        create_account(RECIPIENT)
        barrier = Barrier(4, timeout=10)

        def request_from_connection(index):
            close_old_connections()
            try:
                barrier.wait()
                return request_reset(RECIPIENT, ip=f'192.0.2.{index}').status_code
            finally:
                close_old_connections()

        with ThreadPoolExecutor(max_workers=4) as pool:
            self.assertEqual(list(pool.map(request_from_connection, range(1, 5))), [200] * 4)
        self.assertEqual(len(mail.outbox), 1)
