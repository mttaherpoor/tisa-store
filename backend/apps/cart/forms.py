from django import forms

from typing import ClassVar


class AddToCartProductForm(forms.Form):
    QUANTITY_CHOICES: ClassVar = [(i, str(i)) for i in range(1, 31)]

    quantity = forms.TypedChoiceField(choices=QUANTITY_CHOICES, coerce=int)
    inplace = forms.BooleanField(required=False, widget=forms.HiddenInput)
