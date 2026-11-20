from rest_framework.pagination import PageNumberPagination


class DefaultPageNumberPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100

from rest_framework.exceptions import ErrorDetail
from rest_framework.views import exception_handler


def _first_error_message(value):
    if isinstance(value, dict):
        for nested in value.values():
            return _first_error_message(nested)
    if isinstance(value, (list, tuple)) and value:
        return _first_error_message(value[0])
    return str(value)


def _first_error_code(value):
    if isinstance(value, dict):
        for nested in value.values():
            return _first_error_code(nested)
    if isinstance(value, (list, tuple)) and value:
        return _first_error_code(value[0])
    if isinstance(value, ErrorDetail):
        return value.code
    return "error"


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    details = response.data
    response.data = {
        "error": {
            "code": _first_error_code(details),
            "message": _first_error_message(details),
            "details": details,
        }
    }
    return response

from rest_framework import viewsets, filters
from rest_framework.permissions import AllowAny
from rest_framework.exceptions import ValidationError

class PublicViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter]
    search_fields = ["title"]
    http_method_names = ["get", "head", "options"]

    def get_queryset(self):
        queryset = super().get_queryset()
        if "category" in self.request.query_params and hasattr(queryset.model, "category"):
            value = self.request.query_params["category"]
            if not value.isascii() or not value.isdigit() or len(value) > 10:
                raise ValidationError({"category": "Expected a category ID."})
            queryset = queryset.filter(category_id=int(value))
        return queryset
