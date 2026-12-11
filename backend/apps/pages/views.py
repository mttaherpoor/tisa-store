from drf_spectacular.utils import extend_schema
from rest_framework import mixins, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from django.conf import settings
from django.contrib import messages
from django.core.mail import EmailMessage
from django.http import HttpResponse, JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils.decorators import method_decorator
from django.utils.translation import gettext as _
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect

from typing import ClassVar

from apps.blog.context_processors import free_resources_url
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

    def robots(self, request):
        rules = [
            'User-agent: *',
            *(f'Disallow: {path}' for path in ('/accounts/', '/cart/', '/order/', '/payment/')),
            'Disallow: /admin/',
            'Sitemap: ' + settings.SITE_URL.rstrip('/') + reverse('sitemap'),
        ]
        return HttpResponse('\n'.join(rules) + '\n', content_type='text/plain')

    def courses(self, request):
        return render(request, 'react_page.html', {
            'react_page': 'products', 'react_page_title': _('Products'),
        })

    def course(self, request, slug):
        course = get_object_or_404(Product, slug=slug, active=True)
        return render(request, 'react_page.html', {
            'product': course,
            'react_page': 'product-detail', 'react_page_title': course.title,
            'react_product_slug': course.slug,
        })

    def home(self, request):
        return render(request, 'react_page.html', {
            'react_page': 'home',
            'react_page_title': _('TisaVista | Spatial Intelligence for Planning & Decision Support'),
            'home_products': Product.objects.filter(active=True).order_by('-datetime_created', '-pk')[:3],
            'home_posts': Post.objects.filter(status='pub', is_free_resource=True).order_by('-datetime_created', '-pk')[:3],
            'home_paths': LearningPath.objects.filter(is_active=True).order_by('order', 'title')[:3],
            'home_faqs': FAQ.objects.order_by('order', 'pk')[:100],
        })

    def about(self, request):
        return render(request, 'react_page.html', {'react_page': 'about', 'react_page_title': _('About Us')})

    def contact(self, request):
        form = ContactForm(request.POST if request.method == 'POST' else None)
        if request.method == 'POST' and form.is_valid():
            form.save()
            messages.success(request, 'Your message has been sent successfully!')
            return redirect('contactus')
        return render(request, 'react_page.html', {
            'form': form,
            'react_page': 'contact',
            'react_page_title': _('Contact Us'),
            'react_data': {
                'csrfToken': get_token(request),
                'values': {name: form[name].value() or '' for name in form.fields},
                'errors': {name: [str(error) for error in errors] for name, errors in form.errors.items()},
            },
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


class HomeContextViewSet(viewsets.ViewSet):
    schema = None
    throttle_classes: ClassVar = []
    permission_classes: ClassVar = [AllowAny]
    http_method_names: ClassVar = ["get"]

    @method_decorator(never_cache)
    def retrieve(self, request):
        user = request.user
        cart = request.session.get('cart', {})
        return JsonResponse({
            'accountName': (user.get_full_name() or user.username) if user.is_authenticated else '',
            'cartCount': sum(item['quantity'] for item in cart.values()),
            'freeResources': free_resources_url(request)['free_resources_url'],
            'messages': [{'text': str(message), 'tag': message.level_tag} for message in messages.get_messages(request)],
        })
