from django.conf import settings
from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models
from django.utils.translation import gettext_lazy as _

from typing import ClassVar

from config.services.images import ImageData

from .fields import ProfileImageField
from .validators import normalize_mobile


class CustomUserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, mobile, password=None, **extra_fields):
        if password is not None:
            raise ValueError('Password login is disabled.')
        user = self.model(mobile=normalize_mobile(mobile), **extra_fields)
        user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, mobile, password=None, **extra_fields):
        for flag in ('is_staff', 'is_superuser', 'is_active'):
            if extra_fields.setdefault(flag, True) is not True:
                raise ValueError(f'{flag} must be True')
        return self.create_user(mobile, password, **extra_fields)


class CustomUser(AbstractUser):
    username = None
    email = None
    mobile = models.CharField(max_length=16, unique=True, validators=[RegexValidator(r'\A(?:09[0-9]{9}|\+[1-9][0-9]{7,14})\Z')])
    telegram_chat_id = models.PositiveBigIntegerField(unique=True, null=True, blank=True)
    USERNAME_FIELD = 'mobile'
    REQUIRED_FIELDS: ClassVar = []
    objects = CustomUserManager()

    class Meta:
        constraints: ClassVar = [models.CheckConstraint(condition=models.Q(mobile__regex=r'^(09[0-9]{9}|\+[1-9][0-9]{7,14})$'), name='valid_international_mobile')]

    @property
    def account_name(self):
        return self.get_full_name() or self.mobile

    @property
    def public_name(self):
        full_name = self.get_full_name().strip()
        return full_name or f'{self.mobile[:4]}***{self.mobile[-4:]}'

    def __str__(self):
        return self.public_name


class Profile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile', primary_key=True)
    profile_image = ProfileImageField(_("Profile Image"), upload_to="accounts/profile_image/", blank=True)

    def __str__(self):
        return self.user.public_name

    @property
    def image_data(self) -> ImageData:
        if self.profile_image:
            return ImageData(self.profile_image.url, self.user.public_name)
        # An empty URL lets the client render its built-in account icon.
        return ImageData('', '')


class TelegramLink(models.Model):
    mobile = models.CharField(max_length=16)
    token = models.CharField(max_length=64, unique=True)  # SHA-256 digest of the deep link token
    expires_at = models.DateTimeField(db_index=True)
    telegram_chat_id = models.PositiveBigIntegerField(null=True, db_index=True)
    connected_at = models.DateTimeField(null=True)


class TelegramLoginCode(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    code_hash = models.CharField(max_length=128)
    expires_at = models.DateTimeField(db_index=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    consumed_at = models.DateTimeField(null=True)

    class Meta:
        constraints: ClassVar = [models.UniqueConstraint(fields=['user'], condition=models.Q(consumed_at=None), name='one_pending_otp')]


class TelegramRateWindow(models.Model):
    key = models.CharField(max_length=64, primary_key=True)
    expires_at = models.DateTimeField(db_index=True)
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
