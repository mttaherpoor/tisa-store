from django.urls import path

from .views import AccountPageViewSet

urlpatterns = [
    path("profile/", AccountPageViewSet.as_view({"get": "profile", "post": "update_profile"}), name="profile"),
    path('videos/<int:order_item_id>/', AccountPageViewSet.as_view({"get": "purchased_files"}), name='video-file-list'),
]
