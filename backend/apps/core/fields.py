from django import forms
from django.core.files.base import ContentFile
from django.db import models
from django.db.models.fields.files import ImageFieldFile

from uuid import uuid4

from .validators import validate_and_convert_image


class WebPPhoto(ContentFile):
    def __init__(self, upload):
        super().__init__(validate_and_convert_image(upload), name='profile.webp')


class ProfileImageFormField(forms.FileField):
    def to_python(self, data):
        upload = super().to_python(data)
        return WebPPhoto(upload) if upload is not None else None


class ProfileImageFile(ImageFieldFile):
    def save(self, name, content, save=True):
        # Direct field saves can bypass both the API and Django forms.
        if not isinstance(content, WebPPhoto):
            content = WebPPhoto(content)
        super().save(f'{uuid4().hex}.webp', content, save=save)


class ProfileImageField(models.ImageField):
    attr_class = ProfileImageFile

    def formfield(self, **kwargs):
        return super().formfield(form_class=ProfileImageFormField, **kwargs)
