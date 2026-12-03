from rest_framework import serializers

from django.utils.text import slugify

from .models import Category as BlogCategory, Comment, Post


class BlogCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = BlogCategory
        fields = ("id", "name", "description")

class PostSerializer(serializers.ModelSerializer):
    category = BlogCategorySerializer(read_only=True)

    class Meta:
        model = Post
        fields = ("id", "slug", "title", "text", "category", "is_free_resource", "datetime_created")


class PostCommentSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source='author.username', read_only=True)
    body = serializers.CharField(max_length=10000)

    class Meta:
        model = Comment
        fields = ('id', 'author', 'body', 'stars', 'datetime_created', 'active')
        read_only_fields = ('id', 'author', 'datetime_created', 'active')


class ManagedPostSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source='author.username', read_only=True)
    slug = serializers.SlugField(max_length=50, allow_unicode=True, required=False)

    class Meta:
        model = Post
        fields = ('id', 'title', 'slug', 'text', 'category', 'status', 'pdf', 'is_free_resource', 'author', 'datetime_created', 'datetime_modified')
        read_only_fields = ('id', 'author', 'datetime_created', 'datetime_modified')

    def validate(self, attrs):
        slug = attrs.get('slug')
        if self.instance is None and not slug:
            slug = slugify(attrs.get('title', ''), allow_unicode=True)[:50].rstrip('-')
            if not slug:
                raise serializers.ValidationError({'slug': 'A valid slug is required.'})
            attrs['slug'] = slug
        if (
            slug
            and (self.instance is None or slug != self.instance.slug)
            and Post.objects.filter(slug=slug).exists()
        ):
            raise serializers.ValidationError({'slug': 'A post with this slug already exists.'})
        return attrs
