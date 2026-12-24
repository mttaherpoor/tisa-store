"""Private storage for scheduled homepage images.

Old image names may still refer to default storage. They are read through the
same permission-checked endpoint for compatibility, but old public URLs cannot
be revoked by this code.
"""

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured, SuspiciousFileOperation
from django.core.files.storage import FileSystemStorage, Storage, default_storage
from django.urls import reverse

import os
from pathlib import Path
import re
import tempfile

_NAME = re.compile(r'^(site-settings|private-site-settings)/([a-f0-9]{32}(?:_[A-Za-z0-9]{7})?)\.webp$')


def _private_storage():
    default_root = (
        Path(tempfile.gettempdir()) / f'tisavista-site-content-{os.getuid() if hasattr(os, "getuid") else "user"}'
        if settings.DEBUG
        else Path(settings.PROTECTED_VIDEO_ROOT) / 'site-content'
    )
    root = Path(getattr(settings, 'SITE_CONTENT_PRIVATE_ROOT', default_root)).resolve()
    public_roots = [Path(path).resolve() for path in (settings.MEDIA_ROOT, settings.STATIC_ROOT) if path]
    public_roots.extend(
        Path(path[1] if isinstance(path, tuple) else path).resolve() for path in settings.STATICFILES_DIRS
    )
    if any(root == public or public in root.parents for public in public_roots):
        raise ImproperlyConfigured('SITE_CONTENT_PRIVATE_ROOT must not be inside public media or static storage.')
    return FileSystemStorage(
        location=root, base_url=None, directory_permissions_mode=0o700, file_permissions_mode=0o600
    )


class PrivateContentStorage(Storage):
    """Store new files outside public media; read legacy files without moving them."""

    def _open(self, name, mode='rb'):
        if mode != 'rb' or not _NAME.fullmatch(name):
            raise FileNotFoundError(name)
        private = _private_storage()
        try:
            return private.open(name, mode)
        except FileNotFoundError:
            if not name.startswith('site-settings/') or not default_storage.exists(name):
                raise FileNotFoundError(name) from None
            return default_storage.open(name, mode)

    def _save(self, name, content):
        if not name.startswith('private-site-settings/') or not _NAME.fullmatch(name):
            raise SuspiciousFileOperation('Invalid private site image name')
        return _private_storage().save(name, content)

    def exists(self, name):
        return _private_storage().exists(name) or (name.startswith('site-settings/') and default_storage.exists(name))

    def size(self, name):
        private = _private_storage()
        if private.exists(name):
            return private.size(name)
        if name.startswith('site-settings/'):
            return default_storage.size(name)
        raise FileNotFoundError(name)

    def delete(self, name):
        # Never delete a legacy file from public storage.
        _private_storage().delete(name)

    def url(self, name):
        match = _NAME.fullmatch(name)
        if not match:
            raise ValueError('Invalid site image name')
        return reverse(
            'site-content-image',
            kwargs={
                'kind': 'legacy' if match.group(1) == 'site-settings' else 'private',
                'image_id': match.group(2),
            },
        )


def private_content_storage():
    return PrivateContentStorage()
