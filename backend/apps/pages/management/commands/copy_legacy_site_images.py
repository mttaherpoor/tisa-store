"""Copy referenced legacy images to private storage without deleting originals."""

from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError

import hashlib
import os
from pathlib import Path
import tempfile

from apps.pages.private_media import _NAME, _private_storage
from apps.pages.site_models import HeroSection, PromotionalBanner, SiteSettings

MAX_BYTES = 50 * 1024 * 1024
CHUNK_BYTES = 1024 * 1024


def _digest(stream, target=None):
    checksum = hashlib.sha256()
    size = 0
    while chunk := stream.read(CHUNK_BYTES):
        size += len(chunk)
        if size > MAX_BYTES:
            raise CommandError('An image exceeds the 50 MiB migration limit; no originals were deleted.')
        checksum.update(chunk)
        if target is not None:
            target.write(chunk)
    return size, checksum.digest()


def _source_digest(name):
    with default_storage.open(name, 'rb') as source:
        return _digest(source)


def _target_digest(path):
    with path.open('rb') as target:
        return _digest(target)


def _legacy_names():
    names = set()
    for model in (HeroSection, PromotionalBanner):
        for fields in model.objects.values_list('desktop_image', 'mobile_image').iterator():
            for name in fields:
                if not name:
                    continue
                if name.startswith('private-site-settings/'):
                    if not _NAME.fullmatch(name):
                        raise CommandError('An image has an unsupported private name; review it before proceeding.')
                    continue
                if not _NAME.fullmatch(name) or not name.startswith('site-settings/'):
                    raise CommandError('An image has an unsupported legacy name; review it before proceeding.')
                names.add(name)
    settings = SiteSettings.objects.filter(pk=1).first()
    if settings:
        branding = {getattr(settings, field).name for field in ('logo', 'logo_dark', 'favicon', 'default_og_image')}
        if names & branding:
            raise CommandError('A legacy image is shared with public branding; separate the images before proceeding.')
    return sorted(names)


def _destination(storage, name):
    root = Path(storage.location).resolve()
    destination = Path(storage.path(name))
    if destination.is_symlink() or not destination.parent.resolve().is_relative_to(root):
        raise CommandError('A destination escapes the private root or is a symlink.')
    return root, destination


def _copy_verified(name, expected, storage):
    root, destination = _destination(storage, name)
    destination.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    # Re-check after directory creation, including pre-existing symlinks.
    if destination.is_symlink() or not destination.parent.resolve().is_relative_to(root):
        raise CommandError('A destination escapes the private root or is a symlink.')
    fd, temporary_name = tempfile.mkstemp(prefix='.site-image-copy-', dir=destination.parent)
    temporary = Path(temporary_name)
    try:
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, 'wb') as target, default_storage.open(name, 'rb') as source:
            copied = _digest(source, target)
            target.flush()
            os.fsync(target.fileno())
        if copied != expected or _target_digest(temporary) != expected or _source_digest(name) != expected:
            raise CommandError('Image content changed or verification failed; no originals were deleted.')
        try:
            os.link(temporary, destination, follow_symlinks=False)
        except FileExistsError:
            if destination.is_symlink() or _target_digest(destination) != expected:
                raise CommandError('A private destination already exists with different content.') from None
        if destination.is_symlink() or _target_digest(destination) != expected:
            raise CommandError('Private copy verification failed; no originals were deleted.')
    finally:
        temporary.unlink(missing_ok=True)


class Command(BaseCommand):
    help = 'Audit or copy legacy hero/banner images to private storage; public originals are never removed.'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true', help='Perform verified copies; otherwise only audit.')

    def handle(self, *args, **options):
        names = _legacy_names()
        storage = _private_storage()
        copied = existing = 0
        for name in names:
            try:
                expected = _source_digest(name)
                _, destination = _destination(storage, name)
                if destination.exists():
                    if _target_digest(destination) != expected:
                        raise CommandError('A private destination already exists with different content.')
                    existing += 1
                elif options['apply']:
                    _copy_verified(name, expected, storage)
                    copied += 1
            except CommandError:
                raise
            except Exception:
                raise CommandError('Unable to read or copy an image; no originals were deleted.') from None
        verb = 'Copied' if options['apply'] else 'Audit complete; would copy'
        self.stdout.write(
            f'{verb}: {copied if options["apply"] else len(names) - existing}; already verified: {existing}; originals deleted: 0.'
        )
