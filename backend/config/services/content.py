import nh3


def clean_rich_text(value):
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
