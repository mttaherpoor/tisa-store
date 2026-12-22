import os
from io import BytesIO
from unittest.mock import Mock, patch
from urllib.parse import parse_qs, quote, urlsplit

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import SimpleTestCase
from environs import Env

from apps.core.management.commands import migrate_videos
from config.services.object_storage import storage_settings
from config.services.storage import signed_download, video_storage


class StorageTests(SimpleTestCase):
    def test_endpoints(self):
        for host in ("minio:9000", "seaweedfs:8333"):
            with patch.dict(os.environ, {
                "S3_ENDPOINT_URL": "http://" + host,
                "S3_PUBLIC_ENDPOINT_URL": "https://files.example.com",
                "S3_ACCESS_KEY": "test", "S3_SECRET_KEY": "test-secret",
            }, clear=True), self.settings(STORAGES=storage_settings(Env())):
                self.assertEqual(video_storage().endpoint_url, "http://" + host)
                url = urlsplit(signed_download("videos/a.mp4", "فیلم.mp4"))
                self.assertEqual(url.netloc, "files.example.com")
                query = parse_qs(url.query)
                self.assertEqual(query["X-Amz-Expires"], ["600"])
                self.assertIn(quote("فیلم.mp4"), query["response-content-disposition"][0])

    @patch.dict(os.environ, {"DOCKER_COMPOSE_MINIO_ROOT_USER": "old"}, clear=True)
    def test_legacy(self):
        options = storage_settings(Env())["videos"]["OPTIONS"]
        self.assertEqual(options["endpoint_url"], "http://minio:9000")
        self.assertEqual(options["access_key"], "old")

    @patch.object(migrate_videos, "connection")
    def test_copy(self, connect):
        source, target = Mock(), Mock()
        connect.side_effect = lambda prefix: (source if prefix.startswith("SOURCE") else target, "videos")
        page = [{"Contents": [{"Key": "a", "Size": 1}]}]
        source.get_paginator.return_value.paginate.return_value = page
        target.get_paginator.return_value.paginate.side_effect = [[], [], page, page, page, page]
        source.get_object.side_effect = lambda **kw: {"Body": BytesIO(b"a")}
        target.get_object.side_effect = [{"Body": BytesIO(data)} for data in (b"a", b"a", b"x")]
        call_command("migrate_videos", dry_run=True)
        target.upload_fileobj.assert_not_called()
        call_command("migrate_videos")
        call_command("migrate_videos")
        with self.assertRaises(CommandError):
            call_command("migrate_videos")
        target.upload_fileobj.assert_called_once()
