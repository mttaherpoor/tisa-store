from django.contrib.auth import authenticate
from django.contrib.auth.hashers import check_password
from django.core.exceptions import ValidationError
from django.test import Client, TestCase, override_settings
from django.utils import timezone

from datetime import timedelta
from unittest.mock import patch

import requests

from apps.core.models import CustomUser, TelegramLink, TelegramLoginCode
from apps.core.validators import normalize_mobile


@override_settings(TELEGRAM_BOT_TOKEN='test-only', TELEGRAM_BOT_USERNAME='store_test_bot', TELEGRAM_WEBHOOK_SECRET='test-hook')
class TelegramTests(TestCase):
    mobile = '09123456789'
    root = '/api/v1/auth/telegram/'

    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.client.get('/accounts/login/')
        self.send = self.enterContext(patch('apps.core.telegram.requests.post'))
        self.send.return_value.status_code = 200
        self.send.return_value.json.return_value = {'ok': True}

    def post(self, path='', **params):
        return self.client.post(self.root + path, {'mobile': self.mobile, **params}, content_type='application/json',
                                HTTP_X_CSRFTOKEN=self.client.cookies['csrftoken'].value)

    def hook(self, secret=None, chat=123, **kwargs):
        message = {'chat': {'id': chat, 'type': 'private'}, 'from': {'id': chat}, **kwargs}
        return self.client.post('/telegram/webhook/', {'message': message}, content_type='application/json',
                                HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN='test-hook' if secret is None else secret)

    def linked(self):
        return CustomUser.objects.create_user(self.mobile, telegram_chat_id=123)

    def issue(self):
        self.assertEqual(self.post('code/').status_code, 204)
        payload = self.send.call_args.kwargs['json']
        self.assertEqual(payload['chat_id'], 123)
        button = payload['reply_markup']['inline_keyboard'][0][0]
        code = button['copy_text']['text']
        self.assertRegex(code, r'^[0-9]{6}$')
        self.assertEqual(button['text'], f'کپی کد {code}')
        return code

    def test_mobile(self):
        for value in ['۰۹۱۲۳۴۵۶۷۸۹', '+98 912-345-6789', '00989123456789', '989123456789']:
            self.assertEqual(normalize_mobile(value), self.mobile)
        for value in ['0912', '08123456789', None, '0912345678x']:
            with self.assertRaises(ValidationError):
                normalize_mobile(value)

    def test_international_number_binding(self):
        self.mobile = '+447911123456'
        self.assertEqual(normalize_mobile('00447911123456'), self.mobile)
        self.assertEqual(normalize_mobile('447911123456'), self.mobile)
        token = self.post().json()['link'].split('start=')[1]
        self.hook(text='/start ' + token)
        self.hook(contact={'user_id': 123, 'phone_number': '447911123456'})
        self.assertEqual(CustomUser.objects.get(mobile=self.mobile).telegram_chat_id, 123)
        code = self.issue()
        self.assertEqual(self.post('verify/', code=code).status_code, 204)

    def test_no_password_or_old_routes(self):
        user = CustomUser.objects.create_superuser(self.mobile)
        self.assertTrue(user.is_staff and user.is_superuser)
        self.assertFalse(user.has_usable_password())
        user.set_password('disabled')
        user.save()
        self.assertIsNone(authenticate(mobile=self.mobile, password='disabled'))
        for url in ['/accounts/signup/', '/accounts/password/reset/', '/accounts/confirm-email/', '/api/v1/auth/browser/v1/auth/login']:
            self.assertEqual(self.client.get(url).status_code, 404)

    def test_csrf_and_secret(self):
        for path in [self.root, self.root + 'code/', self.root + 'verify/', '/api/v1/auth/logout/']:
            self.assertEqual(self.client.post(path, {}).status_code, 403)
        for secret in ['', 'wrong']:
            self.assertEqual(self.hook(secret=secret).status_code, 403)
        self.assertEqual(self.hook().status_code, 200)

    def test_binding(self):
        token = self.post().json()['link'].split('start=')[1]
        self.assertNotEqual(token, TelegramLink.objects.get().token)
        self.hook(text='/start ' + token)
        self.assertTrue(self.send.call_args.kwargs['json']['reply_markup']['keyboard'][0][0]['request_contact'])
        for contact in [{'user_id': 124, 'phone_number': self.mobile}, {'user_id': 123, 'phone_number': '09120000000'}]:
            self.hook(contact=contact)
        self.assertFalse(CustomUser.objects.exists())
        self.hook(contact={'user_id': 123, 'phone_number': '+989123456789'})
        self.assertEqual(CustomUser.objects.get(mobile=self.mobile).telegram_chat_id, 123)
        self.assertIsNotNone(TelegramLink.objects.get().connected_at)
        self.assertFalse(CustomUser.objects.get().has_usable_password())

    def test_expired_link_and_no_rebinding(self):
        self.linked()
        token = self.post().json()['link'].split('start=')[1]
        self.hook(chat=999, text='/start ' + token)
        self.hook(chat=999, contact={'user_id': 999, 'phone_number': self.mobile})
        self.assertEqual(CustomUser.objects.get().telegram_chat_id, 123)
        TelegramLink.objects.update(expires_at=timezone.now())
        self.hook(chat=999, contact={'user_id': 999, 'phone_number': self.mobile})
        self.assertIsNone(TelegramLink.objects.get().connected_at)

    def test_unlinked_and_limits(self):
        self.assertContains(self.post('code/'), 'ربات', status_code=400)
        for _ in range(5):
            self.assertEqual(self.post().status_code, 200)
        self.assertEqual(self.post().status_code, 429)
        self.linked()
        self.issue()
        self.issue()
        self.assertEqual(self.post('code/').status_code, 429)

    @patch('apps.core.telegram.secrets.randbelow', side_effect=[123, 456])
    def test_resend_session_and_replay(self, random_code):
        user = self.linked()
        old = self.issue()
        otp = TelegramLoginCode.objects.get()
        self.assertNotEqual(otp.code_hash, old)
        self.assertTrue(check_password(old, otp.code_hash))
        self.assertAlmostEqual((otp.expires_at - timezone.now()).total_seconds(), 120, delta=3)
        new = self.issue()
        otp.refresh_from_db()
        self.assertIsNotNone(otp.consumed_at)
        self.assertEqual(self.post('verify/', code=old).status_code, 400)
        self.assertEqual(self.post('verify/', code=new).status_code, 204)
        self.assertEqual(int(self.client.session['_auth_user_id']), user.pk)
        self.assertEqual(self.client.get('/api/v1/me/').json()['mobile'], self.mobile)
        self.assertEqual(self.post('verify/', code=new).status_code, 400)
        self.assertEqual(self.client.post('/api/v1/auth/logout/', HTTP_X_CSRFTOKEN=self.client.cookies['csrftoken'].value).status_code, 204)
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_expiry_and_attempts(self):
        self.linked()
        code = self.issue()
        TelegramLoginCode.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assertEqual(self.post('verify/', code=code).status_code, 400)
        code = self.issue()
        for _ in range(5):
            self.assertEqual(self.post('verify/', code='111111' if code != '111111' else '222222').status_code, 400)
        self.assertEqual(TelegramLoginCode.objects.latest('id').attempts, 5)
        self.assertEqual(self.post('verify/', code=code).status_code, 400)
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_delivery_error(self):
        self.linked()
        self.send.side_effect = requests.Timeout()
        self.assertEqual(self.post('code/').status_code, 503)
        self.assertFalse(TelegramLoginCode.objects.exists())

    @override_settings(DEBUG=True, TELEGRAM_CONSOLE=True)
    def test_local_console_only(self):
        self.linked()
        with patch('builtins.print') as output:
            self.assertEqual(self.post('code/').status_code, 204)
        self.assertRegex(output.call_args.args[0], r'[0-9]{6}')
        self.send.assert_not_called()

    @override_settings(SITE_URL='https://store.example')
    def test_register_webhook(self):
        from django.core.management import call_command

        self.send.return_value.json.side_effect = [
            {'ok': True}, {'ok': True, 'result': {'url': 'https://store.example/telegram/webhook/'}},
        ]
        call_command('set_telegram_webhook')
        self.assertEqual(self.send.call_args_list[0].kwargs['json']['secret_token'], 'test-hook')
        self.assertTrue(self.send.call_args_list[0].args[0].endswith('/setWebhook'))

    def test_mobile_does_not_leak_in_public_name(self):
        user = self.linked()
        self.assertNotIn(self.mobile, str(user))
        self.assertEqual(user.public_name, '0912***6789')

    def test_public_name_prefers_full_name(self):
        user = self.linked()
        user.first_name = 'Sara'
        user.last_name = 'Ahmadi'
        user.save()
        self.assertEqual(user.public_name, 'Sara Ahmadi')

    def test_inactive_user_cannot_consume(self):
        user = self.linked()
        code = self.issue()
        user.is_active = False
        user.save()
        self.assertEqual(self.post('verify/', code=code).status_code, 400)
        self.assertEqual(self.post('code/').status_code, 400)
        self.assertNotIn('_auth_user_id', self.client.session)
