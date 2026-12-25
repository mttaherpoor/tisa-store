from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.shortcuts import reverse
from django.templatetags.static import static
from django.utils.text import slugify
from django.utils.translation import gettext_lazy as _

from typing import ClassVar

from django_ckeditor_5.fields import CKEditor5Field

from apps.core.fields import ProfileImageField
from config.services.content import clean_rich_text
from config.services.images import ImageData
from config.services.storage import video_storage


class Category(models.Model):
    title = models.CharField(max_length=255)
    description = models.CharField(max_length=500, blank=True)
    top_product = models.ForeignKey(
        "Product", on_delete=models.SET_NULL, blank=True, null=True, related_name="+"
    )

    def __str__(self):
        return self.title


class Instructor(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='instructor_profile', verbose_name='کاربر'
    )
    display_name = models.CharField('نام نمایشی', max_length=255)
    biography = models.TextField('زندگی‌نامه', blank=True)
    avatar = ProfileImageField('تصویر مدرس', upload_to='instructors/avatars/', blank=True)
    is_active = models.BooleanField('فعال', default=True)
    created_at = models.DateTimeField('زمان ایجاد', auto_now_add=True)
    updated_at = models.DateTimeField('زمان ویرایش', auto_now=True)

    class Meta:
        verbose_name = 'مدرس'
        verbose_name_plural = 'مدرسان'
        ordering: ClassVar = ['display_name', 'pk']

    def __str__(self):
        return self.display_name


class Product(models.Model):
    title = models.CharField(max_length=255)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    instructor = models.ForeignKey(
        Instructor, on_delete=models.PROTECT, null=True, blank=True, related_name="products", verbose_name="مدرس"
    )
    slug = models.SlugField(unique=True)
    description = CKEditor5Field(_("Product description"), config_name="extends")
    short_description = models.TextField(blank=True)
    price = models.PositiveIntegerField(blank=True)
    discount_percent = models.PositiveSmallIntegerField("درصد تخفیف", default=0, validators=[MaxValueValidator(100)])
    inventory = models.IntegerField(validators=[MinValueValidator(0)])
    image = models.ImageField(_("Product Image"),upload_to="product/product_cover/",blank=True)
    active = models.BooleanField(default=True)

    datetime_created = models.DateTimeField(auto_now_add=True)
    datetime_modified = models.DateTimeField(auto_now=True)

    class Meta:
        constraints: ClassVar = [
            models.CheckConstraint(condition=models.Q(discount_percent__lte=100), name="product_discount_at_most_100"),
        ]

    @property
    def public_instructor(self):
        instructor = self.instructor if self.instructor_id else None
        return instructor if instructor and instructor.is_active else None

    @property
    def final_price(self):
        # Round the discount down to whole tomans so only 100% makes a paid course free.
        return self.price - self.price * self.discount_percent // 100

    DEFAULT_IMAGE = "images/default picture.webp"

    def __str__(self):
        return self.title

    def purchased_by(self, user):
        return user.is_authenticated and self.order_items.filter(order__user=user, order__is_paid=True).exists()

    def get_absolute_url(self):
        return reverse("product-detail", args=[self.slug])

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title, allow_unicode=True)
        self.description = clean_rich_text(self.description)
        super().save(*args, **kwargs)

    @property
    def image_data(self):
        if self.image:
            return ImageData(
                self.image.url,
                self.title or "product"
            )

        return ImageData(
            static(self.DEFAULT_IMAGE),
            "No Image"
        )


class ActiveCommentsManger(models.Manager):
    def get_queryset(self):
        return super().get_queryset().filter(active=True)


class Comment(models.Model):
    PRODUCT_STARS: ClassVar = [
        ("1", _("Very Bad")),
        ("2", _("Bad")),
        ("3", _("Normal")),
        ("4", _("Good")),
        ("5", _("Perfect")),
    ]

    product = models.ForeignKey(Product,on_delete=models.CASCADE,related_name="comments",)
    author = models.ForeignKey(get_user_model(),on_delete=models.CASCADE,related_name="product_comments",verbose_name="Comment author",)
    body = models.TextField(verbose_name=_("Comment Text"))
    stars = models.CharField(max_length=10, choices=PRODUCT_STARS, verbose_name=_("What is your score?"))

    datetime_created = models.DateTimeField(auto_now_add=True)
    datetime_modified = models.DateTimeField(auto_now=True)

    active = models.BooleanField(default=False)

    # Manager
    objects = models.Manager()
    active_comments_manager = ActiveCommentsManger()

    def get_absolute_url(self):
        return self.product.get_absolute_url()


def video_upload_path(instance, filename):
    return f"{instance.video.product.slug}/{filename}"


class Video(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="videos"
    )
    title = models.CharField(max_length=255, blank=True)
    datetime_created = models.DateTimeField(auto_now_add=True)
    datetime_modified = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title or f"Video {self.id}"


class VideoFile(models.Model):
    video = models.ForeignKey(Video, on_delete=models.CASCADE, related_name="files")
    file = models.FileField(upload_to=video_upload_path, storage=video_storage)
    filename = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return self.filename or self.file.name


class Wishlist(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='wishlist')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='wishlisted_by')
    datetime_created = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'product')

    def __str__(self):
        return f"{self.user.public_name} → {self.product.title}"
