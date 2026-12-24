from django.db import models

from typing import ClassVar

from .site_models import (
    FooterGroup as FooterGroup,
    FooterLink as FooterLink,
    HeroSection as HeroSection,
    HomepageSection as HomepageSection,
    PromotionalBanner as PromotionalBanner,
    SiteSettings as SiteSettings,
    SocialLink as SocialLink,
)


class FAQ(models.Model):
    question = models.CharField("سؤال", max_length=255)
    answer = models.TextField("پاسخ")
    order = models.PositiveIntegerField("ترتیب نمایش", default=0)

    class Meta:
        ordering: ClassVar = ["order"]
        verbose_name = "سؤال متداول"
        verbose_name_plural = "سؤالات متداول"

    def __str__(self):
        return self.question
