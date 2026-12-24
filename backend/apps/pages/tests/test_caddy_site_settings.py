"""Optional real-Caddy integration tests, isolated to local ports and temp files."""

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.handlers.wsgi import WSGIHandler
from django.core.management import call_command
from django.test import LiveServerTestCase, override_settings

from contextlib import closing
import http.client
import os
from pathlib import Path
import socket
import subprocess
from tempfile import TemporaryDirectory
import time
from unittest import skipUnless
from urllib.parse import urlsplit
from uuid import uuid4

from apps.pages.site_models import PromotionalBanner, SiteSettings


@skipUnless(os.environ.get('TISA_TEST_CADDY'), 'Set TISA_TEST_CADDY to a local Caddy executable')
class CaddySiteSettingsTests(LiveServerTestCase):
    host = '127.0.0.1'
    # LiveServer normally bypasses Django URLs for /media/; match plain Gunicorn instead.
    static_handler = staticmethod(lambda _handler: WSGIHandler())

    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.public = self.base / 'media'
        self.private = self.base / 'private'
        self.frontend = self.base / 'frontend'
        self.static = self.base / 'static'
        self.override = override_settings(
            MEDIA_ROOT=str(self.public),
            SITE_CONTENT_PRIVATE_ROOT=str(self.private),
            SITE_URL='https://example.test',
            FRONTEND_ASSETS_FROM_PROXY=True,
        )
        self.override.enable()
        self.addCleanup(self.override.disable)
        self.public.mkdir()
        self.frontend.mkdir()
        self.static.mkdir()
        with closing(socket.socket()) as sock:
            sock.bind(('127.0.0.1', 0))
            self.port = sock.getsockname()[1]
        proposal = (Path(settings.BASE_DIR).parent / 'deploy/proposals/Caddyfile.site-settings.example').read_text()
        proposal = proposal.split('# Use a dedicated hostname', 1)[0]
        proposal = proposal.replace('tisavista.ir, www.tisavista.ir {', f'http://127.0.0.1:{self.port} {{')
        proposal = proposal.replace('127.0.0.1:8089', urlsplit(self.live_server_url).netloc)
        proposal = proposal.replace('/REPLACE/tisa_frontend/_data', str(self.frontend))
        proposal = proposal.replace('/REPLACE/tisa_static/_data', str(self.static))
        proposal = proposal.replace('/REPLACE/tisa_media/_data', str(self.public))
        config = self.base / 'Caddyfile'
        config.write_text('{\n    admin off\n    auto_https off\n}\n' + proposal)
        binary = os.environ['TISA_TEST_CADDY']
        env = {**os.environ, 'XDG_CONFIG_HOME': str(self.base), 'XDG_DATA_HOME': str(self.base)}
        validation = subprocess.run(  # noqa: S603
            [binary, 'validate', '--config', str(config), '--adapter', 'caddyfile'],
            env=env,
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
        self.assertEqual(validation.returncode, 0, validation.stderr)
        self.process = subprocess.Popen(  # noqa: S603
            [binary, 'run', '--config', str(config), '--adapter', 'caddyfile'],
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        self.addCleanup(self.stop_caddy)
        deadline = time.monotonic() + 15
        while time.monotonic() < deadline:
            if self.process.poll() is not None:
                self.fail('Isolated Caddy process exited before starting')
            try:
                with socket.create_connection(('127.0.0.1', self.port), timeout=0.25):
                    break
            except OSError:
                time.sleep(0.1)
        else:
            self.fail('Isolated Caddy did not start')

    def stop_caddy(self):
        self.process.terminate()
        try:
            self.process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            self.process.kill()
            self.process.wait(timeout=5)

    def get(self, target, method='GET'):
        connection = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        try:
            connection.request(method, target)
            response = connection.getresponse()
            return response.status, dict(response.getheaders()), response.read()
        finally:
            connection.close()

    def test_dynamic_home_and_guarded_legacy_media_through_proposed_proxy(self):
        site = SiteSettings.initialize()
        site.seo_title = 'First title'
        site.seo_description = 'First description'
        site.save()
        static_home = self.frontend / 'homepages/fa.html'
        static_home.parent.mkdir(parents=True)
        static_home.write_text('STALE STATIC HOME')
        status, headers, body = self.get('/')
        self.assertEqual(status, 200)
        self.assertIn(b'<meta property="og:title" content="First title">', body)
        self.assertIn(b'<meta name="description" content="First description">', body)
        self.assertIn(b'<link rel="canonical" href="https://example.test/">', body)
        self.assertNotIn(b'STALE STATIC HOME', body)
        self.assertIn('no-store', headers['Cache-Control'])
        site.seo_title = 'Second title'
        site.save()
        self.assertIn(b'<meta property="og:title" content="Second title">', self.get('/')[2])

        image_id = uuid4().hex
        name = f'site-settings/{image_id}.webp'
        default_storage.save(name, ContentFile(b'legacy-banner'))
        banner = PromotionalBanner.objects.create(settings=site, title='Draft', is_active=False, desktop_image=name)
        call_command('copy_legacy_site_images', '--apply', verbosity=0)
        self.assertEqual((self.private / name).read_bytes(), b'legacy-banner')
        self.assertTrue((self.public / name).exists())
        for path in (
            f'/media/{name}',
            f'/media/site-settings%2f{image_id}.webp',
            f'/media//site-settings/{image_id}.webp',
            f'/media/site%2dsettings/{image_id}.webp',
        ):
            with self.subTest(path=path):
                self.assertEqual(self.get(path)[0], 404)
        self.assertEqual(self.get(f'/media/{name}', method='HEAD')[0], 404)
        banner.is_active = True
        banner.save()
        self.assertEqual(self.get(f'/media/{name}', method='HEAD')[0], 200)
        status, headers, body = self.get(f'/media/{name}')
        self.assertEqual((status, body), (200, b'legacy-banner'))
        self.assertIn('no-store', headers['Cache-Control'])
        banner.is_active = False
        banner.save()
        self.assertEqual(self.get(f'/media/{name}')[0], 404)

        malformed = self.public / 'site-settings/unexpected.png'
        malformed.write_bytes(b'must-not-be-served')
        self.assertEqual(self.get('/media/site-settings/unexpected.png')[0], 404)
        private_accident = self.public / 'private-site-settings/unexpected.webp'
        private_accident.parent.mkdir()
        private_accident.write_bytes(b'must-not-be-served')
        self.assertEqual(self.get('/media/private-site-settings/unexpected.webp')[0], 404)
        self.assertEqual(self.get('/media/private-site-settings%2funexpected.webp')[0], 404)

        brand_name = f'site-settings/{uuid4().hex}.webp'
        default_storage.save(brand_name, ContentFile(b'brand'))
        site.logo = brand_name
        site.save()
        self.assertEqual(self.get(f'/media/{brand_name}')[2], b'brand')
        ordinary = self.public / 'ordinary/test.webp'
        ordinary.parent.mkdir()
        ordinary.write_bytes(b'other-public-media')
        self.assertEqual(self.get('/media/ordinary/test.webp')[2], b'other-public-media')
        asset = self.frontend / 'static/home/assets/check.css'
        asset.parent.mkdir(parents=True)
        asset.write_text('/* asset */')
        self.assertEqual(self.get('/static/home/assets/check.css')[2], b'/* asset */')
