from django.conf import settings
from django.contrib import messages
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.forms import PasswordChangeForm
from django.contrib.auth.mixins import LoginRequiredMixin
from django.http import Http404, JsonResponse
from django.shortcuts import get_object_or_404,render
from django.views import View
from django.views.generic import TemplateView

import boto3

from products.models import Video, VideoFile
from orders.models import Order,OrderItem

from .forms import ProfileForm,TicketForm
from .models import Ticket

class ProfileDetailView(LoginRequiredMixin, TemplateView):
    template_name = "core/profile.html"

    def get_context_data(self, **kwargs):
        user = self.request.user
        context = super().get_context_data(**kwargs)

        # فرم‌ها
        context["form"] = ProfileForm(instance=user)
        context["ticket_form"] = TicketForm()
        context["password_form"] = PasswordChangeForm(user=user)

        # سفارش‌ها با prefetch برای آیتم‌ها و محصولاتشان
        context["orders"] = (
            Order.objects.filter(user=user, is_paid=True)
            .prefetch_related("items__product")  # prefetch همه آیتم‌ها و محصولاتشان
            .order_by("-datetime_created")
        )

        context["wishlist_items"] = (
            user.wishlist.select_related("product")
            .filter(product__active=True)
            .order_by("-datetime_created")
        )
        context["tickets"] = Ticket.objects.filter(user=user).order_by("-datetime_created")
        context["paid_orders_count"] = context["orders"].count()
        context["wishlist_count"] = context["wishlist_items"].count()
        context["open_tickets_count"] = context["tickets"].exclude(
            status=Ticket.TICKET_STATUS_CLOSED
        ).count()

        return context

    def post(self, request, *args, **kwargs):

        # 1️⃣ تغییر رمز عبور
        if "new_password1" in request.POST:
            password_form = PasswordChangeForm(user=request.user, data=request.POST)
            if password_form.is_valid():
                user = password_form.save()
                update_session_auth_hash(request, user)
                messages.success(request, "رمز عبور شما با موفقیت تغییر یافت.")
            else:
                messages.error(request, "خطا در تغییر رمز عبور.")
            return self.get(request, *args, **kwargs)

        # 2️⃣ ارسال تیکت
        if "subject" in request.POST:
            ticket_form = TicketForm(request.POST)
            if ticket_form.is_valid():
                ticket = ticket_form.save(commit=False)
                ticket.user = request.user
                ticket.save()
                messages.success(request, "تیکت شما با موفقیت ثبت شد. پشتیبانی به زودی پاسخ می‌دهد.")
            else:
                messages.error(request, "خطایی رخ داد. لطفاً فرم تیکت را بررسی کنید.")
            return self.get(request, *args, **kwargs)

        # 3️⃣ فرم پروفایل
        form = ProfileForm(request.POST, request.FILES, instance=request.user)
        if form.is_valid():
            form.save()
            messages.success(request, "پروفایل شما با موفقیت به‌روزرسانی شد.")
        else:
            messages.error(request, "خطا! اطلاعات پروفایل معتبر نیست.")

        return self.get(request, *args, **kwargs)


class VideoDownloadURLView(LoginRequiredMixin, View):

    def get(self, request, file_id):
        from .services import purchased_file, download_link
        file = purchased_file(request.user, file_id)
        from rest_framework.exceptions import APIException
        try:
            response = JsonResponse({'download_url': download_link(file)})
        except APIException as exc:
            response = JsonResponse({'error': str(exc.detail)}, status=exc.status_code)
        response['Cache-Control'] = 'no-store'
        return response


class VideoFilesListView(LoginRequiredMixin, View):
    template_name = "core/video_files_list.html"

    def get(self, request, order_item_id):
        order_item = get_object_or_404(
            OrderItem,
            id=order_item_id,
            order__user=request.user,
            order__is_paid=True,
        )

        videos = Video.objects.filter(product=order_item.product).prefetch_related("files")

        if not videos.exists():
            raise Http404("ویدیویی برای این محصول یافت نشد.")

        video_files = VideoFile.objects.filter(video__in=videos)

        if not video_files.exists():
            raise Http404("فایلی برای این ویدیو یافت نشد.")

        return render(request,self.template_name,{
                "product": order_item.product,
                "video_files": video_files,
            },
        )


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
                "orders": request.build_absolute_uri(reverse("apis:orders:order-list")),
                "me": request.build_absolute_uri(reverse("apis:me")),
                "cart": request.build_absolute_uri(reverse("apis:cart:cart-list")),
                "tickets": request.build_absolute_uri(reverse("apis:core:ticket-list")),
                "wishlist": request.build_absolute_uri(reverse("apis:products:wishlist-list")),
                "health": request.build_absolute_uri(reverse("apis:health")),
                "schema": request.build_absolute_uri(reverse("apis:schema")),
                "docs": request.build_absolute_uri(reverse("apis:swagger-ui")),
                "resources": {
                    name: request.build_absolute_uri(reverse(f"apis:{app}:{name}-list"))
                    for app, name in (("products", "product"), ("products", "product-category"), ("blog", "post"), ("blog", "blog-category"), ("learning", "learning-path"), ("pages", "faq"))
                },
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


from django.middleware.csrf import get_token
from rest_framework import generics, mixins, viewsets
from rest_framework.permissions import IsAuthenticated
from .serializers import ProfileSerializer, TicketSerializer


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'patch', 'head', 'options']

    def get_object(self):
        get_token(self.request)
        return self.request.user


class TicketViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin,
                    mixins.CreateModelMixin, viewsets.GenericViewSet):
    queryset = Ticket.objects.none()
    serializer_class = TicketSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Ticket.objects.none()
        return Ticket.objects.filter(user=self.request.user).order_by('-datetime_created', '-pk')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


from django.views.decorators.cache import never_cache
from django.utils.decorators import method_decorator
from rest_framework.decorators import action
from drf_spectacular.utils import extend_schema
from .serializers import DownloadLinkSerializer
from .services import purchased_file, download_link


@method_decorator(never_cache, name='dispatch')
class PurchasedFileViewSet(viewsets.GenericViewSet):
    lookup_value_regex = r'[0-9]+'
    queryset = VideoFile.objects.none()
    permission_classes = [IsAuthenticated]
    serializer_class = DownloadLinkSerializer

    @extend_schema(request=None, responses=DownloadLinkSerializer)
    @action(detail=True, methods=['post'])
    def download(self, request, pk=None):
        file = purchased_file(request.user, pk)
        return Response({'download_url': download_link(file), 'expires_in': 600})


class ReadinessView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = []

    @extend_schema(operation_id='api_readiness', tags=['system'], responses={200: dict, 503: dict})
    def get(self, request):
        from django.db import connection, DatabaseError
        try:
            with connection.cursor() as cursor:
                cursor.execute('SELECT 1')
        except DatabaseError:
            return Response({'status': 'unavailable'}, status=503)
        return Response({'status': 'ready'})
