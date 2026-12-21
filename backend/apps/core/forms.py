from django import forms
from django.db import transaction

from typing import ClassVar

from .fields import ProfileImageFormField
from .models import CustomUser, Ticket


class ProfileForm(forms.ModelForm):
    profile_image = ProfileImageFormField(required=False)

    class Meta:
        model = CustomUser
        fields: ClassVar = ["first_name", "last_name", "profile_image"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance.pk:
            self.initial['profile_image'] = self.instance.profile.profile_image

    @transaction.atomic
    def save(self, commit=True):
        user = super().save(commit=commit)
        if 'profile_image' in self.changed_data:
            user.profile.profile_image = self.cleaned_data['profile_image'] or ''
            if commit:
                user.profile.save(update_fields=['profile_image'])
        return user


class TicketForm(forms.ModelForm):
    class Meta:
        model = Ticket
        fields: ClassVar = ["subject", "message"]
        widgets: ClassVar = {
            "subject": forms.Select(attrs={"class": "site-field"}),
            "message": forms.Textarea(attrs={"class": "site-field", "rows": 5}),
        }
