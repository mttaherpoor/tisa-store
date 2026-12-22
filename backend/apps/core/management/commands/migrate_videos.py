"""Copy current objects between two S3 endpoints without deleting or replacing data."""
import hashlib
import os
from contextlib import closing
from tempfile import TemporaryFile

import boto3
from botocore.config import Config
from django.core.management.base import BaseCommand, CommandError

HEADERS = ("Metadata", "ContentType", "ContentDisposition", "ContentEncoding",
           "ContentLanguage", "CacheControl", "Expires", "WebsiteRedirectLocation")


def connection(prefix):
    def required(name):
        value = os.getenv(prefix + name)
        if not value:
            raise CommandError(f"Missing {prefix}{name}")
        return value

    client = boto3.client(
        "s3", endpoint_url=required("ENDPOINT_URL"),
        aws_access_key_id=required("ACCESS_KEY"), aws_secret_access_key=required("SECRET_KEY"),
        region_name=os.getenv(prefix + "REGION_NAME", "us-east-1"),
        config=Config(signature_version=os.getenv(prefix + "SIGNATURE_VERSION", "s3v4"),
                      s3={"addressing_style": os.getenv(prefix + "ADDRESSING_STYLE", "path")}),
    )
    return client, os.getenv(prefix + "BUCKET_NAME", "videos")


def inventory(client, bucket):
    pages = client.get_paginator("list_objects_v2").paginate(Bucket=bucket)
    return {item["Key"]: item["Size"] for page in pages for item in page.get("Contents", [])}


def read_object(client, bucket, key, output=None):
    obj = client.get_object(Bucket=bucket, Key=key)
    digest = hashlib.sha256()
    with closing(obj["Body"]) as body:
        for chunk in iter(lambda: body.read(1024 * 1024), b""):
            digest.update(chunk)
            if output is not None:
                output.write(chunk)
    return digest.digest(), {k: obj[k] for k in HEADERS if k in obj}


class Command(BaseCommand):
    help = "Inventory SOURCE_S3_* and TARGET_S3_* and optionally copy missing videos"

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true")

    def handle(self, *args, **options):
        source, src = connection("SOURCE_S3_")
        files = inventory(source, src)
        self.stdout.write(f"Source: {len(files)} files, {sum(files.values())} bytes")
        if not files:
            return
        target, dst = connection("TARGET_S3_")
        existing = inventory(target, dst)
        self.stdout.write(f"Missing: {len(files.keys() - existing.keys())}, "
                          f"destination only: {len(existing.keys() - files.keys())}")
        if options["dry_run"]:
            return
        for key in files:
            if key in existing:
                expected = read_object(source, src, key)
            else:
                with TemporaryFile() as stream:
                    expected = read_object(source, src, key, stream)
                    stream.seek(0)
                    target.upload_fileobj(stream, dst, key, ExtraArgs=expected[1])
            if read_object(target, dst, key) != expected:
                raise CommandError(f"Checksum or metadata mismatch: {key}")
        final = inventory(target, dst)
        if inventory(source, src) != files or final != files:
            raise CommandError("Inventories differ. Review changes and destination-only keys.")
        self.stdout.write("Verified sizes, keys, metadata and SHA-256.")
