from django.contrib import messages
from django.urls import reverse_lazy
from django.views.generic import TemplateView
from django.views.generic.edit import FormView

from products.models import Product
from blog.models import Post
from learning.models import LearningPath

from .models import FAQ
from .forms import ContactForm 


class HomePageView(TemplateView):
    template_name = "pages/home.html"

    def get_context_data(self, **kwargs):
        products = Product.objects.filter(active=True).select_related("category").order_by("-datetime_created", "-pk")[:3]
        posts = Post.objects.filter(status="pub", is_free_resource=True).order_by("-datetime_created", "-pk")[:3]
        faqs = FAQ.objects.all()
        featured_learning = LearningPath.objects.filter(is_active=True).order_by("order", "title")[:3]

        context = super().get_context_data(**kwargs)
        context["products"] = products
        context["posts"] = posts
        context["faqs"] =faqs
        context["featured_learning_paths"] =featured_learning

        return context

class AboutUsPageView(TemplateView):
    template_name = "pages/aboutus.html"


class ContactUsPageView(FormView):
    template_name = "pages/contactus.html"
    form_class = ContactForm
    success_url = reverse_lazy('contactus')  # redirect after success

    def form_valid(self, form):
        # Process the form (save, send email, etc.)
        form.save()  # or custom logic
        messages.success(self.request, "Your message has been sent successfully!")
        return super().form_valid(form)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['signup_url'] = reverse_lazy('account_signup')  # example
        return context


# Public read-only API
from config.viewsets import PublicViewSet
from rest_framework.exceptions import ValidationError
from drf_spectacular.utils import extend_schema_view, extend_schema, OpenApiParameter
from django.db.models import Prefetch
from .models import FAQ
from .serializers import FAQSerializer

class FAQViewSet(PublicViewSet):
    queryset = FAQ.objects.order_by("order", "pk")
    serializer_class = FAQSerializer
    search_fields = ["question", "answer"]


from django.http import HttpResponse
from django.conf import settings


def robots_txt(request):
    return HttpResponse('User-agent: *\nDisallow: /accounts/\nDisallow: /cart/\nDisallow: /order/\nDisallow: /payment/\nDisallow: /admin/\nDisallow: /api/\nSitemap: ' + settings.SITE_URL.rstrip('/') + '/sitemap.xml\n', content_type='text/plain')
