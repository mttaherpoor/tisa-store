from django.urls import path

from .views import LearningPageViewSet

urlpatterns = [
    path("", LearningPageViewSet.as_view({"get": "list"}), name="learning_path_list"),
    path("<slug:slug>/", LearningPageViewSet.as_view({"get": "retrieve"}), name="learning_path_detail"),
]
