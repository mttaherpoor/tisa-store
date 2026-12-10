from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils.translation import gettext_lazy as _

from typing import ClassVar

from .validators import email_validator, username_validator


class CustomUser(AbstractUser):
    username = models.CharField(max_length=150, unique=True, validators=[username_validator],)
    email = models.EmailField(unique=True, validators=[email_validator],)
    profile_image = models.ImageField(_("Profile Image"), upload_to="accounts/profile_image/", blank=True,)


class PasswordResetWindow(models.Model):
    key = models.CharField(max_length=64, primary_key=True)
    expires_at = models.DateTimeField()
    attempts = models.PositiveIntegerField(default=0)


class Ticket(models.Model):
    TICKET_STATUS_OPEN = 'o'
    TICKET_STATUS_IN_PROGRESS = 'p'
    TICKET_STATUS_CLOSED = 'c'

    TICKET_STATUS_CHOICES: ClassVar = [
        (TICKET_STATUS_OPEN, 'Open'),
        (TICKET_STATUS_IN_PROGRESS, 'In Progress'),
        (TICKET_STATUS_CLOSED, 'Closed'),
    ]

    SUBJECT_CHOICES: ClassVar = [
        ("technical", "مشکل فنی – خطا در سایت، دانلود نشدن ویدیو..."),  # noqa: RUF001
        ("course", "پرسش درباره‌ی دوره‌ها"),  # noqa: RUF001
        ("education", "درخواست پشتیبانی آموزشی"),
        ("payment", "مشکل پرداخت/مالی"),
        ("feedback", "پیشنهاد یا انتقاد"),
        ("other", "سایر موارد"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='tickets')
    subject = models.CharField(max_length=50, choices=SUBJECT_CHOICES)
    message = models.TextField()
    admin_reply = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=1, choices=TICKET_STATUS_CHOICES, default=TICKET_STATUS_OPEN)
    datetime_created = models.DateTimeField(auto_now_add=True)
    datetime_modified = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.subject} ({self.get_status_display()})"
