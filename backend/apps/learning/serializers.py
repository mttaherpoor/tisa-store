from rest_framework import serializers

from apps.products.serializers import ProductSerializer

from .models import LearningPath, LearningStep


class StepSerializer(serializers.ModelSerializer):
    course = serializers.SerializerMethodField()

    def get_course(self, obj) -> dict | None:
        if obj.course and obj.course.active:
            return ProductSerializer(obj.course, context=self.context).data
        return None

    class Meta:
        model = LearningStep
        fields = ("id", "title", "description", "order", "course", "is_project", "is_optional", "estimated_hours", "resource_url")

class PathSerializer(serializers.ModelSerializer):
    steps = StepSerializer(many=True, read_only=True)

    class Meta:
        model = LearningPath
        fields = ("id", "slug", "title", "short_description", "description", "image", "difficulty", "steps")
