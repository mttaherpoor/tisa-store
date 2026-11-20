from rest_framework import serializers
from .models import Post, Category as BlogCategory

class BlogCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = BlogCategory
        fields = ("id", "name", "description")

class PostSerializer(serializers.ModelSerializer):
    category = BlogCategorySerializer(read_only=True)

    class Meta:
        model = Post
        fields = ("id", "slug", "title", "text", "category", "is_free_resource", "datetime_created")
