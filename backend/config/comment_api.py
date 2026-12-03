from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle


class CommentActionMixin:
    """List approved comments and accept moderated submissions on a public object."""

    http_method_names = ('get', 'post', 'head', 'options')
    throttle_scope = 'comment'
    comment_serializer_class = None
    comment_parent_field = None

    def get_serializer_class(self):
        if self.action in ('comments', 'submit_comment'):
            return self.comment_serializer_class
        return super().get_serializer_class()

    def get_permissions(self):
        if self.action == 'submit_comment':
            return [IsAuthenticated()]
        return super().get_permissions()

    def get_throttles(self):
        throttles = super().get_throttles()
        if self.action == 'submit_comment':
            throttles.append(ScopedRateThrottle())
        return throttles

    def comments(self, request, *args, **kwargs):
        parent = self.get_object()
        comments = parent.comments.filter(active=True).select_related('author').order_by('-datetime_created', '-pk')
        page = self.paginate_queryset(comments)
        if page is not None:
            return self.get_paginated_response(self.comment_serializer_class(page, many=True).data)
        return Response(self.comment_serializer_class(comments, many=True).data)

    def submit_comment(self, request, *args, **kwargs):
        parent = self.get_object()
        serializer = self.comment_serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(author=request.user, **{self.comment_parent_field: parent})
        return Response(serializer.data, status=status.HTTP_201_CREATED)
