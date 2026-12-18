from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.urls import reverse

from urllib.parse import urlsplit

import requests


class Command(BaseCommand):
    help = 'Register the HTTPS Telegram webhook and verify its URL without exposing credentials.'

    def handle(self, **options):
        origin = urlsplit(settings.SITE_URL)
        if (origin.scheme != 'https' or not origin.hostname or origin.path or origin.query or origin.fragment
                or not settings.TELEGRAM_BOT_TOKEN or not settings.TELEGRAM_WEBHOOK_SECRET):
            raise CommandError('Configure the public HTTPS origin, bot token and webhook secret first.')
        url = settings.SITE_URL + reverse('telegram_webhook')
        api = f'https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/'
        try:
            result = requests.post(api + 'setWebhook', json={
                'url': url, 'secret_token': settings.TELEGRAM_WEBHOOK_SECRET, 'allowed_updates': ['message'],
            }, timeout=10, allow_redirects=False)
            if result.status_code == 200 and result.json().get('ok'):
                info = requests.post(api + 'getWebhookInfo', timeout=10, allow_redirects=False)
                if info.status_code == 200 and info.json().get('result', {}).get('url') == url:
                    self.stdout.write(self.style.SUCCESS(f'Webhook registered: {url}'))
                    return
        except (requests.RequestException, ValueError, AttributeError):
            pass
        raise CommandError('Telegram webhook registration or verification failed.')
