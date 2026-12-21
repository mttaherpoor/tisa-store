from django.contrib import messages
from django.contrib.auth import get_user_model
from django.contrib.messages.storage.base import Message
from django.contrib.messages.storage.cookie import MessageEncoder
from django.contrib.messages.storage.session import SessionStorage
from django.test import TestCase, override_settings

from apps.blog.models import Category as BlogCategory, Post
from apps.products.models import Category, Product


class HybridHomeTests(TestCase):
    @override_settings(MESSAGE_STORAGE='django.contrib.messages.storage.session.SessionStorage')
    def test_home_context_is_private_and_consumes_notices_once(self):
        user = get_user_model().objects.create_user(mobile='09120000001', first_name='Buyer')
        self.client.force_login(user)
        session = self.client.session
        session['cart'] = {'1': {'quantity': 2}}
        session[SessionStorage.session_key] = MessageEncoder().encode(
            [Message(messages.SUCCESS, 'Payment confirmed')]
        )
        session.save()

        response = self.client.get('/api/v1/home-context/')
        self.assertIn('no-store', response.headers['Cache-Control'])
        self.assertIn('Cookie', response.headers['Vary'])
        self.assertEqual(response.json(), {
            'accountName': 'Buyer',
            'accountImage': '',
            'cartCount': 1,
            'freeResources': '/blog/',
            'messages': [{'text': 'Payment confirmed', 'tag': 'success'}],
        })
        self.assertEqual(self.client.get('/api/v1/home-context/').json()['messages'], [])
        self.client.logout()
        guest = self.client.get('/api/v1/home-context/')
        self.assertEqual(guest.json()['accountName'], '')
        self.assertEqual(guest.json()['accountImage'], '')
        self.assertEqual(guest.json()['cartCount'], 0)
        self.assertNotIn('sessionid', guest.cookies)

    def test_account_image_is_available_only_to_its_owner(self):
        user = get_user_model().objects.create_user(mobile='09120000001')
        user.profile.profile_image = 'accounts/profile_image/avatar.png'
        user.profile.save()
        self.client.force_login(user)
        self.assertEqual(self.client.get('/api/v1/home-context/').json()['accountImage'], user.profile.profile_image.url)
        self.assertContains(self.client.get('/accounts/profile/'), f'data-account-image="{user.profile.profile_image.url}"')
        self.client.force_login(get_user_model().objects.create_user(mobile='09120000002'))
        self.assertEqual(self.client.get('/api/v1/home-context/').json()['accountImage'], '')
        self.assertNotContains(self.client.get('/accounts/profile/'), 'data-account-image')

    def test_account_menu_uses_full_name_or_mobile_on_both_page_types(self):
        user = get_user_model().objects.create_user(mobile='09120000001')
        self.client.force_login(user)
        for first, last, expected in [
            ('', '', user.mobile),
            ('', 'کریمی', 'کریمی'),
            ('سارا', 'کریمی', 'سارا کریمی'),
        ]:
            with self.subTest(first=first, last=last):
                user.first_name, user.last_name = first, last
                user.save(update_fields=['first_name', 'last_name'])
                self.assertEqual(self.client.get('/api/v1/home-context/').json()['accountName'], expected)
                self.assertContains(self.client.get('/accounts/profile/'), f'data-account-name="{expected}"')

    def test_fallback_hides_nonpublic_content_and_mounts_sections(self):
        category = Category.objects.create(title='Courses')
        for active in (True, False):
            Product.objects.create(title=f'product-{active}', slug=f'product-{active}', category=category, price=100, inventory=1, active=active)
        author = get_user_model().objects.create_user(mobile='09120000002')
        category = BlogCategory.objects.create(name='News')
        for status in ('pub', 'drf'):
            Post.objects.create(title=f'post-{status}', slug=status, author=author, category=category, status=status)
        response = self.client.get('/')
        self.assertContains(response, 'product-True')
        self.assertNotContains(response, 'product-False')
        self.assertContains(response, 'post-pub')
        self.assertNotContains(response, 'post-drf')
        for kind in ('products', 'posts', 'learning-paths', 'faqs'):
            self.assertContains(response, f'data-kind="{kind}"')
