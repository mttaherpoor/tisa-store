from rest_framework import serializers

from django.contrib.auth import get_user_model
from django.db import transaction

from pathlib import PurePosixPath

from apps.products.models import VideoFile

from .fields import WebPPhoto
from .models import Ticket


class ProfileSerializer(serializers.ModelSerializer):
    profile_image_alt = serializers.CharField(source='profile.image_data.alt', read_only=True)
    profile_image = serializers.FileField(
        source='profile.profile_image', required=False, allow_null=True, allow_empty_file=True,
    )

    class Meta:
        model = get_user_model()
        fields = ('id', 'mobile', 'first_name', 'last_name', 'profile_image', 'profile_image_alt')
        read_only_fields = ('id', 'mobile')

    def validate_profile_image(self, upload):
        return WebPPhoto(upload) if upload is not None else None

    @transaction.atomic
    def update(self, instance, validated_data):
        profile_data = validated_data.pop('profile', None)
        if profile_data is not None:
            instance.profile.profile_image = profile_data['profile_image']
            instance.profile.save(update_fields=['profile_image'])
        if validated_data:
            return super().update(instance, validated_data)
        return instance


class TicketSerializer(serializers.ModelSerializer):
    message = serializers.CharField(max_length=10000)

    class Meta:
        model = Ticket
        fields = ('id', 'subject', 'message', 'status', 'admin_reply', 'datetime_created')
        read_only_fields = ('id', 'status', 'admin_reply', 'datetime_created')




class PurchasedFileSerializer(serializers.ModelSerializer):
    filename = serializers.SerializerMethodField()
    title = serializers.CharField(source='video.title', read_only=True)

    def get_filename(self, obj) -> str:
        return PurePosixPath(obj.filename or obj.file.name).name

    class Meta:
        model = VideoFile
        fields = ('id', 'filename', 'title')


class DownloadLinkSerializer(serializers.Serializer):
    download_url = serializers.URLField()
    expires_in = serializers.IntegerField()
