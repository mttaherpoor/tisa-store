"""Contact form delivery is independent from user accounts."""
from django.conf import settings
from django.core.mail import EmailMessage, get_connection

import os

import dj_email_url

from config.services.secrets import read_secret


def send_contact(name, email, message):
    connection = None
    sender = settings.DEFAULT_FROM_EMAIL
    if os.environ.get('DJANGO_CONTACT_MAIL_URL_FILE') and settings.EMAIL_BACKEND != 'django.core.mail.backends.locmem.EmailBackend':
        config = dj_email_url.parse(read_secret('DJANGO_CONTACT_MAIL_URL'))
        connection = get_connection(
            backend=config['EMAIL_BACKEND'], host=config['EMAIL_HOST'], port=config['EMAIL_PORT'],
            username=config['EMAIL_HOST_USER'], password=config['EMAIL_HOST_PASSWORD'],
            use_tls=config['EMAIL_USE_TLS'], use_ssl=config['EMAIL_USE_SSL'], timeout=10,
        )
        sender = config.get('DEFAULT_FROM_EMAIL') or config['EMAIL_HOST_USER']
    EmailMessage(subject=f'New Contact Message from {name}', body=message, from_email=sender,
                 to=['tisavista@gmail.com'], reply_to=[email], connection=connection).send()
