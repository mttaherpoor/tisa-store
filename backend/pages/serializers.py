from rest_framework import serializers

from .models import FAQ


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ("id", "question", "answer", "order")


class ContactMessageSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    email = serializers.EmailField()
    message = serializers.CharField(max_length=10000)

    def validate_name(self, value):
        if '\n' in value or '\r' in value:
            raise serializers.ValidationError('Name cannot contain a newline.')
        return value


class ContactMessageResponseSerializer(serializers.Serializer):
    detail = serializers.CharField()
