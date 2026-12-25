from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from django.db.models.deletion import ProtectedError
from django.test import TestCase, TransactionTestCase, override_settings
from django.test.utils import CaptureQueriesContext
from django.urls import reverse

from io import BytesIO
from tempfile import TemporaryDirectory

from PIL import Image

from apps.learning.models import LearningPath, LearningStep
from apps.products.forms import ProductForm
from apps.products.models import Category, Instructor, Product, Wishlist
from apps.products.serializers import ProductSerializer


def image_upload(fmt='PNG'):
    data = BytesIO()
    Image.new('RGB', (12, 8), 'red').save(data, fmt)
    return SimpleUploadedFile('avatar.png', data.getvalue())


class InstructorTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.user = User.objects.create_user(mobile='09120000111', first_name='Private')
        cls.other_user = User.objects.create_user(mobile='09120000112')
        cls.teacher = Instructor.objects.create(user=cls.user, display_name='مدرس نمونه', biography='معرفی مدرس')
        cls.category = Category.objects.create(title='GIS')
        cls.product = Product.objects.create(
            title='Course', slug='course', category=cls.category, price=100, inventory=2
        )

    def test_one_profile_per_existing_user_without_extra_privileges(self):
        self.assertEqual(str(self.teacher), 'مدرس نمونه')
        self.assertFalse(self.user.is_staff)
        self.assertFalse(self.user.is_superuser)
        with self.assertRaises(IntegrityError), transaction.atomic():
            Instructor.objects.create(user=self.user, display_name='Duplicate')
        form = forms.modelform_factory(Instructor, fields=['user', 'display_name'])(
            data={'user': self.user.pk, 'display_name': 'Duplicate'}
        )
        self.assertFalse(form.is_valid())
        self.assertIn('user', form.errors)

    def test_nullable_single_instructor_and_multiple_products(self):
        self.assertIsNone(self.product.instructor)
        second = Product.objects.create(title='Second', slug='second', category=self.category, price=0, inventory=1)
        self.product.instructor = self.teacher
        self.product.save()
        second.instructor = self.teacher
        second.save()
        self.assertEqual(self.teacher.products.count(), 2)
        other = Instructor.objects.create(user=self.other_user, display_name='Other')
        self.product.instructor = other
        self.product.save()
        self.assertEqual(self.product.instructor_id, other.pk)
        self.assertEqual(self.teacher.products.count(), 1)

    def test_protect_user_and_assigned_instructor_from_deletion(self):
        with self.assertRaises(ProtectedError):
            self.user.delete()
        self.product.instructor = self.teacher
        self.product.save()
        with self.assertRaises(ProtectedError):
            self.teacher.delete()

    def test_avatar_converts_verified_images_and_rejects_bad_uploads(self):
        with TemporaryDirectory() as directory, override_settings(MEDIA_ROOT=directory):
            self.teacher.avatar.save('photo.png', image_upload())
            self.assertRegex(self.teacher.avatar.name, r'^instructors/avatars/[a-f0-9]{32}\.webp$')
            with self.teacher.avatar.open() as file, Image.open(file) as image:
                self.assertEqual(image.format, 'WEBP')
            for upload in (image_upload('GIF'), SimpleUploadedFile('bad.png', b'not-image')):
                with self.subTest(upload=upload.name), self.assertRaises(ValidationError):
                    self.teacher.avatar.save(upload.name, upload)
            form = forms.modelform_factory(Instructor, fields=['user', 'display_name', 'avatar'])(
                {'user': self.other_user.pk, 'display_name': 'Invalid'}, {'avatar': image_upload('GIF')}
            )
            self.assertFalse(form.is_valid())
            self.assertIn('avatar', form.errors)

    def test_public_api_explicit_fields_and_inactive_fallback(self):
        self.product.instructor = self.teacher
        self.product.save()
        data = self.client.get('/api/v1/courses/course/').json()
        self.assertEqual(
            data['instructor'],
            {
                'id': self.teacher.pk,
                'display_name': 'مدرس نمونه',
                'biography': 'معرفی مدرس',
                'avatar': None,
            },
        )
        self.assertEqual(data['price'], 100)
        self.assertEqual(data['title'], 'Course')
        self.assertNotIn(self.user.mobile, str(data))
        self.assertNotIn('user', data['instructor'])
        self.teacher.is_active = False
        self.teacher.save()
        self.assertIsNone(self.client.get('/api/v1/courses/course/').json()['instructor'])
        self.product.instructor = None
        self.product.save()
        self.assertIsNone(self.client.get('/api/v1/courses/course/').json()['instructor'])

    def test_public_avatar_url_and_bounded_product_queries(self):
        other = Instructor.objects.create(user=self.other_user, display_name='Other')
        self.product.instructor = self.teacher
        self.product.save()
        Product.objects.create(
            title='Second', slug='second', category=self.category, price=0, inventory=1, instructor=other
        )
        with TemporaryDirectory() as directory, override_settings(MEDIA_ROOT=directory):
            self.teacher.avatar.save('photo.png', image_upload())
            with self.assertNumQueries(2):
                result = self.client.get('/api/v1/courses/')
            entry = next(item for item in result.json()['results'] if item['slug'] == 'course')
            self.assertTrue(entry['instructor']['avatar'].startswith('http://testserver/media/instructors/avatars/'))

    def test_nested_consumers_do_not_add_queries_per_instructor(self):
        other = Instructor.objects.create(user=self.other_user, display_name='Other')
        self.product.instructor = self.teacher
        self.product.save()
        second = Product.objects.create(
            title='Second', slug='second', category=self.category, price=50, inventory=1, instructor=other
        )
        path = LearningPath.objects.create(title='Path', slug='path')
        LearningStep.objects.create(path=path, title='First', course=self.product)
        self.client.force_login(self.other_user)
        Wishlist.objects.create(user=self.other_user, product=self.product)
        session = self.client.session
        session['cart'] = {str(self.product.pk): {'quantity': 1}}
        session.save()
        urls = ('/api/v1/learning-paths/', '/api/v1/wishlist/', '/api/v1/cart/')
        baseline = {}
        for url in urls:
            self.client.get(url)
            with CaptureQueriesContext(connection) as queries:
                self.assertEqual(self.client.get(url).status_code, 200)
            baseline[url] = len(queries)
        LearningStep.objects.create(path=path, title='Second', course=second)
        Wishlist.objects.create(user=self.other_user, product=second)
        session = self.client.session
        session['cart'][str(second.pk)] = {'quantity': 1}
        session.save()
        for url in urls:
            with self.subTest(url=url), CaptureQueriesContext(connection) as queries:
                response = self.client.get(url)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(len(queries), baseline[url])
            self.assertIn('Other', str(response.json()))

    def test_read_only_api_rejects_instructor_assignment(self):
        self.client.force_login(self.other_user)
        for method, url in ((self.client.patch, '/api/v1/courses/course/'), (self.client.post, '/api/v1/courses/')):
            self.assertEqual(
                method(url, {'instructor': self.teacher.pk}, content_type='application/json').status_code, 405
            )
        serializer = ProductSerializer(self.product, data={'instructor': self.teacher.pk}, partial=True)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()
        self.product.refresh_from_db()
        self.assertIsNone(self.product.instructor_id)

    def test_wishlist_nested_product_cannot_assign_instructor(self):
        self.client.force_login(self.other_user)
        response = self.client.post(
            '/api/v1/wishlist/',
            {'product_id': self.product.pk, 'product': {'instructor': self.teacher.pk}},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 201)
        self.product.refresh_from_db()
        self.assertIsNone(self.product.instructor_id)

    def test_admin_requires_model_permissions(self):
        self.other_user.is_staff = True
        self.other_user.save()
        self.client.force_login(self.other_user)
        instructor_add = reverse('admin:products_instructor_add')
        product_change = reverse('admin:products_product_change', args=[self.product.pk])
        self.assertEqual(self.client.get(instructor_add).status_code, 403)
        self.assertEqual(self.client.get(product_change).status_code, 403)
        self.other_user.user_permissions.add(
            Permission.objects.get(content_type__app_label='products', codename='add_instructor')
        )
        user = get_user_model().objects.get(pk=self.other_user.pk)
        self.client.force_login(user)
        self.assertEqual(self.client.get(instructor_add).status_code, 200)
        self.assertEqual(self.client.get(product_change).status_code, 403)
        response = self.client.post(
            instructor_add,
            {
                'user': user.pk,
                'display_name': 'New teacher',
                'biography': '',
                'is_active': 'on',
                '_save': 'Save',
            },
        )
        self.assertEqual(response.status_code, 302)
        self.assertTrue(Instructor.objects.filter(user=user, display_name='New teacher').exists())

    def test_only_staff_with_product_change_permission_can_assign_in_admin(self):
        self.other_user.is_staff = True
        self.other_user.save()
        self.client.force_login(self.other_user)
        url = reverse('admin:products_product_change', args=[self.product.pk])
        data = {
            'title': self.product.title,
            'slug': self.product.slug,
            'category': self.category.pk,
            'description': 'Description',
            'price': 100,
            'discount_percent': 0,
            'inventory': 2,
            'active': 'on',
            'instructor': self.teacher.pk,
            '_save': 'Save',
            'comments-TOTAL_FORMS': '0',
            'comments-INITIAL_FORMS': '0',
            'comments-MIN_NUM_FORMS': '0',
            'comments-MAX_NUM_FORMS': '1000',
        }
        self.assertEqual(self.client.post(url, data).status_code, 403)
        self.product.refresh_from_db()
        self.assertIsNone(self.product.instructor_id)
        self.other_user.user_permissions.add(
            Permission.objects.get(content_type__app_label='products', codename='change_product')
        )
        user = get_user_model().objects.get(pk=self.other_user.pk)
        self.client.force_login(user)
        response = self.client.post(url, data)
        self.assertEqual(response.status_code, 302)
        self.product.refresh_from_db()
        self.assertEqual(self.product.instructor_id, self.teacher.pk)

    def test_admin_product_form_rejects_new_inactive_assignment_but_preserves_existing(self):
        self.teacher.is_active = False
        self.teacher.save()
        data = {
            'title': self.product.title,
            'slug': self.product.slug,
            'category': self.category.pk,
            'description': 'Description',
            'price': 100,
            'discount_percent': 0,
            'inventory': 2,
            'active': True,
            'instructor': self.teacher.pk,
        }
        form = ProductForm(data=data, instance=self.product)
        self.assertFalse(form.is_valid())
        self.assertIn('instructor', form.errors)
        self.product.instructor = self.teacher
        self.product.save()
        form = ProductForm(data=data, instance=self.product)
        self.assertTrue(form.is_valid(), form.errors)


