from drf_spectacular.utils import extend_schema
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.utils.decorators import method_decorator
from django.utils.translation import gettext as _
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect

from typing import ClassVar

from apps.core.serializers import PurchasedFileSerializer
from apps.payment.services import start_payment
from apps.products.models import VideoFile

from .models import Order
from .serializers import CheckoutSerializer, FreeEnrollmentSerializer, OrderSerializer, PaymentStartSerializer
from .services import create_checkout, enroll_free


@method_decorator(login_required, name='dispatch')
@method_decorator(csrf_protect, name='dispatch')
class CheckoutPageViewSet(viewsets.ViewSet):
    schema = None
    throttle_classes: ClassVar = []
    def checkout(self, request):
        if not request.session.get('cart'):
            messages.warning(request, _('You can not proceed to checkout page because your cart is empty.'))
            return redirect('product-list')
        return render(request, "react_page.html", {
            "react_page": "checkout",
            "react_page_title": _("Checkout"),
        })



@method_decorator(never_cache, name='dispatch')
class OrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    lookup_value_regex = r'[0-9]+'
    queryset = Order.objects.none()
    serializer_class = OrderSerializer
    permission_classes: ClassVar = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Order.objects.none()
        return Order.objects.filter(user=self.request.user).prefetch_related('items__product').order_by('-datetime_created', '-pk')

    @extend_schema(request=CheckoutSerializer, responses={200: OrderSerializer, 201: OrderSerializer})
    @action(detail=False, methods=['post'])
    def checkout(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order, created = create_checkout(request, serializer.validated_data)
        return Response(OrderSerializer(order).data, status=201 if created else 200)

    @extend_schema(request=FreeEnrollmentSerializer, responses={204: None})
    @action(detail=False, methods=['post'])
    def enroll(self, request):
        serializer = FreeEnrollmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        enroll_free(request, serializer.validated_data['product_ids'])
        return Response(status=204)

    @extend_schema(request=None, responses=PaymentStartSerializer)
    @action(detail=True, methods=['post'])
    def pay(self, request, pk=None):
        order = self.get_object()
        return Response({'payment_url': start_payment(request, order.pk)})

    @extend_schema(responses=PurchasedFileSerializer(many=True), filters=False)
    @action(detail=True, methods=['get'], pagination_class=None)
    def files(self, request, pk=None):
        order = self.get_object()
        if not order.is_paid:
            raise PermissionDenied('دسترسی فایل پس از پرداخت فعال می‌شود.')
        files = VideoFile.objects.filter(video__product__order_items__order=order).select_related('video').distinct().order_by('pk')
        return Response(PurchasedFileSerializer(files, many=True).data)
