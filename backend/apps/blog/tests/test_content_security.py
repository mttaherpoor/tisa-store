from rest_framework.test import APIClient

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.template import Context, Template
from django.test import TestCase, override_settings

from io import BytesIO
from tempfile import TemporaryDirectory

from pypdf import PdfWriter

from apps.blog.content import MAX_PDF_SIZE
from apps.blog.models import Category, Post
from apps.blog.serializers import PostSerializer


class ArticleSecurityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.author = get_user_model().objects.create_user(username='security-editor', is_staff=True)
        cls.category = Category.objects.create(name='Security')
        cls.post = Post.objects.create(title='Article', slug='article', text='<p>Safe</p>',
                                       author=cls.author, category=cls.category, status='pub')

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.author)
        self.url = '/api/v1/manage/posts/'

    def payload(self, **kwargs):
        return {'title': 'New', 'text': '<p>Content</p>', 'category': self.category.pk, 'status': 'drf', **kwargs}

    def test_html_is_cleaned_when_created_and_for_legacy_output(self):
        html = '<p>Safe<script>alert(1)</script><a href="javascript:alert(1)" onclick="alert(1)">link</a></p>'
        response = self.client.post(self.url, self.payload(text=html), format='json')
        self.assertEqual(response.status_code, 201)
        stored = Post.objects.get(pk=response.data['id']).text
        self.assertNotIn('script', stored)
        self.assertNotIn('onclick', stored)
        self.assertNotIn('javascript:', stored)
        Post.objects.filter(pk=self.post.pk).update(text=html)
        self.post.refresh_from_db()
        output = PostSerializer(self.post).data['text']
        rendered = Template('{% load blog_content %}{{ post.text|article_html }}').render(Context({'post': self.post}))
        for content in (output, rendered):
            self.assertIn('<p>Safe', content)
            self.assertNotIn('script', content)
            self.assertNotIn('onclick', content)
            self.assertNotIn('javascript:', content)

    def test_database_rejects_duplicate_slug(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Post.objects.create(title='Duplicate', slug='article', text='text', author=self.author,
                                category=self.category, status='drf')

    def test_pdf_validation_rejects_fake_file_and_accepts_real_pdf(self):
        fake = SimpleUploadedFile('fake.pdf', b'not a PDF', content_type='application/pdf')
        response = self.client.post(self.url, self.payload(pdf=fake), format='multipart')
        self.assertEqual(response.status_code, 400)
        self.assertIn('pdf', response.data['error']['details'])
        writer = PdfWriter()
        writer.add_blank_page(width=100, height=100)
        data = BytesIO()
        writer.write(data)
        pdf = SimpleUploadedFile('valid.pdf', data.getvalue(), content_type='application/pdf')
        with TemporaryDirectory() as directory, override_settings(MEDIA_ROOT=directory):
            response = self.client.post(self.url, self.payload(pdf=pdf), format='multipart')
            self.assertEqual(response.status_code, 201, response.data)

    def test_pdf_accepts_exact_limit_and_rejects_one_byte_over(self):
        def pdf_with_metadata(size):
            writer = PdfWriter()
            writer.add_blank_page(width=100, height=100)
            writer.add_metadata({'/Subject': 'x' * size})
            data = BytesIO()
            writer.write(data)
            return data.getvalue()

        padding = MAX_PDF_SIZE - len(pdf_with_metadata(0))
        pdf = pdf_with_metadata(padding)
        pdf = pdf_with_metadata(padding + MAX_PDF_SIZE - len(pdf))
        self.assertEqual(len(pdf), MAX_PDF_SIZE)

        with TemporaryDirectory() as directory, override_settings(MEDIA_ROOT=directory):
            create = self.client.post(self.url, self.payload(
                pdf=SimpleUploadedFile('limit.pdf', pdf, content_type='application/pdf'),
            ), format='multipart')
            self.assertEqual(create.status_code, 201, create.data)
            post = Post.objects.get(pk=create.data['id'])
            self.assertEqual(post.pdf.size, MAX_PDF_SIZE)
            response = self.client.patch(f'{self.url}{post.pk}/', {
                'pdf': SimpleUploadedFile('over.pdf', pdf + b'\n', content_type='application/pdf'),
            }, format='multipart')
            self.assertEqual(response.status_code, 400)
            self.assertIn('pdf', response.data['error']['details'])
            post.refresh_from_db()
            self.assertEqual(post.pdf.size, MAX_PDF_SIZE)
