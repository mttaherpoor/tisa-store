from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view, inline_serializer
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser, IsAuthenticated

from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.forms import Form
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404, redirect, render
from django.utils.decorators import method_decorator
from django.utils.translation import gettext as _
from django.views.decorators.csrf import csrf_protect
from django.views.generic.list import MultipleObjectMixin

from typing import ClassVar

from config.comment_api import CommentActionMixin
from config.viewsets import PublicViewSet

from .forms import CategoryForm, PostForm
from .models import Category as BlogCategory, Post
from .serializers import BlogCategorySerializer, ManagedPostSerializer, PostCommentSerializer, PostSerializer


# Public read-only API
@extend_schema_view(
    list=extend_schema(parameters=[OpenApiParameter("category", int), OpenApiParameter("free_resources", bool)]),
)
class PostViewSet(CommentActionMixin, PublicViewSet):
    comment_serializer_class = PostCommentSerializer
    comment_parent_field = "post"
    queryset = Post.objects.filter(status="pub").select_related("category", "author").order_by("-datetime_created", "-pk")
    serializer_class = PostSerializer
    lookup_field = "slug"

    @extend_schema(responses=inline_serializer(name='PaginatedPostComments', fields={
        'count': serializers.IntegerField(),
        'next': serializers.URLField(allow_null=True),
        'previous': serializers.URLField(allow_null=True),
        'results': PostCommentSerializer(many=True),
    }))
    @action(detail=True, methods=['get'], url_path='comments')
    def comments(self, request, *args, **kwargs):
        return super().comments(request, *args, **kwargs)

    @comments.mapping.post
    @extend_schema(request=PostCommentSerializer, responses={201: PostCommentSerializer})
    def submit_comment(self, request, *args, **kwargs):
        return super().submit_comment(request, *args, **kwargs)

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.query_params.get("site_order") == "true":
            queryset = queryset.order_by("-datetime_modified", "-pk")
        category_name = self.request.query_params.get("category_name")
        if category_name:
            queryset = queryset.filter(category__name=category_name)
        value = self.request.query_params.get("free_resources")
        if value is not None:
            if value not in ("true", "false"):
                raise ValidationError({"free_resources": "Expected true or false."})
            queryset = queryset.filter(is_free_resource=value == "true")
        return queryset

class BlogCategoryViewSet(mixins.CreateModelMixin, PublicViewSet):
    http_method_names = ('get', 'post', 'head', 'options')

    def get_permissions(self):
        if self.action == 'create':
            return [IsAdminUser()]
        return super().get_permissions()

    queryset = BlogCategory.objects.order_by("pk")
    serializer_class = BlogCategorySerializer
    search_fields: ClassVar = ["name"]


class ManagedPostViewSet(viewsets.ModelViewSet):
    """Manage authored posts; superusers may manage all posts."""

    serializer_class = ManagedPostSerializer
    permission_classes = (IsAuthenticated,)
    queryset = Post.objects.none()

    def get_permissions(self):
        if self.action == 'create':
            return [IsAdminUser()]
        return super().get_permissions()

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Post.objects.none()
        queryset = Post.objects.select_related('author', 'category').order_by('-datetime_created', '-pk')
        if not self.request.user.is_superuser:
            queryset = queryset.filter(author=self.request.user)
        return queryset

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class BlogPageViewSet(MultipleObjectMixin, viewsets.ViewSet):
    schema = None
    throttle_classes = []
    paginate_by = 9
    context_object_name = "post_list"

    def list(self, request, category_name=None):
        posts = Post.objects.filter(status="pub").order_by("-datetime_modified")
        category = request.GET.get("category", "")
        if category:
            posts = posts.filter(category__name=category)
        if request.GET.get("free_resources") == "true":
            posts = posts.filter(is_free_resource=True)
        context = self.get_context_data(object_list=posts)
        context.update(
            categories=BlogCategory.objects.all(),
            selected_category=category,
            react_page="blog-list",
            react_page_title=_("Posts"),
        )
        return render(request, "react_page.html", context)

    def retrieve(self, request, slug):
        post = get_object_or_404(Post.objects.select_related("author"), slug=slug, status="pub")
        return render(request, "react_page.html", {
            "post": post,
            "react_page": "blog-detail",
            "react_page_title": post.title,
            "react_blog_slug": post.slug,
            "react_blog_author": str(post.author),
            "react_blog_pdf": post.pdf.url if post.pdf else "",
            "react_blog_pdf_name": post.pdf_filename,
        })


@method_decorator(csrf_protect, name="dispatch")
@method_decorator(login_required, name="dispatch")
class BlogEditorPageViewSet(viewsets.ViewSet):
    schema = None
    throttle_classes = []

    def create_post(self, request):
        if not request.user.is_staff:
            raise PermissionDenied
        return self.edit_form(request)

    def update_post(self, request, pk):
        return self.edit_form(request, self.editable_post(request, pk))

    def delete_post(self, request, pk):
        post = self.editable_post(request, pk)
        form = Form(request.POST if request.method == "POST" else None)
        if form.is_bound and form.is_valid():
            post.delete()
            return redirect("post-list")
        return render(request, "react_page.html", {
            "post": post,
            "form": form,
            "react_page": "blog-delete",
            "react_page_title": _("Delete post"),
            "react_delete_title": post.title,
            "react_delete_url": post.get_absolute_url(),
            "react_csrf_token": get_token(request),
        })

    def create_category(self, request):
        if not request.user.is_staff:
            raise PermissionDenied
        form = CategoryForm(request.POST if request.method == "POST" else None)
        if form.is_bound and form.is_valid():
            form.save()
            return redirect("post-create")
        return render(request, "react_page.html", {
            "form": form,
            "react_page": "blog-category-create",
            "react_page_title": _("Create category"),
            "react_category_error": " ".join(
                error["message"] for errors in form.errors.get_json_data().values() for error in errors
            ),
        })

    def editable_post(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        if request.user.pk != post.author_id and not request.user.is_superuser:
            raise PermissionDenied
        return post

    def edit_form(self, request, post=None):
        form_kwargs = {"instance": post}
        if request.method == "POST":
            form_kwargs.update(data=request.POST, files=request.FILES)
        form = PostForm(**form_kwargs)
        if form.is_bound and form.is_valid():
            if post is None:
                form.instance.author = request.user
            return redirect(form.save())
        return render(request, "react_page.html", {
            "post": post,
            "form": form,
            "react_page": "blog-editor",
            "react_page_title": _("Edit post") if post else _("Create post"),
            "react_editor_form": form,
            "react_data": {
                "editing": post is not None,
                "staff": request.user.is_staff,
                "csrfToken": get_token(request),
                "values": {
                    name: form[name].value()
                    for name in ("title", "slug", "category", "status", "is_free_resource")
                },
                "categories": list(BlogCategory.objects.values("id", "name").order_by("name", "pk")),
                "errors": [str(error) for errors in form.errors.values() for error in errors],
                "pdfName": post.pdf_filename if post else "",
            },
        })
