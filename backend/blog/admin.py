from django.contrib import admin

from typing import ClassVar

from .forms import PostForm
from .models import Category, Comment, Post


class CommentsInline(admin.TabularInline):
    model = Comment
    fields: ClassVar = [
        "author",
        "body",
        "stars",
        "active",
    ]
    extra = 1


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    form = PostForm
    list_display = ("title", "author", "status", "datetime_created","category","slug","is_free_resource")
    ordering = ("status",)
    prepopulated_fields: ClassVar = {"slug": ("title",)}
    # readonly_fields = [
    #     "slug",
    # ]

    def save_model(self, request, obj, form, change):
        if not change:
            obj.author = request.user
        super().save_model(request, obj, form, change)

    def get_readonly_fields(self, request, obj=None):
        if obj:
            return (*self.readonly_fields, "author")
        return self.readonly_fields

    inlines: ClassVar = [
        CommentsInline,
    ]


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display: ClassVar = [
        "name",
    ]


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display: ClassVar = [
        "post",
        "author",
        "body",
        "stars",
        "active",
    ]
