from rest_framework import filters, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny

from typing import ClassVar


class PublicViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes: ClassVar = [AllowAny]
    filter_backends: ClassVar = [filters.SearchFilter]
    search_fields: ClassVar = ["title"]
    http_method_names: ClassVar = ["get", "head", "options"]

    def get_queryset(self):
        queryset = super().get_queryset()
        if "category" in self.request.query_params and hasattr(queryset.model, "category"):
            value = self.request.query_params["category"]
            if not value.isascii() or not value.isdigit() or len(value) > 10:
                raise ValidationError({"category": "Expected a category ID."})
            queryset = queryset.filter(category_id=int(value))
        return queryset
