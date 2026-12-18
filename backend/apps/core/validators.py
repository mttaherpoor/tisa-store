from django.core.exceptions import ValidationError

import re
import unicodedata


def normalize_mobile(value):
    if not isinstance(value, str) or len(value) > 40:
        raise ValidationError("شماره موبایل معتبر نیست.")
    number = ''.join(str(unicodedata.decimal(c, c)) for c in value.strip() if c not in ' -')
    number = re.sub(r'^(?:\+98|0098|98)(?=9[0-9]{9}$)', '0', number)
    if not re.fullmatch(r'09[0-9]{9}', number):
        raise ValidationError("شماره موبایل ایران را وارد کنید.")
    return number


def validate_file_size(file):
    if file.size > 5 * 1024 * 1024:
        raise ValidationError("File size must not exceed 5 MB.")
