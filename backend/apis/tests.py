from django.conf import settings
from django.test import TestCase
from django.urls import reverse
from rest_framework.exceptions import ValidationError

from .exceptions import api_exception_handler


class ApiFoundationTests(TestCase):
    def test_versioned_api_root_is_discoverable(self):
        response = self.client.get(reverse("apis:root"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["version"], "v1")
        self.assertTrue(response.json()["health"].endswith(reverse("apis:health")))

    def test_health_endpoint_exposes_versioned_contract(self):
        response = self.client.get(reverse("apis:health"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok", "api_version": "v1"})

    def test_openapi_schema_is_generated(self):
        response = self.client.get(reverse("apis:schema"), HTTP_ACCEPT="application/json")

        self.assertEqual(response.status_code, 200)
        schema = response.json()
        self.assertEqual(schema["info"]["title"], "TisaVista API")
        self.assertIn("/api/v1/health/", schema["paths"])

    def test_api_documentation_pages_are_available(self):
        swagger = self.client.get(reverse("apis:swagger-ui"))
        redoc = self.client.get(reverse("apis:redoc"))

        self.assertEqual(swagger.status_code, 200)
        self.assertEqual(redoc.status_code, 200)

    def test_session_authentication_is_the_only_default(self):
        self.assertEqual(
            settings.REST_FRAMEWORK["DEFAULT_AUTHENTICATION_CLASSES"],
            ["rest_framework.authentication.SessionAuthentication"],
        )

    def test_api_uses_shared_exception_handler(self):
        self.assertEqual(
            settings.REST_FRAMEWORK["EXCEPTION_HANDLER"],
            "apis.exceptions.api_exception_handler",
        )

    def test_exception_handler_returns_stable_error_envelope(self):
        response = api_exception_handler(
            ValidationError({"title": ["This field is required."]}),
            {},
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["error"]["code"], "invalid")
        self.assertEqual(
            response.data["error"]["message"],
            "This field is required.",
        )
        self.assertIn("title", response.data["error"]["details"])
