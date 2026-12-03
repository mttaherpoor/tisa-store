from rest_framework import serializers

from django.contrib.auth import get_user_model

from pathlib import PurePosixPath

from apps.products.models import VideoFile

from .models import Ticket
from .validators import validate_file_size


class ProfileSerializer(serializers.ModelSerializer):
    profile_image = serializers.ImageField(required=False, validators=[validate_file_size])

    class Meta:
        model = get_user_model()
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'profile_image')
        read_only_fields = ('id', 'username', 'email')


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
