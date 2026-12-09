from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.shortcuts import reverse
from django.test import Client, TestCase

from io import BytesIO
from tempfile import TemporaryDirectory

from pypdf import PdfWriter

from ..models import Category, Post


class BlogPostTest(TestCase):

    @classmethod
    def setUpTestData(cls):  # if for set up data change nothing then use setUpTestData
        User = get_user_model()
        cls.user = User.objects.create(username="user1", email="user1@example.com", is_staff=True)
        cls.category = Category.objects.create(name="General")
        cls.post1 = Post.objects.create(
            title="Post1",
            text="This is a test!!",
            status=Post.STATUS_CHOICES[0][0],  # published
            author=cls.user,
            category=cls.category,
            slug="post1",
        )
        cls.post2 = Post.objects.create(
            title="Post2",
            text="This is a draft!!",
            status=Post.STATUS_CHOICES[1][0],  # draft
            author=cls.user,
            category=cls.category,
            slug="post2",
        )

    #    def setUp(self) -> None:
    #       pass
    def test_post_model_str(self):
        post = self.post1
        self.assertEqual(str(post), post.title)

    def test_post_detail(self):
        self.assertEqual(self.post1.title, "Post1")
        self.assertEqual(self.post1.text, "This is a test!!")

    def test_post_list_url(self):
        response = self.client.get("/api/v1/site/blog/")
        self.assertEqual(response.status_code, 200)

    def test_post_list_url_by_name(self):
        response = self.client.get(reverse("post-list"))
        self.assertEqual(response.status_code, 200)

    def test_page_title_on_blog_list_page(self):
        response = self.client.get(reverse("post-list"))
        self.assertContains(response, 'data-page="blog-list"')

    def test_post_detail_url(self):
        response = self.client.get(f"/api/v1/site/blog/{self.post1.slug}/")
        self.assertEqual(response.status_code, 200)

    def test_post_detail_url_by_name(self):
        response = self.client.get(reverse("post_detail", args=[self.post1.slug]))
        self.assertEqual(response.status_code, 200)

    def test_post_details_on_blog_detail_page(self):
        response = self.client.get(f"/api/v1/site/blog/{self.post1.slug}/")
        self.assertContains(response, self.post1.title)
        self.assertContains(response, 'data-page="blog-detail"')
        self.assertContains(response, 'data-blog-slug="post1"')
        api = self.client.get('/api/v1/posts/post1/').json()
        self.assertEqual(api['text'], self.post1.text)
        self.assertNotIn('author', api)
        self.assertContains(response, 'data-blog-author="user1"')

    def test_status_404_if_post_id_not_exist(self):
        response = self.client.get(reverse("post_detail", args=["missing-post"]))
        self.assertEqual(response.status_code, 404)

    def test_draft_post_not_show_in_post_list(self):
        response = self.client.get(reverse("post-list"))
        self.assertEqual(list(response.context["post_list"]), [self.post1])

    def test_public_api_filters_category_and_excludes_drafts(self):
        response = self.client.get('/api/v1/posts/', {'category_name': 'General', 'site_order': 'true'})
        self.assertEqual([post['slug'] for post in response.json()['results']], ['post1'])
        response = self.client.get('/api/v1/posts/', {'category_name': 'Missing'})
        self.assertEqual(response.json()['results'], [])

    def test_post_create_view(self):
        self.client.force_login(self.user)
        response = self.client.post(
            reverse("post-create"),
            {
                "title": "Some Title",
                "text": "This is some test",
                "status": "pub",
                "category": self.category.id,
                "is_free_resource": True,
            },
        )
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Post.objects.last().title, "Some Title")
        self.assertEqual(Post.objects.last().text, "This is some test")

    def test_category_create_mounts_react_and_remains_staff_only(self):
        url = reverse('category-create')
        self.assertEqual(self.client.get(url).status_code, 302)
        self.client.force_login(self.user)
        self.assertContains(self.client.get(url), 'data-page="blog-category-create"')
        self.assertEqual(self.client.post(url, {'name': 'Maps'}).status_code, 302)
        self.assertTrue(Category.objects.filter(name='Maps').exists())

    def test_post_update_page_uses_shared_form_template(self):
        self.client.force_login(self.user)
        response = self.client.get(reverse('post_update', args=[self.post2.id]))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'react_page.html')
        self.assertContains(response, 'id="article-editor-widget"')
        self.assertEqual(response.context['react_data']['values']['title'], self.post2.title)

    def test_post_update_view(self):
        self.client.force_login(self.user)
        response = self.client.post(
            reverse("post_update", args=[self.post2.id]),
            {
                "title": "Post 2 update",
                "text": "This text is Updated",
                "status": "pub",
                "category": self.category.id,
                "is_free_resource": True,
            },
        )
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Post.objects.last().title, "Post 2 update")
        self.assertEqual(Post.objects.last().text, "This text is Updated")

    def test_article_editor_accepts_pdf_and_preserves_it_on_update(self):
        self.client.force_login(self.user)
        document = BytesIO()
        writer = PdfWriter()
        writer.add_blank_page(width=100, height=100)
        writer.write(document)
        fields = {
            "title": "Article with PDF", "text": "<p>Body</p>",
            "status": "pub", "category": self.category.pk,
        }
        with TemporaryDirectory() as media, self.settings(MEDIA_ROOT=media):
            response = self.client.post(reverse("post-create"), {
                **fields, "pdf": SimpleUploadedFile("article.pdf", document.getvalue(), "application/pdf"),
            })
            self.assertEqual(response.status_code, 302)
            post = Post.objects.get(title=fields["title"])
            self.assertEqual(post.pdf_filename, "article.pdf")
            edit = reverse("post_update", args=[post.pk])
            self.assertEqual(self.client.get(edit).context["react_data"]["pdfName"], "article.pdf")
            self.assertEqual(self.client.post(edit, fields).status_code, 302)
            post.refresh_from_db()
            self.assertEqual(post.pdf_filename, "article.pdf")
            self.assertEqual(self.client.post(edit, {**fields, "pdf-clear": "on"}).status_code, 302)
            post.refresh_from_db()
            self.assertFalse(post.pdf)

    def test_article_editor_preserves_input_when_category_is_missing(self):
        self.client.force_login(self.user)
        response = self.client.post(reverse("post-create"), {
            "title": "Missing category", "text": "<p>Body</p>", "status": "pub",
        })
        self.assertContains(response, 'data-page="blog-editor"')
        self.assertIn("category", response.context["form"].errors)
        self.assertEqual(response.context["react_data"]["values"]["title"], "Missing category")
        self.assertFalse(Post.objects.filter(title="Missing category").exists())

    def test_post_delete_view(self):
        self.client.force_login(self.user)
        page = self.client.get(reverse("post_delete", args=[self.post2.id]))
        self.assertContains(page, 'data-page="blog-delete"')
        self.assertContains(page, 'data-delete-title="Post2"')
        response = self.client.post(reverse("post_delete", args=[self.post2.id]))
        self.assertEqual(response.status_code, 302)
        self.assertFalse(Post.objects.filter(pk=self.post2.id).exists())

    def test_other_user_cannot_open_or_delete_post(self):
        other = get_user_model().objects.create_user(username='other', email='other@example.com')
        self.client.force_login(other)
        url = reverse('post_delete', args=[self.post1.id])
        self.assertEqual(self.client.get(url).status_code, 403)
        self.assertEqual(self.client.post(url).status_code, 403)
        self.assertTrue(Post.objects.filter(pk=self.post1.pk).exists())

    def test_post_delete_requires_csrf_even_for_author(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        url = reverse('post_delete', args=[self.post2.pk])
        page = client.get(url)
        token = page.context['react_csrf_token']
        self.assertContains(page, f'data-csrf-token="{token}"')
        self.assertEqual(client.post(url).status_code, 403)
        self.assertTrue(Post.objects.filter(pk=self.post2.pk).exists())
        response = client.post(url, {'csrfmiddlewaretoken': token})
        self.assertRedirects(response, reverse('post-list'))
        self.assertFalse(Post.objects.filter(pk=self.post2.pk).exists())


class BlogSecurityTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        author = get_user_model().objects.create_user(
            username="blog-security-author",
            email="blog-security@example.com",
            password="test-password-123",
        )
        category = Category.objects.create(name="Security")
        cls.draft = Post.objects.create(
            title="Private draft", category=category, slug="private-draft",
            text="Draft content", author=author, status="drf",
        )

    def test_draft_detail_is_not_public(self):
        response = self.client.get(self.draft.get_absolute_url())
        self.assertEqual(response.status_code, 404)
