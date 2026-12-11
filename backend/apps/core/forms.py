from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.forms import UserChangeForm, UserCreationForm

from typing import ClassVar

from .models import CustomUser, Ticket
from .validators import validate_file_size


class CustomUserCreationForm(UserCreationForm):
    class Meta:
        model = get_user_model()
        fields = ('email', 'username', )


class CustomUserChangeForm(UserChangeForm):
    class Meta:
        model = get_user_model()

        fields = ('email', 'username', )


class ProfileForm(forms.ModelForm):
    profile_image = forms.ImageField(required=False, validators=[validate_file_size])

    class Meta:
        model = CustomUser
        fields: ClassVar = ["first_name", "last_name", "email", "profile_image"]


class TicketForm(forms.ModelForm):
    class Meta:
        model = Ticket
        fields: ClassVar = ["subject", "message"]
        widgets: ClassVar = {
            "subject": forms.Select(attrs={"class": "form-control"}),
            "message": forms.Textarea(attrs={"class": "form-control", "rows": 5}),
        }
