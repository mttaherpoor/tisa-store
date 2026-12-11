from django import forms

from typing import ClassVar

from .models import Order


class OrderForm(forms.ModelForm):
    class Meta:
        model = Order
        fields: ClassVar = ['first_name', 'last_name', 'phone_number', 'address', 'order_notes']
        widgets: ClassVar = {
            'address': forms.Textarea(attrs={'rows': 3}),
            'order_notes': forms.Textarea(attrs={
                'rows': 5,
                'placeholder': 'If you have any notes please enter here otherwise leave it empty.'
            }),
        }
