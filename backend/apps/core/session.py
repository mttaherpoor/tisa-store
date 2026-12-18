from django.contrib.auth.backends import ModelBackend


class TelegramSessionBackend(ModelBackend):
    """Load Django sessions and permissions without accepting password credentials."""

    def authenticate(self, request, **credentials):
        return None
