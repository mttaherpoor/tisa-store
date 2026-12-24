from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

from io import BytesIO
import re
import unicodedata

from PIL import Image, ImageOps, UnidentifiedImageError

MAX_IMAGE_SIZE = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000
ALLOWED_IMAGE_FORMATS = frozenset({'JPEG', 'PNG', 'WEBP'})


def normalize_mobile(value):
    if not isinstance(value, str) or len(value) > 40:
        raise ValidationError(_('Invalid mobile number.'))
    number = ''.join(str(unicodedata.decimal(c, c)) for c in value.strip() if c not in ' -')
    number = re.sub(r'^(?:\+98|0098|98)(?=9[0-9]{9}$)', '0', number)
    if re.fullmatch(r'09[0-9]{9}', number):
        return number
    if number.startswith('00'):
        number = '+' + number[2:]
    elif not number.startswith('+') and not number.startswith('0'):
        number = '+' + number
    if not re.fullmatch(r'\+[1-9][0-9]{7,14}', number):
        raise ValidationError(_('Enter a valid international phone number.'))
    return number



def validate_image_size(uploaded_file) -> None:
    if uploaded_file is None:
        raise ValidationError(_('No image file was selected.'))
    if not uploaded_file.size:
        raise ValidationError(_('The image file is empty.'))
    if uploaded_file.size > MAX_IMAGE_SIZE:
        raise ValidationError(_('The image must not exceed 10 MB.'))


def validate_image_format(image: Image.Image) -> None:
    if image.format not in ALLOWED_IMAGE_FORMATS:
        raise ValidationError(_('Only JPEG, PNG, and WebP images are allowed.'))


def validate_image_dimensions(image: Image.Image) -> None:
    width, height = image.size
    if width <= 0 or height <= 0:
        raise ValidationError(_('The image dimensions are invalid.'))
    if width * height > MAX_IMAGE_PIXELS:
        raise ValidationError(_('The image exceeds the maximum pixel count.'))


def detect_image_format(header: bytes) -> str:
    if header.startswith(b'\xff\xd8\xff'):
        return 'JPEG'
    if header.startswith(b'\x89PNG\r\n\x1a\n'):
        return 'PNG'
    if header[:4] == b'RIFF' and header[8:12] == b'WEBP':
        return 'WEBP'
    raise ValidationError(_('Only JPEG, PNG, and WebP images are allowed.'))


def validate_and_convert_image(uploaded_file) -> bytes:
    """Check the signature and actual image before encoding a static WebP."""
    validate_image_size(uploaded_file)
    try:
        uploaded_file.seek(0)
        detected = detect_image_format(uploaded_file.read(12))
        uploaded_file.seek(0)
        with Image.open(uploaded_file, formats=[detected]) as image:
            validate_image_format(image)
            validate_image_dimensions(image)
            image.verify()
        # verify() alone does not detect truncated JPEG data.
        uploaded_file.seek(0)
        with Image.open(uploaded_file, formats=[detected]) as image:
            ImageOps.exif_transpose(image, in_place=True)
            output = BytesIO()
            image.save(output, format='WEBP', quality=85)
            return output.getvalue()
    except Image.DecompressionBombError as exc:
        raise ValidationError(_('The image exceeds the maximum pixel count.')) from exc
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, EOFError) as exc:
        raise ValidationError(_('The image file is invalid or corrupted.')) from exc
    finally:
        uploaded_file.seek(0)
