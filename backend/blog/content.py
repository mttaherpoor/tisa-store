from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

from pathlib import PurePath

from pypdf import PdfReader
from pypdf.errors import PdfReadError

MAX_PDF_SIZE = 10 * 1024 * 1024


def validate_pdf(value):
    if PurePath(value.name).suffix.lower() != '.pdf':
        raise ValidationError(_('Only PDF files are allowed.'))
    if value.size > MAX_PDF_SIZE:
        raise ValidationError(_('PDF files must be at most 10 MB.'))
    try:
        value.seek(0)
        if value.read(5) != b'%PDF-':
            raise ValidationError(_('The file is not a valid PDF.'))
        value.seek(0)
        reader = PdfReader(value, strict=True)
        if reader.is_encrypted or not reader.pages:
            raise ValidationError(_('The PDF must be readable and contain at least one page.'))
    except (PdfReadError, ValueError, OSError, EOFError, RecursionError, KeyError, TypeError) as exc:
        raise ValidationError(_('The file is not a valid PDF.')) from exc
    finally:
        value.seek(0)
