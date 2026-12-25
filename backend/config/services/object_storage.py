from django.conf.global_settings import STORAGES
from django.core.exceptions import ImproperlyConfigured

from config.services.secrets import read_secret


def storage_settings(env):
    legacy = env("DOCKER_COMPOSE_MINIO_ROOT_USER", "")
    endpoint = env("S3_ENDPOINT_URL", "") or env("DJANGO_S3_ENDPOINT_URL", "") or (
        "http://minio:9000" if legacy else "http://seaweedfs:8333"
    )
    expiry = env.int("S3_SIGNED_URL_EXPIRE", 600)
    if not 1 <= expiry <= 604800:
        raise ImproperlyConfigured("S3_SIGNED_URL_EXPIRE must be between 1 and 604800")
    options = dict(
        endpoint_url=endpoint,
        access_key=(
            read_secret("S3_ACCESS_KEY")
            if env("S3_ACCESS_KEY_FILE", "")
            else env("S3_ACCESS_KEY", legacy)
        ),
        secret_key=(
            read_secret("S3_SECRET_KEY")
            if env("S3_SECRET_KEY_FILE", "")
            else env("S3_SECRET_KEY", env("DOCKER_COMPOSE_MINIO_ROOT_PASSWORD", ""))
        ),
        bucket_name=env("S3_BUCKET_NAME", "videos"),
        region_name=env("S3_REGION_NAME", "us-east-1"),
        addressing_style=env("S3_ADDRESSING_STYLE", "path"),
        signature_version=env("S3_SIGNATURE_VERSION", "s3v4"),
        file_overwrite=False, default_acl=None, querystring_auth=True,
        querystring_expire=expiry,
    )
    public = env("S3_PUBLIC_ENDPOINT_URL", "") or endpoint
    backend = "storages.backends.s3.S3Storage"
    return {
        **STORAGES,
        "videos": {"BACKEND": backend, "OPTIONS": options},
        "video_downloads": {"BACKEND": backend, "OPTIONS": dict(options, endpoint_url=public)},
    }
