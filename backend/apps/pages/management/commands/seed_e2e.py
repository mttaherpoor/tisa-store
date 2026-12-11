from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from allauth.account.models import EmailAddress

from apps.blog.models import Category as BlogCategory, Post
from apps.learning.models import LearningPath
from apps.pages.models import FAQ
from apps.products.models import Category, Product


class Command(BaseCommand):
    help = 'Seed isolated browser-test fixtures; refuses normal application settings.'

    def handle(self, **options):
        if not getattr(settings, 'TISA_E2E', False):
            raise CommandError('Use config.setting.test with TISA_E2E=1 with its isolated database.')
        user, _ = get_user_model().objects.get_or_create(username='e2e-buyer', defaults={'email':'e2e@example.test'})
        user.set_password('tisa-e2e-only-123')
        user.save()
        EmailAddress.objects.update_or_create(user=user, email=user.email, defaults={'verified':True,'primary':True})
        staff, _ = get_user_model().objects.get_or_create(
            username='e2e-editor', defaults={'email': 'e2e-editor@example.test', 'is_staff': True},
        )
        staff.set_password('tisa-e2e-only-123')
        staff.save(update_fields=['password'])
        EmailAddress.objects.update_or_create(user=staff, email=staff.email, defaults={'verified': True, 'primary': True})
        blog_category, _ = BlogCategory.objects.get_or_create(name='E2E Blog')
        Post.objects.update_or_create(slug='e2e-article', defaults={
            'title': 'E2E Article', 'text': '<p>Article content</p>',
            'category': blog_category, 'author': staff, 'status': 'pub',
        })
        category, _ = Category.objects.get_or_create(title='E2E GIS')
        Product.objects.update_or_create(slug='e2e-gis', defaults={'title':'E2E GIS Course','category':category,'price':500,'inventory':10,'active':True,'description':'Learn GIS through projects.'})
        FAQ.objects.get_or_create(question='چطور شروع کنم؟', defaults={'answer':'یک دوره را انتخاب کنید.'})
        LearningPath.objects.get_or_create(slug='e2e-path', defaults={'title':'E2E Learning Path','description':'A practical path.'})
