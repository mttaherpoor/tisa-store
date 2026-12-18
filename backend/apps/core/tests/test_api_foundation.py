from rest_framework.exceptions import ValidationError

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from config.api import api_exception_handler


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

    def login_as_staff(self):
        user = get_user_model().objects.create_user(mobile='09120000001', is_staff=True)
        self.client.force_login(user)

    def test_openapi_schema_is_generated(self):
        self.login_as_staff()
        response = self.client.get(reverse("apis:schema"), HTTP_ACCEPT="application/json")

        self.assertEqual(response.status_code, 200)
        schema = response.json()
        self.assertEqual(schema["info"]["title"], "TisaVista API")
        self.assertIn("/api/v1/health/", schema["paths"])

    def test_api_routes_are_versioned_once(self):
        expected = {
            'apis:root': '/api/v1/',
            'apis:me': '/api/v1/me/',
            'apis:health': '/api/v1/health/',
            'apis:ready': '/api/v1/ready/',
            'apis:schema': '/api/v1/schema/',
            'apis:swagger-ui': '/api/v1/docs/',
            'apis:redoc': '/api/v1/redoc/',
        }
        for name, path in expected.items():
            with self.subTest(name=name):
                self.assertEqual(reverse(name), path)

    def test_default_router_supports_format_suffixes(self):
        self.assertEqual(reverse('apis:blog:blog-category-list'), '/api/v1/blog-categories/')
        response = self.client.get('/api/v1/blog-categories.json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'application/json')

    def test_api_documentation_pages_are_available(self):
        self.login_as_staff()
        swagger = self.client.get(reverse("apis:swagger-ui"))
        redoc = self.client.get(reverse("apis:redoc"))

        self.assertEqual(swagger.status_code, 200)
        self.assertEqual(redoc.status_code, 200)

    def test_docs_and_schema_require_staff_for_both_url_forms(self):
        user = get_user_model().objects.create_user(mobile='09120000002')
        paths = ('/api/v1/schema', '/api/v1/docs', '/api/v1/schema/', '/api/v1/docs/', '/api/v1/redoc/')
        for path in paths:
            with self.subTest(path=path, user='anonymous'):
                self.assertEqual(self.client.get(path).status_code, 403)
        self.client.force_login(user)
        for path in paths:
            with self.subTest(path=path, user='non-staff'):
                self.assertEqual(self.client.get(path).status_code, 403)
        user.is_staff = True
        user.save(update_fields=['is_staff'])
        for path in paths:
            with self.subTest(path=path, user='staff'):
                self.assertEqual(self.client.get(path).status_code, 200)

    def test_admin_remains_at_original_path(self):
        self.assertEqual(reverse('admin:index'), '/admin/')
        self.assertEqual(self.client.get('/admin/').status_code, 302)

    def test_session_authentication_is_the_only_default(self):
        self.assertEqual(
            settings.REST_FRAMEWORK["DEFAULT_AUTHENTICATION_CLASSES"],
            ["rest_framework.authentication.SessionAuthentication"],
        )

    def test_api_uses_shared_exception_handler(self):
        self.assertEqual(
            settings.REST_FRAMEWORK["EXCEPTION_HANDLER"],
            "config.api.api_exception_handler",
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
