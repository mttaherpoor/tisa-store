"""Run with backend Python from the repository root against a disposable bucket."""
import json
import os
import subprocess
from uuid import uuid4

from storages.backends.s3 import S3Storage
from django.conf import settings
from django.core.files.base import ContentFile
from environs import Env

settings.configure()
from config.services.object_storage import storage_settings

options = storage_settings(Env())["videos"]["OPTIONS"]
assert os.environ["S3_ENDPOINT_URL"] and os.environ["S3_ACCESS_KEY"]
store = S3Storage(**options)
key = f"checks/{uuid4()}/فیلم.txt"
saved = []
try:
    for _ in range(2):
        saved.append(store.save(key, ContentFile(b"storage-check")))
    assert saved[0] != saved[1]
    with store.open(key) as stream:
        assert stream.read() == b"storage-check"
    put = store.connection.meta.client.generate_presigned_url(
        "put_object", Params={"Bucket": store.bucket_name, "Key": key}, ExpiresIn=120
    )
    subprocess.run(["node", "scripts/check-storage.cjs"], check=True, text=True,
                   input=json.dumps([put, store.url(key), store.url(key, expire=1)]))
finally:
    for name in saved:
        store.delete(name)
        assert not store.exists(name)
