from rest_framework.exceptions import APIException

from django.shortcuts import get_object_or_404

from botocore.exceptions import BotoCoreError, ClientError

from apps.products.models import VideoFile
from config.services.storage import signed_download


def purchased_file(user, file_id):
    return get_object_or_404(VideoFile.objects.filter(
        pk=file_id, video__product__order_items__order__user=user,
        video__product__order_items__order__is_paid=True,
    ).distinct())


def download_link(file):
    try:
        return signed_download(file.file.name, file.filename)
    except (BotoCoreError, ClientError) as exc:
        error = APIException("دریافت لینک فایل ممکن نشد. دوباره تلاش کنید.")
        error.status_code = 503
        raise error from exc

