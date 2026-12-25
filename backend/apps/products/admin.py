from django.contrib import admin

from typing import ClassVar

from jalali_date.admin import ModelAdminJalaliMixin

from .forms import ProductForm
from .models import Category, Comment, Instructor, Product, Video, VideoFile


class CommentsInline(admin.TabularInline):
    model = Comment
    fields: ClassVar = [
        "author",
        "body",
        "stars",
        "active",
    ]
    extra = 1


@admin.register(Product)
class ProductAdmin(ModelAdminJalaliMixin, admin.ModelAdmin):
    form = ProductForm
    list_select_related = ('instructor',)
    list_display: ClassVar = [
        "title",
        "instructor",
        "price",
        "discount_percent",
        "final_price",
        "active",
        "slug",
    ]

    inlines: ClassVar = [
        CommentsInline,
    ]
    prepopulated_fields: ClassVar = {"slug": ("title",)}
    # readonly_fields = ("slug",)


@admin.register(Instructor)
class InstructorAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'user', 'is_active', 'created_at')
    list_select_related = ('user',)
    search_fields = ('display_name', 'user__mobile', 'user__first_name', 'user__last_name')
    list_filter = ('is_active',)
    raw_id_fields = ('user',)
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display: ClassVar = [
        "product",
        "author",
        "body",
        "stars",
        "active",
    ]


@admin.register(Category)
class CategoryAdmin(ModelAdminJalaliMixin, admin.ModelAdmin):
    list_display: ClassVar = [
        "title",
        "top_product",
    ]


class VideoFileInline(admin.TabularInline):
    model = VideoFile
    extra = 1
    fields: ClassVar = ['file', 'filename']
    verbose_name = "فایل ویدیو"
    verbose_name_plural = "فایل‌های ویدیو"


@admin.register(Video)
class VideoAdmin(admin.ModelAdmin):
    list_display: ClassVar = ['title', 'product', 'datetime_created', 'datetime_modified']
    list_filter: ClassVar = ['product']
    search_fields: ClassVar = ['title', 'product__title']
    inlines: ClassVar = [VideoFileInline]


@admin.register(VideoFile)
class VideoFileAdmin(admin.ModelAdmin):
    list_display: ClassVar = ['video', 'filename', 'file']
    search_fields: ClassVar = ['filename', 'video__title']
