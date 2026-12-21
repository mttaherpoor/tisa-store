from rest_framework.test import APIClient

from django import forms
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from io import BytesIO
from tempfile import TemporaryDirectory
from unittest.mock import patch

from PIL import Image

from apps.core.forms import ProfileForm
from apps.core.models import CustomUser, Profile
from apps.core.validators import (
    MAX_IMAGE_SIZE,
    validate_and_convert_image,
    validate_image_dimensions,
    validate_image_size,
)


def upload(fmt='PNG'):
    data = BytesIO()
    Image.new('RGB', (12, 8)).save(data, fmt)
    return SimpleUploadedFile('private-name.jpg', data.getvalue(), content_type='image/jpeg')


class ProfileImageTests(TestCase):
    def setUp(self):
        self.user = CustomUser.objects.create_user(mobile='09120000001')
        self.client = APIClient()
        self.client.force_login(self.user)

    def test_api_encodes_every_format_as_webp_with_random_names(self):
        with TemporaryDirectory() as directory, self.settings(MEDIA_ROOT=directory):
            for fmt in ['JPEG', 'PNG', 'WEBP']:
                with self.subTest(fmt=fmt):
                    result = self.client.patch('/api/v1/me/', {'profile_image': upload(fmt)}, format='multipart')
                    self.assertEqual(result.status_code, 200, result.data)
                    self.user.refresh_from_db()
                    photo = self.user.profile.profile_image
                    self.assertRegex(photo.name, r'^accounts/profile_image/[0-9a-f]{32}\.webp$')
                    with photo.open() as file, Image.open(file) as image:
                        self.assertEqual(image.format, 'WEBP')
                        self.assertEqual(image.size, (12, 8))

    def test_rejects_spoofed_or_broken_photos(self):
        for file in [upload('GIF'), SimpleUploadedFile('bad.jpg', b'bad'),
                     SimpleUploadedFile('empty.png', b''), SimpleUploadedFile('cut.jpg', upload('JPEG').read()[:-10])]:
            with self.subTest(name=file.name):
                result = self.client.patch('/api/v1/me/', {'profile_image': file}, format='multipart')
                self.assertEqual(result.status_code, 400, result.data)
                self.assertIn('profile_image', result.data['error']['details'])
        self.user.refresh_from_db()
        self.assertFalse(self.user.profile.profile_image)

    def test_size_checked_before_opening_image(self):
        file = upload()
        file.size = MAX_IMAGE_SIZE
        validate_image_size(file)
        file.size += 1
        with patch('apps.core.validators.Image.open') as open_image:
            for invalid in [None, SimpleUploadedFile('empty.png', b''), file]:
                with self.assertRaises(ValidationError):
                    validate_and_convert_image(invalid)
            open_image.assert_not_called()

    def test_unknown_signature_is_rejected_before_pillow(self):
        with patch('apps.core.validators.Image.open') as open_image:
            for header in (b'RIFF1234WAVE', b'GIF89a', b'not an image'):
                with self.assertRaises(ValidationError):
                    validate_and_convert_image(SimpleUploadedFile('fake.webp', header))
            open_image.assert_not_called()

    def test_conversion_preserves_transparency_and_applies_orientation(self):
        data = BytesIO()
        metadata = Image.Exif()
        metadata[274] = 6
        Image.new('RGBA', (8, 4), (0, 0, 0, 100)).save(data, 'PNG', exif=metadata)
        converted = validate_and_convert_image(SimpleUploadedFile('test.png', data.getvalue()))
        with Image.open(BytesIO(converted)) as image:
            self.assertEqual(image.size, (4, 8))
            self.assertEqual(image.getpixel((0, 0))[3], 100)
            self.assertFalse(image.getexif())

    def test_pixel_limit_before_decoding(self):
        with patch('apps.core.validators.Image.open') as open_image:
            image = open_image.return_value.__enter__.return_value
            image.format = 'PNG'
            image.size = (5000, 4000)
            validate_image_dimensions(image)
            for image.size in [(5000, 4001), (0, 2)]:
                with self.assertRaises(ValidationError):
                    validate_and_convert_image(upload())
            image.load.assert_not_called()

    def test_profile_and_admin_forms_reject_disallowed_images(self):
        admin_form = forms.modelform_factory(Profile, fields=['profile_image'])
        for form, instance in [(admin_form, self.user.profile), (ProfileForm, self.user)]:
            bound = form({}, {'profile_image': upload('GIF')}, instance=instance)
            self.assertIn('profile_image', bound.errors)
