from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from apps.orders.models import Order, OrderItem
from apps.products.models import Category, Product, Video, VideoFile, Wishlist

from ..models import Ticket


class ProfileDashboardTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        user_model = get_user_model()
        cls.user = user_model.objects.create_user(
            username="profile-user",
            email="profile@example.com",
            password="test-password-123",
        )
        cls.other_user = user_model.objects.create_user(
            username="other-profile-user",
            email="other-profile@example.com",
            password="test-password-123",
        )
        category = Category.objects.create(title="Profile")
        cls.product = Product.objects.create(
            title="Owned course", category=category, slug="owned-course",
            description="Course", price=300, inventory=1, active=True,
        )
        cls.other_product = Product.objects.create(
            title="Other course", category=category, slug="other-course",
            description="Other", price=400, inventory=1, active=True,
        )
        paid_order = Order.objects.create(
            user=cls.user, is_paid=True, first_name="Profile",
            last_name="User", phone_number="09120000000",
        )
        OrderItem.objects.create(
            order=paid_order, product=cls.product, quantity=1, price=300,
        )
        unpaid_order = Order.objects.create(
            user=cls.user, is_paid=False, first_name="Profile",
            last_name="User", phone_number="09120000000",
        )
        OrderItem.objects.create(
            order=unpaid_order, product=cls.other_product, quantity=1, price=400,
        )
        Wishlist.objects.create(user=cls.user, product=cls.product)
        Wishlist.objects.create(user=cls.other_user, product=cls.other_product)
        Ticket.objects.create(
            user=cls.user, subject="technical", message="My ticket",
        )
        Ticket.objects.create(
            user=cls.other_user, subject="payment", message="Private ticket",
        )

    def setUp(self):
        self.client.force_login(self.user)

    def test_profile_renders_only_current_users_paid_data(self):
        response = self.client.get(reverse("profile"))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'data-page="profile"')
        self.assertNotContains(response, "Other course")
        self.assertNotContains(response, "Private ticket")
        self.assertEqual(response.context["paid_orders_count"], 1)
        self.assertEqual(response.context["wishlist_count"], 1)
        self.assertEqual(response.context["open_tickets_count"], 1)

    def test_profile_requires_authentication(self):
        self.client.logout()
        response = self.client.get(reverse("profile"))
        self.assertEqual(response.status_code, 302)
        self.assertIn(reverse("account_login"), response.url)

    def test_purchased_files_page_exposes_only_owned_paid_file_metadata(self):
        video = Video.objects.create(product=self.product, title="Lesson")
        file = VideoFile.objects.create(video=video, file="protected/private-lesson.mp4", filename="Lesson.mp4")
        line = OrderItem.objects.get(product=self.product)
        url = reverse("video-file-list", args=[line.pk])
        response = self.client.get(url)
        self.assertContains(response, 'data-page="purchased-files"')
        self.assertEqual(response.context["react_data"]["files"], [
            {"id": file.pk, "filename": "Lesson.mp4", "title": "Lesson"},
        ])
        self.assertNotContains(response, "protected/private-lesson.mp4")
        unpaid_line = OrderItem.objects.get(product=self.other_product)
        self.assertEqual(self.client.get(reverse("video-file-list", args=[unpaid_line.pk])).status_code, 404)
        self.client.force_login(self.other_user)
        self.assertEqual(self.client.get(url).status_code, 404)

    def test_ticket_submission_assigns_current_user(self):
        response = self.client.post(
            reverse("profile"),
            {"subject": "course", "message": "Need course support"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(
            Ticket.objects.filter(
                user=self.user,
                subject="course",
                message="Need course support",
            ).exists()
        )
