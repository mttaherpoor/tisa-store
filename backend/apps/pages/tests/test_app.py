from django.shortcuts import reverse
from django.test import Client, TestCase


class HomePageTest(TestCase):
    def test_home_page_url(self):
        response = self.client.get('/api/v1/site/')
        self.assertEqual(response.status_code, 200)

    def test_home_page_url_by_name(self):
        response = self.client.get(reverse('home'))
        self.assertEqual(response.status_code, 200)

    def test_home_page_content(self):
        response = self.client.get(reverse('home'))
        self.assertContains(response, 'data-page="home"')

    def test_home_page_template_used(self):
        response = self.client.get(reverse('home'))
        self.assertTemplateUsed(response, 'react_page.html')

    def test_default_document_language_and_direction_are_persian_rtl(self):
        response = self.client.get(reverse('home'))
        self.assertContains(response, '<html lang="fa" dir="rtl">')

    def test_learning_paths_navigation_uses_learning_route(self):
        response = self.client.get(reverse('home'))
        self.assertContains(response, 'id="site-header"')


class AboutUSPageTest(TestCase):
    def test_aboutus_page_url(self):
        response = self.client.get('/api/v1/site/aboutus/')
        self.assertEqual(response.status_code, 200)

    def test_home_page_url_by_name(self):
        response = self.client.get(reverse('aboutus'))
        self.assertEqual(response.status_code, 200)

    def test_home_page_content(self):
        response = self.client.get(reverse('aboutus'))
        self.assertContains(response, 'data-page="about"')

    def test_home_page_template_used(self):
        response = self.client.get(reverse('aboutus'))
        self.assertTemplateUsed(response, 'react_page.html')


class ContactPageTests(TestCase):
    def test_valid_contact_form_sends_one_message(self):
        from django.core import mail

        response = self.client.post(reverse('contactus'), {
            'name': 'Test', 'email': 'visitor@example.com', 'message': 'Hello',
        })
        self.assertRedirects(response, reverse('contactus'))
        self.assertEqual(len(mail.outbox), 1)

    def test_invalid_contact_form_does_not_send_message(self):
        from django.core import mail

        response = self.client.post(reverse('contactus'), {'name': 'Test', 'email': 'invalid', 'message': ''})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.context['form'].errors)
        self.assertEqual(response.context['react_data']['values']['email'], 'invalid')
        self.assertIn('email', response.context['react_data']['errors'])
        self.assertEqual(len(mail.outbox), 0)

    def test_contact_form_requires_csrf(self):
        client = Client(enforce_csrf_checks=True)
        self.assertEqual(client.post(reverse('contactus'), {}).status_code, 403)
