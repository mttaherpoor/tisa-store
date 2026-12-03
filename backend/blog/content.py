from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

from pathlib import PurePath

import nh3
from pypdf import PdfReader
from pypdf.errors import PdfReadError

MAX_PDF_SIZE = 10 * 1024 * 1024


def clean_article_html(value):
    return nh3.clean(
        value or '',
        tags={'p', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'i', 'em', 'u', 's', 'del',
              'blockquote', 'pre', 'code', 'ul', 'ol', 'li', 'a', 'img', 'figure', 'figcaption',
              'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'hr', 'span', 'div', 'sub', 'sup'},
        clean_content_tags={'script', 'style', 'iframe', 'object', 'embed', 'template'},
        attributes={'a': {'href', 'title'}, 'img': {'src', 'alt', 'width', 'height'}},
        url_schemes={'http', 'https', 'mailto'},
        link_rel='noopener noreferrer',
    )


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
