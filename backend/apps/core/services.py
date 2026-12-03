from rest_framework.exceptions import APIException

from django.conf import settings
from django.shortcuts import get_object_or_404

from pathlib import PurePosixPath
from urllib.parse import quote

import boto3
from botocore.exceptions import BotoCoreError, ClientError

from apps.products.models import VideoFile


def purchased_file(user, file_id):
    return get_object_or_404(VideoFile.objects.filter(
        pk=file_id, video__product__order_items__order__user=user,
        video__product__order_items__order__is_paid=True,
    ).distinct())


def download_link(file):
    try:
        return _download_link(file)
    except (BotoCoreError, ClientError) as exc:
        error = APIException("دریافت لینک فایل ممکن نشد. دوباره تلاش کنید.")
        error.status_code = 503
        raise error from exc


def _download_link(file):
    name = PurePosixPath(file.filename or file.file.name).name
    client = boto3.client('s3', endpoint_url=settings.AWS_S3_ENDPOINT_URL,
                         aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                         aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                         region_name=settings.AWS_S3_REGION_NAME)
    return client.generate_presigned_url(
        ClientMethod='get_object',
        Params={'Bucket': settings.AWS_STORAGE_BUCKET_NAME, 'Key': file.file.name,
                'ResponseContentDisposition': "attachment; filename*=UTF-8''" + quote(name, safe='')},
        ExpiresIn=600,
    )
