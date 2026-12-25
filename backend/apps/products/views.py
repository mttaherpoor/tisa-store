from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view, inline_serializer
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from typing import ClassVar

from config.comment_api import CommentActionMixin
from config.viewsets import PublicViewSet

from .models import Category as ProductCategory, Product, Wishlist
from .serializers import ProductCategorySerializer, ProductCommentSerializer, ProductSerializer, WishlistSerializer


# Public read-only API
@extend_schema_view(
    list=extend_schema(parameters=[OpenApiParameter("category", int), OpenApiParameter("category_title", str)]),
)
class ProductViewSet(CommentActionMixin, PublicViewSet):
    comment_serializer_class = ProductCommentSerializer
    comment_parent_field = "product"
    queryset = (
        Product.objects.filter(active=True).select_related("category", "instructor").order_by("-datetime_created", "-pk")
    )
    serializer_class = ProductSerializer
    lookup_field = "slug"
    search_fields: ClassVar = ["title", "description"]

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)
        if self.action == 'submit_comment' and not obj.purchased_by(request.user):
            raise PermissionDenied('فقط خریداران این دوره می‌توانند دیدگاه ثبت کنند.')

    def get_queryset(self):
        queryset = super().get_queryset()
        category_title = self.request.query_params.get("category_title")
        return queryset.filter(category__title=category_title) if category_title else queryset

    @extend_schema(responses=inline_serializer(name='PaginatedProductComments', fields={
        'count': serializers.IntegerField(),
        'next': serializers.URLField(allow_null=True),
        'previous': serializers.URLField(allow_null=True),
        'results': ProductCommentSerializer(many=True),
    }))
    @action(detail=True, methods=['get'], url_path='comments')
    def comments(self, request, *args, **kwargs):
        return super().comments(request, *args, **kwargs)

    @comments.mapping.post
    @extend_schema(request=ProductCommentSerializer, responses={201: ProductCommentSerializer})
    def submit_comment(self, request, *args, **kwargs):
        return super().submit_comment(request, *args, **kwargs)

class ProductCategoryViewSet(PublicViewSet):
    queryset = ProductCategory.objects.order_by("pk")
    serializer_class = ProductCategorySerializer



class WishlistViewSet(mixins.ListModelMixin, mixins.CreateModelMixin,
                      mixins.DestroyModelMixin, viewsets.GenericViewSet):
    queryset = Wishlist.objects.none()
    serializer_class = WishlistSerializer
    permission_classes: ClassVar = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Wishlist.objects.none()
        return (
            Wishlist.objects.filter(user=self.request.user, product__active=True)
            .select_related('product__category', 'product__instructor')
            .order_by('-datetime_created', '-pk')
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item, created = Wishlist.objects.get_or_create(user=request.user, product=serializer.validated_data['product'])
        return Response(self.get_serializer(item).data, status=201 if created else 200)
