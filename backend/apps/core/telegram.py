from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac

from datetime import timedelta
import hashlib
import re
import secrets

import requests

from .models import CustomUser, TelegramLink, TelegramLoginCode, TelegramRateWindow
from .validators import normalize_mobile


class DeliveryError(Exception):
    pass


def send_message(chat_id, text, markup):
    if settings.DEBUG and settings.TELEGRAM_CONSOLE:
        print(f'[local Telegram chat {chat_id}] {text}', flush=True)  # noqa: T201
        return
    if not settings.TELEGRAM_BOT_TOKEN:
        raise DeliveryError
    try:
        response = requests.post(
            f'https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage',
            json={'chat_id': chat_id, 'text': text, 'reply_markup': markup},
            timeout=(2, 5), allow_redirects=False,
        )
        if response.status_code == 200 and response.json().get('ok') is True:
            return
    except (requests.RequestException, ValueError, AttributeError):
        pass
    # Never propagate HTTP exception details containing the Bot API URL.
    raise DeliveryError


@transaction.atomic
def allowed(action, subject, limit):
    now = timezone.now()
    key = salted_hmac(action, subject, algorithm='sha256').hexdigest()
    window, _ = TelegramRateWindow.objects.select_for_update().get_or_create(key=key, defaults={'expires_at': now})
    if window.expires_at <= now:
        window.expires_at = now + timedelta(minutes=10)
        window.attempts = 0
    if window.attempts >= limit:
        return False
    window.attempts += 1
    window.save()
    return True


def new_link(mobile):
    token = secrets.token_urlsafe(32)
    TelegramLink.objects.create(mobile=mobile, token=hashlib.sha256(token.encode()).hexdigest(),
                                expires_at=timezone.now() + timedelta(minutes=10))
    return f'https://t.me/{settings.TELEGRAM_BOT_USERNAME}?start={token}'


@transaction.atomic
def start(chat_id, token):
    link = TelegramLink.objects.select_for_update().filter(
        token=hashlib.sha256(token.encode()).hexdigest(), expires_at__gt=timezone.now(), connected_at=None,
    ).first()
    if not link or link.telegram_chat_id not in (None, chat_id):
        return False
    link.telegram_chat_id = chat_id
    link.save(update_fields=['telegram_chat_id'])
    return True


@transaction.atomic
def connect(chat_id, mobile):
    link = TelegramLink.objects.select_for_update().filter(
        telegram_chat_id=chat_id, mobile=mobile, connected_at=None, expires_at__gt=timezone.now(),
    ).order_by('-pk').first()
    if not link:
        return False
    user, _ = CustomUser.objects.select_for_update().get_or_create(
        mobile=mobile, defaults={'password': make_password(None)},
    )
    if not user.is_active or user.telegram_chat_id not in (None, chat_id):
        return False
    user.telegram_chat_id = chat_id
    user.save(update_fields=['telegram_chat_id'])
    link.connected_at = timezone.now()
    link.save(update_fields=['connected_at'])
    return True


def handle_message(message):
    chat, sender = message.get('chat'), message.get('from')
    if not isinstance(chat, dict) or not isinstance(sender, dict):
        return
    chat_id = chat.get('id')
    if (chat.get('type') != 'private' or type(chat_id) is not int or not 0 < chat_id < 2**63
            or sender.get('id') != chat_id or sender.get('is_bot') or 'forward_origin' in message):
        return
    match = re.fullmatch(r'/start ([A-Za-z0-9_-]{43})', str(message.get('text', '')))
    if match and start(chat_id, match[1]):
        send_message(chat_id, 'برای اتصال، شمارهٔ خودتان را با دکمهٔ زیر بفرستید.', {
            'keyboard': [[{'text': 'اشتراک شماره موبایل', 'request_contact': True}]],
            'resize_keyboard': True, 'one_time_keyboard': True,
        })
        return
    contact = message.get('contact')
    if not isinstance(contact, dict):
        return
    valid = False
    if contact.get('user_id') == sender['id']:
        try:
            valid = connect(chat_id, normalize_mobile(contact.get('phone_number')))
        except (ValidationError, IntegrityError):
            valid = False
    text = ('شماره تأیید شد. به سایت برگردید و ارسال کد ورود را بزنید.' if valid else
            'اتصال انجام نشد. از سایت لینک تازه بگیرید و شمارهٔ خودتان را بفرستید.')
    send_message(chat_id, text, {'remove_keyboard': True})


def generate_code():
    return f'{secrets.randbelow(1000000):06d}'


@transaction.atomic
def issue_code(mobile):
    user = CustomUser.objects.select_for_update().filter(mobile=mobile, is_active=True, telegram_chat_id__isnull=False).first()
    if not user:
        return False
    code = generate_code()
    TelegramLoginCode.objects.filter(user=user, consumed_at=None).update(consumed_at=timezone.now())
    TelegramLoginCode.objects.create(user=user, code_hash=make_password(code),
                                     expires_at=timezone.now() + timedelta(minutes=2))
    send_message(user.telegram_chat_id, f'کد ورود تیساویستا: {code}\nفقط ۲ دقیقه فرصت دارید. کد ورود محرمانه است.', {
        'inline_keyboard': [[{'text': f'کپی کد {code}', 'copy_text': {'text': code}}]],
    })
    return True


@transaction.atomic
def consume(mobile, code):
    user = CustomUser.objects.select_for_update().filter(mobile=mobile, is_active=True, telegram_chat_id__isnull=False).first()
    if not user:
        return None
    otp = TelegramLoginCode.objects.select_for_update().filter(
        user=user, consumed_at=None, expires_at__gt=timezone.now(), attempts__lt=5,
    ).first()
    if not otp:
        return None
    valid = check_password(code, otp.code_hash)
    if not valid:
        otp.attempts += 1
    if valid or otp.attempts >= 5:
        otp.consumed_at = timezone.now()
    otp.save(update_fields=['attempts', 'consumed_at'])
    return user if valid else None
