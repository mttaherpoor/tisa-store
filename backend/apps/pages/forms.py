from django import forms
from django.utils.translation import gettext_lazy as _

from .contact_mail import send_contact


class ContactForm(forms.Form):
    name = forms.CharField(
        max_length=100,
        widget=forms.TextInput(attrs={
            'class': 'site-field',
            'placeholder': _('Your name')
        }),
        label=_("Name")
    )
    email = forms.EmailField(
        widget=forms.EmailInput(attrs={
            'class': 'site-field',
            'placeholder': _('Your email')
        }),
        label=_("Email")
    )
    message = forms.CharField(
        widget=forms.Textarea(attrs={
            'class': 'site-field',
            'rows': 6,
            'placeholder': _('Write your message here...')
        }),
        label=_("Message")
    )

    def save(self):
        send_contact(**self.cleaned_data)
