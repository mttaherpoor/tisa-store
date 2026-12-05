from django.db.models import Prefetch
from django.utils.translation import gettext as _
from django.views.generic import DetailView, ListView

from config.viewsets import PublicViewSet

from .models import LearningPath, LearningStep
from .serializers import PathSerializer


class ActiveLearningPathMixin:
    """Limit public views to active learning paths."""

    def get_queryset(self):
        return (LearningPath.objects.filter(is_active=True).order_by("order", "title"))


class LearningPathListView(ActiveLearningPathMixin, ListView):
    model = LearningPath
    template_name = "react_page.html"
    context_object_name = "learning_paths"
    paginate_by = 12

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page="learning-paths", react_page_title=_("Learning Paths"))
        return context


class LearningPathDetailView(ActiveLearningPathMixin, DetailView):
    model = LearningPath
    template_name = "react_page.html"
    context_object_name = "learning_path"
    slug_field = "slug"
    slug_url_kwarg = "slug"

    def get_queryset(self):
        return (super().get_queryset().prefetch_related("steps__course"))

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(react_page="learning-path-detail", react_page_title=self.object.title,
                       react_learning_slug=self.object.slug)
        return context


# Public read-only API

class PathViewSet(PublicViewSet):
    queryset = LearningPath.objects.filter(is_active=True).order_by("order", "title").prefetch_related(
        Prefetch("steps", queryset=LearningStep.objects.select_related("course__category").order_by("order", "pk"))
    )
    serializer_class = PathSerializer
    lookup_field = "slug"
