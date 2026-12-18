from rest_framework import serializers

from django.db import IntegrityError, transaction
from django.utils.text import slugify

from config.services.content import clean_rich_text as clean_article_html

from .models import Category as BlogCategory, Comment, Post


class BlogCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = BlogCategory
        fields = ("id", "name", "description")

class ArticleHtmlField(serializers.CharField):
    def to_internal_value(self, data):
        return clean_article_html(super().to_internal_value(data))

    def to_representation(self, value):
        return clean_article_html(super().to_representation(value))


class PostSerializer(serializers.ModelSerializer):
    text = ArticleHtmlField()
    category = BlogCategorySerializer(read_only=True)

    class Meta:
        model = Post
        fields = ("id", "slug", "title", "text", "category", "is_free_resource", "datetime_created")


class PostCommentSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source='author.public_name', read_only=True)
    body = serializers.CharField(max_length=10000)

    class Meta:
        model = Comment
        fields = ('id', 'author', 'body', 'stars', 'datetime_created', 'active')
        read_only_fields = ('id', 'author', 'datetime_created', 'active')


class ManagedPostSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source='author.public_name', read_only=True)
    text = ArticleHtmlField()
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

    def _save_with_unique_slug(self, method, *args, **kwargs):
        try:
            with transaction.atomic():
                return method(*args, **kwargs)
        except IntegrityError:
            slug = kwargs.get('slug') or args[-1].get('slug')
            if slug and Post.objects.filter(slug=slug).exclude(pk=getattr(self.instance, 'pk', None)).exists():
                raise serializers.ValidationError({'slug': 'A post with this slug already exists.'}) from None
            raise

    def create(self, validated_data):
        return self._save_with_unique_slug(super().create, validated_data)

    def update(self, instance, validated_data):
        return self._save_with_unique_slug(super().update, instance, validated_data)
