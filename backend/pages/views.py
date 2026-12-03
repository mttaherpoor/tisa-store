from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from django.conf import settings
from django.contrib import messages
from django.http import HttpResponse
from django.shortcuts import redirect, render
from django.urls import reverse, reverse_lazy
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect

from blog.models import Post
from config.viewsets import PublicViewSet
from learning.models import LearningPath
from products.models import Product

from .forms import ContactForm
from .models import FAQ
from .serializers import FAQSerializer


@method_decorator(csrf_protect, name='dispatch')
class PublicPageViewSet(viewsets.ViewSet):
    schema = None
    throttle_classes = []
    permission_classes = [AllowAny]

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


# Public read-only API
class FAQViewSet(PublicViewSet):
    queryset = FAQ.objects.order_by("order", "pk")
    serializer_class = FAQSerializer
    search_fields = ["question", "answer"]


def robots_txt(request):
    return HttpResponse('User-agent: *\nDisallow: /api/v1/site/accounts/\nDisallow: /api/v1/site/cart/\nDisallow: /api/v1/site/order/\nDisallow: /api/v1/site/payment/\nDisallow: /admin/\nSitemap: ' + settings.SITE_URL.rstrip('/') + reverse('sitemap') + '\n', content_type='text/plain')
