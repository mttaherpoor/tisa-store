from django.shortcuts import get_object_or_404, render
from django.utils.translation import gettext as _
from django.views.generic.list import MultipleObjectMixin
from rest_framework import viewsets

from django.db.models import Prefetch

from config.viewsets import PublicViewSet

from .models import LearningPath, LearningStep
from .serializers import PathSerializer


# Public read-only API

class PathViewSet(PublicViewSet):
    queryset = LearningPath.objects.filter(is_active=True).order_by("order", "title").prefetch_related(
        Prefetch(
            "steps", queryset=LearningStep.objects.select_related("course__category", "course__instructor").order_by("order", "pk")
        )
    )
    serializer_class = PathSerializer
    lookup_field = "slug"


class LearningPageViewSet(MultipleObjectMixin, viewsets.ViewSet):
    schema = None
    throttle_classes = []
    paginate_by = 12
    context_object_name = "learning_paths"

    def list(self, request):
        paths = LearningPath.objects.filter(is_active=True).order_by("order", "title")
        context = self.get_context_data(object_list=paths)
        context.update(react_page="learning-paths", react_page_title=_("Learning Paths"))
        return render(request, "react_page.html", context)

    def retrieve(self, request, slug):
        learning_path = get_object_or_404(LearningPath, slug=slug, is_active=True)
        return render(request, "react_page.html", {
            "learning_path": learning_path,
            "react_page": "learning-path-detail",
            "react_page_title": learning_path.title,
            "react_learning_slug": learning_path.slug,
        })
