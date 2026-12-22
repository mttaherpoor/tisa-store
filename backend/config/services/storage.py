from pathlib import PurePosixPath
from urllib.parse import quote

from django.core.files.storage import storages
from storages.backends.s3 import S3Storage


class VideoStorage(S3Storage):
    location = ""
    default_acl = None
    file_overwrite = False


def video_storage():
    return storages["videos"]


def signed_download(key, filename):
    name = PurePosixPath(filename or key).name
    return storages["video_downloads"].url(key, parameters={
        "ResponseContentDisposition": "attachment; filename*=UTF-8''" + quote(name, safe=""),
    })
