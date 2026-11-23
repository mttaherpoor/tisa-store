from django.views.generic import DetailView, ListView

from .models import LearningPath


class ActiveLearningPathMixin:
    """Limit public views to active learning paths."""

    def get_queryset(self):
        return (LearningPath.objects.filter(is_active=True).order_by("order", "title"))


class LearningPathListView(ActiveLearningPathMixin, ListView):
    model = LearningPath
    template_name = "learning/learning_path_list.html"
    context_object_name = "learning_paths"
    paginate_by = 12


class LearningPathDetailView(ActiveLearningPathMixin, DetailView):
    model = LearningPath
    template_name = "learning/learning_path_detail.html"
    context_object_name = "learning_path"
    slug_field = "slug"
    slug_url_kwarg = "slug"

    def get_queryset(self):
        return (super().get_queryset().prefetch_related("steps__course"))


# Public read-only API
from config.viewsets import PublicViewSet
from rest_framework.exceptions import ValidationError
from drf_spectacular.utils import extend_schema_view, extend_schema, OpenApiParameter
from django.db.models import Prefetch
from .models import LearningPath, LearningStep
from products.serializers import ProductSerializer
from .serializers import StepSerializer, PathSerializer

class PathViewSet(PublicViewSet):
    queryset = LearningPath.objects.filter(is_active=True).order_by("order", "pk").prefetch_related(
        Prefetch("steps", queryset=LearningStep.objects.select_related("course__category").order_by("order", "pk"))
    )
    serializer_class = PathSerializer
    lookup_field = "slug"
