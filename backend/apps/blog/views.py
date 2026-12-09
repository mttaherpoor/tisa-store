from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view, inline_serializer
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser, IsAuthenticated

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.contrib.auth.mixins import LoginRequiredMixin, UserPassesTestMixin
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.urls import reverse_lazy
from django.utils.decorators import method_decorator
from django.utils.translation import gettext as _
from django.views import generic

from typing import ClassVar

from config.comment_api import CommentActionMixin
from config.viewsets import PublicViewSet

from .forms import CategoryForm, CommentForm, PostForm
from .models import Category, Category as BlogCategory, Comment, Post
from .serializers import BlogCategorySerializer, ManagedPostSerializer, PostCommentSerializer, PostSerializer


class PostListView(generic.ListView):
    model = Post
    template_name = "react_page.html"
    context_object_name = "post_list"
    paginate_by = 9


    # def get_queryset(self):
    #     return Post.objects.filter(status="pub").order_by(
    #         "-datetime_modified"
    #     )  # - desc

    def get_queryset(self):
        queryset = Post.objects.filter(status="pub").order_by("-datetime_modified")
        category_name = self.request.GET.get("category")  # <-- from URL query (?category=)

        if category_name:
            queryset = queryset.filter(category__name=category_name)
        if self.request.GET.get("free_resources") == "true":
            queryset = queryset.filter(is_free_resource=True)

        return queryset

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["categories"] = Category.objects.all()
        context["selected_category"] = self.request.GET.get("category", "")
        context.update(react_page="blog-list", react_page_title=_("Posts"))
        return context


class PostDetailView(generic.DetailView):
    model = Post
    template_name = "react_page.html"
    context_object_name = "post"

    def get_queryset(self):
        return Post.objects.filter(status="pub")

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["comment_form"] = CommentForm()
        context["comments"] = Comment.objects.filter(post=self.object, active=True)
        context.update(react_page="blog-detail", react_page_title=self.object.title, react_blog_slug=self.object.slug)
        context.update(react_blog_author=str(self.object.author), react_blog_pdf=self.object.pdf.url if self.object.pdf else '',
                       react_blog_pdf_name=self.object.pdf_filename)
        return context



class PostEditorContext:
    template_name = "react_page.html"

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        form = context["form"]
        context.update(
            react_page="blog-editor",
            react_page_title=_("Edit post") if self.object else _("Create post"),
            react_editor_form=form,
            react_data={
                "editing": self.object is not None,
                "staff": self.request.user.is_staff,
                "csrfToken": get_token(self.request),
                "values": {name: form[name].value() for name in ("title", "slug", "category", "status", "is_free_resource")},
                "categories": list(Category.objects.values("id", "name").order_by("name", "pk")),
                "errors": [str(error) for errors in form.errors.values() for error in errors],
                "pdfName": self.object.pdf_filename if self.object else "",
            },
        )
        return context


class PostCreateView(LoginRequiredMixin, UserPassesTestMixin, PostEditorContext, generic.CreateView):
    form_class = PostForm

    def form_valid(self, form):
        form.instance.author = self.request.user
        return super().form_valid(form)


    def test_func(self):
        return self.request.user.is_staff


class PostUpdateView(LoginRequiredMixin, UserPassesTestMixin, PostEditorContext, generic.UpdateView):
    model = Post
    form_class = PostForm

    def test_func(self):
        post = self.get_object()

        return self.request.user == post.author or self.request.user.is_superuser


class PostDeleteView(LoginRequiredMixin, UserPassesTestMixin, generic.DeleteView):
    model = Post
    template_name = "react_page.html"
    success_url = reverse_lazy("post-list")

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page="blog-delete", react_page_title=_("Delete post"),
                       react_delete_title=self.object.title, react_delete_url=self.object.get_absolute_url(),
                       react_csrf_token=get_token(self.request))
        return context

    def test_func(self):
        post = self.get_object()

        return self.request.user == post.author or self.request.user.is_superuser


# class CommentCreateView(generic.CreateView):
#     model = Comment
#     form_class = CommentForm

#     # def get_success_url(self):
#     #     return reverse('product-list')

#     def form_valid1(self, form):
#         obj = form.save(commit=False)
#         obj.author = self.request.user

#         post_slug = self.kwargs["slug"]
#         post = get_object_or_404(Post, slug=post_slug)
#         obj.post = post
#         # obj.save()

#         # return redirect(post.get_absolute_url())
#         return super().form_valid(form)


#     def form_valid(self, form):
#         post = get_object_or_404(Post, slug=self.kwargs["slug"])
#         comment = form.save(commit=False)
#         comment.author = self.request.user
#         comment.post = post
#         comment.save()
#         messages.success(self.request, _("Comment successfully created"))
#         return redirect(post.get_absolute_url())



@method_decorator(login_required, name="dispatch")
class CommentCreateView(generic.CreateView):
    model = Comment
    form_class = CommentForm

    # def get_success_url(self):
    #     return reverse('product-list')

    def form_valid(self, form):
        obj = form.save(commit=False)
        obj.author = self.request.user

        post_slug = self.kwargs["slug"]
        post = get_object_or_404(Post, slug=post_slug, status="pub")
        obj.post = post

        messages.success(self.request, _("Comment successfully created"))

        return super().form_valid(form)

class CategoryCreateView(LoginRequiredMixin, UserPassesTestMixin, generic.CreateView):
    form_class = CategoryForm
    template_name = "react_page.html"
    success_url = reverse_lazy("post-create")

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page="blog-category-create", react_page_title=_("Create category"))
        if context['form'].errors:
            context['react_category_error'] = ' '.join(context['form'].errors.get_json_data()[key][0]['message'] for key in context['form'].errors)
        return context

    # def form_valid(self, form):

    #     return redirect(self.request.META.get('HTTP_REFERER', '/'))


    def test_func(self):
        return self.request.user.is_staff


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
