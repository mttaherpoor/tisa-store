from django.test import TestCase
from django.shortcuts import reverse

class HomePageTest(TestCase):
    def test_home_page_url(self):
        response = self.client.get('/')
        self.assertEqual(response.status_code, 200)

    def test_home_page_url_by_name(self):
        response = self.client.get(reverse('home'))
        self.assertEqual(response.status_code, 200)

    def test_home_page_content(self):
        response = self.client.get(reverse('home'))
        self.assertContains(response, 'Spatial Intelligence for Urban Planning')

    def test_home_page_template_used(self):
        response = self.client.get(reverse('home'))
        self.assertTemplateUsed(response, 'pages/home.html')

    def test_default_document_language_and_direction_are_persian_rtl(self):
        response = self.client.get(reverse('home'))
        self.assertContains(response, '<html lang="fa" dir="rtl">')

    def test_learning_paths_navigation_uses_learning_route(self):
        response = self.client.get(reverse('home'))
        self.assertContains(response, f'href="{reverse("learning_path_list")}"')
    
    
class AboutUSPageTest(TestCase):
    def test_aboutus_page_url(self):
        response = self.client.get('/aboutus/')
        self.assertEqual(response.status_code, 200)

    def test_home_page_url_by_name(self):
        response = self.client.get(reverse('aboutus'))
        self.assertEqual(response.status_code, 200)

    def test_home_page_content(self):
        response = self.client.get(reverse('aboutus'))
        self.assertContains(response, 'About Us')

    def test_home_page_template_used(self):
        response = self.client.get(reverse('aboutus'))
        self.assertTemplateUsed(response, 'pages/aboutus.html')
