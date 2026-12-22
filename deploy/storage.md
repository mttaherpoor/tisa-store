# Private videos

The base Compose files accept an external S3 service. For bundled single-node
SeaweedFS always add the second Compose file, including during upgrades.
Copy the storage entries from `.env.example` into the deployment environment.
Generate separate random access and secret values (e.g. `openssl rand -hex 32`
twice). Use only letters, digits, dash, underscore and dot. Keep the old
credentials exclusively on the migration host. Legacy variable fallbacks are
temporary. Set an explicit endpoint when using an existing MinIO installation.

    docker compose -f docker-compose.yml -f compose.seaweed.yml up -d seaweedfs
    docker compose -f docker-compose.yml -f compose.seaweed.yml ps

For development substitute docker-compose-dev.yml and set the public URL to
http://127.0.0.1:8333. Production requires DNS and a TLS certificate. Install
files.nginx.conf on the host after replacing files.example.com and certificate
paths. Test with nginx -t before reload. Preserve Host, path and query exactly.
Only the S3 API binds on loopback. Keep management ports private. Disable
query logging on upstream proxies too. Treat signed URLs as credentials.

## Cutover and rollback

1. Keep the old service running. Use a trusted host with access to both APIs.
   Export SOURCE_S3_ENDPOINT_URL, SOURCE_S3_ACCESS_KEY, SOURCE_S3_SECRET_KEY,
   SOURCE_S3_BUCKET_NAME and the equivalent TARGET_S3_* variables.
   Optional suffixes REGION_NAME, SIGNATURE_VERSION and ADDRESSING_STYLE
   default to us-east-1, s3v4 and path. Use an empty dedicated destination.
2. From backend with Django configured run
   `python manage.py migrate_videos --dry-run`. Record counts and bytes.
   Empty sources need no copy. Back up the source first by targeting a separate
   private backup bucket and running `python manage.py migrate_videos`.
   Require successful verification. Restore by using that backup as source
   with a fresh target. Protect backups separately from the host.
3. Point TARGET_S3_* at SeaweedFS. Run the same command. It stages one
   object at a time on temporary disk. Allow space for the largest object.
   It copies current keys, user metadata and standard content headers, not
   historical versions, ACLs or tags. Existing keys are verified and skipped.
   Stop on mismatches. Investigate conflicting keys before retrying.
4. Pause uploads, deletions and workers. Rerun and require exact inventory,
   sizes, metadata and SHA-256. Keep the destination exclusive throughout.
   Change S3_* to the verified destination. Run both Compose files with
   `up -d backend` and no orphan removal. Test a paid download, anonymous
   denial and an upload before resuming writes. Monitor storage space and 403/5xx.
5. Keep the old container and volume until acceptance. Never use down -v.
   To roll back, freeze writes, back up both ends, swap source and target,
   rerun inventory and copy, reconcile deletions and changed keys manually,
   then restore the old environment and start the backend with the base file.

For another S3 provider omit the SeaweedFS overlay and set all S3_* values.
Use a private bucket and a scoped read/list/write/delete identity. Keep the
public endpoint externally reachable and use HTTPS. Validate on a disposable
bucket with the frontend dependencies and Chromium installed, from repo root:

    PYTHONPATH=backend backend/.venv/bin/python scripts/check_storage.py

Export S3_* first. The test needs a directly accessible read/write endpoint
and deletes only its own random test keys. The public proxy is read-only.
