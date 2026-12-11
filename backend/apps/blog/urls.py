from django.urls import path, re_path as rp

from .views import BlogEditorPageViewSet, BlogPageViewSet

urlpatterns = [
    path("", BlogPageViewSet.as_view({"get": "list"}), name="post-list"),

    path('posts/category/<str:category_name>/', BlogPageViewSet.as_view({"get": "list"}), name='post-list-by-category'),
    # path("<int:pk>/", BlogPageViewSet.as_view({"get": "retrieve"}), name="post_detail"),
    path("create/", BlogEditorPageViewSet.as_view({"get": "create_post", "post": "create_post"}), name="post-create"),
    path("<int:pk>/update/", BlogEditorPageViewSet.as_view({"get": "update_post", "post": "update_post"}), name="post_update"),
    path("<int:pk>/delete/", BlogEditorPageViewSet.as_view({"get": "delete_post", "post": "delete_post"}), name="post_delete"),
    path('add-category/', BlogEditorPageViewSet.as_view({"get": "create_category", "post": "create_category"}), name='category-create'),
    rp(r"^(?P<slug>[-\w\u0600-\u06FF]+)/$",BlogPageViewSet.as_view({"get": "retrieve"}),name="post_detail"),
]
