from django import forms
from django.db.models import Q

from typing import ClassVar

from django_ckeditor_5.widgets import CKEditor5Widget

from .models import Comment, Product


class CommentForm(forms.ModelForm):
    class Meta:
        model = Comment
        fields: ClassVar = [
            "body",
            "stars",
        ]


class ProductForm(forms.ModelForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        current = self.instance.instructor_id
        self.fields['instructor'].queryset = self.fields['instructor'].queryset.filter(
            Q(is_active=True) | Q(pk=current)
        )

    def clean_instructor(self):
        instructor = self.cleaned_data.get('instructor')
        if instructor and not instructor.is_active and instructor.pk != self.instance.instructor_id:
            raise forms.ValidationError('انتخاب مدرس غیرفعال مجاز نیست.')
        return instructor

    class Meta:
        model = Product
        fields = "__all__"
        widgets: ClassVar = {
            "description": CKEditor5Widget(config_name="extends"),
        }
