from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import mixins, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect
from django.utils.decorators import method_decorator
from django.utils.translation import gettext as _
from django.views import generic
from django.views.decorators.csrf import csrf_protect

from config.viewsets import PublicViewSet

from .forms import CommentForm
from .models import Category, Category as ProductCategory, Comment, Product, Wishlist
from .serializers import ProductCategorySerializer, ProductSerializer, WishlistSerializer


class ProductListView(generic.ListView):
    # model = Product
    template_name = "products/product_list.html"
    context_object_name = "products"
    paginate_by = 9


    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["categories"] = Category.objects.all()
        context["search_query"] = self.request.GET.get("q", "")
        return context

    def get_queryset(self):
        queryset = Product.objects.filter(active=True)
        category_title = self.request.GET.get("category")

        if category_title:
            queryset = queryset.select_related('category').filter(category__title=category_title)

        # Filter by search query
        search_query = self.request.GET.get("q")
        if search_query:
            queryset = queryset.filter(
                Q(title__icontains=search_query) | Q(description__icontains=search_query)
            )

        return queryset.order_by("-datetime_created")


class ProductDetailView(generic.DetailView):
    model = Product
    template_name = "products/product_detail.html"
    context_object_name = "product"
    slug_field = "slug"
    slug_url_kwarg = "slug"

    def get_queryset(self):
        return Product.objects.filter(active=True)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["comment_form"] = CommentForm()
        return context


@method_decorator(login_required, name="dispatch")
class CommentCreateView(generic.CreateView):
    model = Comment
    form_class = CommentForm

    # def get_success_url(self):
    #     return reverse('product-list')

    def form_valid(self, form):
        obj = form.save(commit=False)
        obj.author = self.request.user

        product_slug = self.kwargs["slug"]
        product = get_object_or_404(Product, slug=product_slug, active=True)
        obj.product = product

        messages.success(self.request, _("Comment successfully created"))

        return super().form_valid(form)


@method_decorator(login_required, name='dispatch')
@method_decorator(csrf_protect, name='dispatch')
class WishlistPageViewSet(viewsets.ViewSet):
    schema = None
    throttle_classes = []
    permission_classes = [AllowAny]

    def add(self, request, product_id):
        product = get_object_or_404(Product, id=product_id, active=True)
        Wishlist.objects.get_or_create(user=request.user, product=product)
        return redirect(request.META.get('HTTP_REFERER', '/'))

    def remove(self, request, product_id):
        product = get_object_or_404(Product, id=product_id, active=True)
        Wishlist.objects.filter(user=request.user, product=product).delete()
        return redirect(request.META.get('HTTP_REFERER', '/'))


# Public read-only API
@extend_schema_view(list=extend_schema(parameters=[OpenApiParameter("category", int)]))
class ProductViewSet(PublicViewSet):
    queryset = Product.objects.filter(active=True).select_related("category").order_by("-datetime_created", "-pk")
    serializer_class = ProductSerializer
    lookup_field = "slug"

class ProductCategoryViewSet(PublicViewSet):
    queryset = ProductCategory.objects.order_by("pk")
    serializer_class = ProductCategorySerializer



class WishlistViewSet(mixins.ListModelMixin, mixins.CreateModelMixin,
                      mixins.DestroyModelMixin, viewsets.GenericViewSet):
    queryset = Wishlist.objects.none()
    serializer_class = WishlistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Wishlist.objects.none()
        return Wishlist.objects.filter(user=self.request.user, product__active=True).select_related('product__category').order_by('-datetime_created', '-pk')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item, created = Wishlist.objects.get_or_create(user=request.user, product=serializer.validated_data['product'])
        return Response(self.get_serializer(item).data, status=201 if created else 200)
