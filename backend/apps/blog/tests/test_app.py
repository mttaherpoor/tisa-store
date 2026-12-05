from django.contrib.auth import get_user_model
from django.shortcuts import reverse
from django.test import TestCase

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

    def test_post_update_page_uses_shared_form_template(self):
        self.client.force_login(self.user)
        response = self.client.get(reverse('post_update', args=[self.post2.id]))
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'blog/post_create.html')
        self.assertContains(response, 'name="title"')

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

    def test_post_delete_view(self):
        self.client.force_login(self.user)
        response = self.client.post(reverse("post_delete", args=[self.post2.id]))
        self.assertEqual(response.status_code, 302)
        self.assertFalse(Post.objects.filter(pk=self.post2.id).exists())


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
