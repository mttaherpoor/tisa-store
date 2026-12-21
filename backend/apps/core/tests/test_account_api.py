from rest_framework.test import APIClient

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import transaction
from django.test import TestCase

from io import BytesIO
from tempfile import TemporaryDirectory
from unittest.mock import patch

from PIL import Image

from apps.core.models import Profile, Ticket
from apps.products.models import Category, Product, Wishlist


class AccountApiTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.owner = User.objects.create_user(mobile='09120000001')
        self.other = User.objects.create_user(mobile='09120000002')
        category = Category.objects.create(title='Courses')
        self.product = Product.objects.create(title='GIS', slug='gis', category=category, price=500, inventory=10)
        self.client = APIClient(enforce_csrf_checks=True)

    def login(self):
        self.client.force_login(self.owner)
        self.client.get('/api/v1/me/')
        return {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}

    def test_private_endpoints_require_login(self):
        for path in ('me', 'tickets', 'wishlist'):
            self.assertEqual(self.client.get(f'/api/v1/{path}/').status_code, 403)

    def test_profile_ownership_and_readonly_mobile_roles(self):
        headers = self.login()
        response = self.client.patch('/api/v1/me/', {'first_name':'Updated', 'is_staff': True, 'mobile': '09120000222', 'id': self.other.pk}, format='json', **headers)
        self.assertEqual(response.status_code, 200)
        self.owner.refresh_from_db()
        self.assertEqual(self.owner.first_name, 'Updated')
        self.assertFalse(self.owner.is_staff)
        self.assertEqual(self.owner.mobile, '09120000001')
        self.assertNotIn('password', response.data)

    def test_profile_follows_user_lifecycle(self):
        user_id = self.owner.pk
        self.assertEqual(self.owner.profile.pk, user_id)
        self.owner.save()
        self.assertEqual(Profile.objects.filter(user_id=user_id).count(), 1)
        self.owner.delete()
        self.assertFalse(Profile.objects.filter(user_id=user_id).exists())
        self.assertTrue(Profile.objects.filter(user=self.other).exists())

    def test_deleting_profile_or_user_removes_photo_after_commit(self):
        with TemporaryDirectory() as directory, self.settings(MEDIA_ROOT=directory):
            for user, target in [(self.owner, self.owner.profile), (self.other, self.other)]:
                with self.subTest(target=type(target).__name__):
                    image = user.profile.profile_image
                    content = BytesIO()
                    Image.new('RGB', (8, 4)).save(content, 'PNG')
                    image.save('avatar.png', SimpleUploadedFile('avatar.png', content.getvalue()))
                    with self.captureOnCommitCallbacks(execute=True):
                        target.delete()
                        self.assertTrue(image.storage.exists(image.name))
                    self.assertFalse(image.storage.exists(image.name))

    def test_profile_deletion_preserves_shared_and_rolled_back_photos(self):
        name = 'accounts/profile_image/shared.png'
        Profile.objects.filter(user__in=[self.owner, self.other]).update(profile_image=name)
        with patch.object(self.owner.profile.profile_image.storage, 'delete') as delete:
            with self.captureOnCommitCallbacks(execute=True):
                self.owner.delete()
            delete.assert_not_called()
            with self.captureOnCommitCallbacks(execute=True), transaction.atomic():
                Profile.objects.filter(user=self.other).delete()
                transaction.set_rollback(True)
            delete.assert_not_called()

    def test_profile_photo_replace_and_remove(self):
        headers = self.login()
        image = BytesIO()
        Image.new('RGB', (8, 4)).save(image, 'PNG')

        def update(**fields):
            with self.captureOnCommitCallbacks(execute=True):
                response = self.client.patch('/api/v1/me/', fields, format='multipart', **headers)
            self.assertEqual(response.status_code, 200)
            self.owner.refresh_from_db()
            return self.owner.profile.profile_image

        with TemporaryDirectory() as directory, self.settings(MEDIA_ROOT=directory):
            first = update(profile_image=SimpleUploadedFile('avatar.png', image.getvalue()))
            self.assertTrue(first.storage.exists(first.name))
            self.assertEqual(update(first_name='Updated').name, first.name)
            self.assertEqual(self.owner.profile.image_data.url, first.url)
            self.assertEqual(self.client.get('/api/v1/me/').data['profile_image_alt'], 'Updated')
            second = update(profile_image=SimpleUploadedFile('avatar.png', image.getvalue()))
            self.assertFalse(first.storage.exists(first.name))
            self.assertTrue(second.storage.exists(second.name))
            self.assertFalse(update(profile_image=''))
            self.assertFalse(second.storage.exists(second.name))
            self.assertIsNone(self.client.get('/api/v1/me/').data['profile_image'])
            self.assertEqual(self.owner.profile.image_data.url, '')
            self.assertEqual(self.owner.profile.image_data.alt, '')

    def test_profile_photo_cleanup_skips_rollbacks_and_shared_files(self):
        profile = self.owner.profile
        image = 'accounts/profile_image/shared.png'
        Profile.objects.filter(user__in=[self.owner, self.other]).update(profile_image=image)
        profile.refresh_from_db()
        with patch.object(profile.profile_image.storage, 'delete') as delete:
            with self.captureOnCommitCallbacks(execute=True):
                profile.profile_image = ''
                profile.save()
            delete.assert_not_called()

            other = self.other.profile
            other.refresh_from_db()
            with self.captureOnCommitCallbacks(execute=True), transaction.atomic():
                other.profile_image = ''
                other.save()
                transaction.set_rollback(True)
            delete.assert_not_called()

            with self.captureOnCommitCallbacks(execute=True):
                other.save()
                delete.assert_not_called()
            delete.assert_called_once_with(image)

    def test_authenticated_mutations_require_csrf(self):
        self.login()
        for method, url, data in [('patch', '/api/v1/me/', {'first_name':'No'}), ('post','/api/v1/tickets/',{'subject':'other','message':'Hi'}), ('post','/api/v1/wishlist/',{'product_id': self.product.pk})]:
            response = getattr(self.client, method)(url, data, format='json')
            self.assertEqual(response.status_code, 403)

    def test_tickets_are_owned_and_admin_fields_readonly(self):
        headers = self.login()
        other = Ticket.objects.create(user=self.other, subject='other', message='Private')
        self.assertEqual(self.client.get(f'/api/v1/tickets/{other.pk}/').status_code, 404)
        response = self.client.post('/api/v1/tickets/', {'subject':'other','message':'Help', 'user':self.other.pk,'status':'c','admin_reply':'Injected'}, format='json', **headers)
        self.assertEqual(response.status_code, 201)
        ticket = Ticket.objects.get(pk=response.data['id'])
        self.assertEqual(ticket.user, self.owner)
        self.assertEqual(ticket.status, 'o')
        self.assertFalse(ticket.admin_reply)
        self.assertEqual(self.client.get('/api/v1/tickets/').data['count'], 1)

    def test_wishlist_is_idempotent_and_owner_scoped(self):
        headers = self.login()
        other = Wishlist.objects.create(user=self.other, product=self.product)
        for status in (201, 200):
            self.assertEqual(self.client.post('/api/v1/wishlist/', {'product_id':self.product.pk}, format='json', **headers).status_code, status)
        self.assertEqual(self.client.get('/api/v1/wishlist/').data['count'], 1)
        self.assertEqual(self.client.delete(f'/api/v1/wishlist/{other.pk}/', **headers).status_code, 404)
        self.product.active = False
        self.product.save()
        self.assertEqual(self.client.post('/api/v1/wishlist/', {'product_id':self.product.pk}, format='json', **headers).status_code, 400)

    def test_guest_cart_requires_csrf_and_uses_server_prices(self):
        url = '/api/v1/cart/'
        self.assertEqual(self.client.post(url, {'product_id':self.product.pk}, format='json').status_code, 403)
        self.client.get(url)
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        data = {'product_id':self.product.pk, 'quantity':1, 'price':1}
        response = self.client.post(url, data, format='json', **headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['total_price'], 500)
        self.assertEqual(APIClient().get(url).data['count'], 0)
        self.assertEqual(self.client.get(url).data['count'], 1)
        self.assertEqual(self.client.delete(f'{url}{self.product.pk}/', **headers).data['count'], 0)

    def test_cart_quantity_validation_and_clear(self):
        self.client.get('/api/v1/cart/')
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        for quantity in (0, -1, 2, 31):
            self.assertEqual(self.client.post('/api/v1/cart/', {'product_id':self.product.pk,'quantity':quantity}, format='json', **headers).status_code, 400)
        self.client.post('/api/v1/cart/', {'product_id':self.product.pk}, format='json', **headers)
        self.assertEqual(self.client.delete('/api/v1/cart/clear/', **headers).data['count'], 0)

    def test_guest_cart_survives_login_and_can_be_saved_to_wishlist(self):
        self.client.get('/api/v1/cart/')
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        self.client.post('/api/v1/cart/', {'product_id': self.product.pk}, format='json', **headers)
        self.owner.telegram_chat_id = 123
        self.owner.save(update_fields=['telegram_chat_id'])
        with patch('apps.core.telegram.send_message') as send:
            payload = {'mobile': self.owner.mobile}
            self.assertEqual(self.client.post('/api/v1/auth/telegram/code/', payload, format='json', **headers).status_code, 204)
            payload['code'] = send.call_args.args[2]['inline_keyboard'][0][0]['copy_text']['text']
            self.assertEqual(self.client.post('/api/v1/auth/telegram/verify/', payload, format='json', **headers).status_code, 204)
        self.assertNotEqual(headers['HTTP_X_CSRFTOKEN'], self.client.cookies['csrftoken'].value)
        headers = {'HTTP_X_CSRFTOKEN': self.client.cookies['csrftoken'].value}
        self.assertEqual(self.client.get('/api/v1/cart/').data['count'], 1)
        saved = self.client.post('/api/v1/wishlist/', {'product_id': self.product.pk}, format='json', **headers)
        self.assertEqual(saved.status_code, 201)
        self.assertEqual(self.client.delete(f"/api/v1/wishlist/{saved.data['id']}/", **headers).status_code, 204)
        self.assertEqual(self.client.get('/api/v1/wishlist/').data['count'], 0)
