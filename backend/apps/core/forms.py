from django import forms

from typing import ClassVar

from .models import CustomUser, Ticket
from .validators import validate_file_size


class ProfileForm(forms.ModelForm):
    profile_image = forms.ImageField(required=False, validators=[validate_file_size])

    class Meta:
        model = CustomUser
        fields: ClassVar = ["first_name", "last_name", "profile_image"]


class TicketForm(forms.ModelForm):
    class Meta:
        model = Ticket
        fields: ClassVar = ["subject", "message"]
        widgets: ClassVar = {
            "subject": forms.Select(attrs={"class": "site-field"}),
            "message": forms.Textarea(attrs={"class": "site-field", "rows": 5}),
        }
