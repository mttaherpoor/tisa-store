from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from django.urls import reverse


class ApiRootView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = []

    @extend_schema(operation_id="api_root", tags=["system"], responses={200: dict})
    def get(self, request):
        return Response(
            {
                "version": "v1",
                "health": request.build_absolute_uri(reverse("apis:health")),
                "schema": request.build_absolute_uri(reverse("apis:schema")),
                "docs": request.build_absolute_uri(reverse("apis:swagger-ui")),
            }
        )


class HealthCheckView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = []

    @extend_schema(
        operation_id="api_health",
        tags=["system"],
        responses={200: dict},
    )
    def get(self, request):
        return Response({"status": "ok", "api_version": "v1"})
