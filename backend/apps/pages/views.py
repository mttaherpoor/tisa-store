from drf_spectacular.utils import extend_schema
from rest_framework import mixins, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from django.conf import settings
from django.contrib import messages
from django.core.mail import EmailMessage
from django.http import HttpResponse
from django.shortcuts import redirect, render
from django.urls import reverse, reverse_lazy
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect

from typing import ClassVar

from apps.blog.models import Post
from apps.learning.models import LearningPath
from apps.products.models import Product
from config.viewsets import PublicViewSet

from .forms import ContactForm
from .models import FAQ
from .serializers import ContactMessageResponseSerializer, ContactMessageSerializer, FAQSerializer


@method_decorator(csrf_protect, name='dispatch')
class PublicPageViewSet(viewsets.ViewSet):
    schema = None
    throttle_classes: ClassVar = []
    permission_classes: ClassVar = [AllowAny]

    def home(self, request):
        context = {
            'products': Product.objects.filter(active=True).select_related('category').order_by('-datetime_created', '-pk')[:3],
            'posts': Post.objects.filter(status='pub', is_free_resource=True).order_by('-datetime_created', '-pk')[:3],
            'faqs': FAQ.objects.all(),
            'featured_learning_paths': LearningPath.objects.filter(is_active=True).order_by('order', 'title')[:3],
        }
        return render(request, 'pages/home.html', context)

    def about(self, request):
        return render(request, 'pages/aboutus.html')

    def contact(self, request):
        form = ContactForm(request.POST if request.method == 'POST' else None)
        if request.method == 'POST' and form.is_valid():
            form.save()
            messages.success(request, 'Your message has been sent successfully!')
            return redirect('contactus')
        return render(request, 'pages/contactus.html', {
            'form': form,
            'signup_url': reverse_lazy('account_signup'),
        })


@method_decorator(csrf_protect, name='dispatch')
class ContactMessageViewSet(mixins.CreateModelMixin, viewsets.GenericViewSet):
    permission_classes = (AllowAny,)
    serializer_class = ContactMessageSerializer
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = 'contact'

    @extend_schema(responses={201: ContactMessageResponseSerializer})
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        EmailMessage(
            subject=f"New Contact Message from {data['name']}",
            body=data['message'],
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=['tisavista@gmail.com'],
            reply_to=[data['email']],
        ).send()
        return Response({'detail': 'Message sent.'}, status=201)


# Public read-only API
class FAQViewSet(PublicViewSet):
    queryset = FAQ.objects.order_by("order", "pk")
    serializer_class = FAQSerializer
    search_fields: ClassVar = ["question", "answer"]


def robots_txt(request):
    return HttpResponse('User-agent: *\nDisallow: /api/v1/site/accounts/\nDisallow: /api/v1/site/cart/\nDisallow: /api/v1/site/order/\nDisallow: /api/v1/site/payment/\nDisallow: /admin/\nSitemap: ' + settings.SITE_URL.rstrip('/') + reverse('sitemap') + '\n', content_type='text/plain')