class InstructorMigrationTests(TransactionTestCase):
    migrate_from = ('products', '0017_alter_videofile_file')
    migrate_to = ('products', '0018_instructor_product_instructor')

    def test_existing_product_and_user_survive_without_assignment(self):
        executor = MigrationExecutor(connection)
        self.addCleanup(self.restore_migrations)
        executor.migrate([self.migrate_from])
        old = executor.loader.project_state([self.migrate_from, ('core', '0012_international_mobile')]).apps
        category = old.get_model('products', 'Category').objects.create(title='Before')
        product = old.get_model('products', 'Product').objects.create(
            title='Existing',
            slug='existing',
            category=category,
            price=100,
            inventory=2,
        )
        user = old.get_model('core', 'CustomUser').objects.create(mobile='09120000113', password='!')
        executor = MigrationExecutor(connection)
        executor.migrate([self.migrate_to])
        new = executor.loader.project_state([self.migrate_to, ('core', '0012_international_mobile')]).apps
        result = new.get_model('products', 'Product').objects.get(pk=product.pk)
        self.assertEqual(result.title, 'Existing')
        self.assertIsNone(result.instructor_id)
        self.assertTrue(new.get_model('core', 'CustomUser').objects.filter(pk=user.pk).exists())
        self.assertEqual(new.get_model('products', 'Instructor').objects.count(), 0)

    @staticmethod
    def restore_migrations():
        executor = MigrationExecutor(connection)
        executor.migrate(executor.loader.graph.leaf_nodes())
