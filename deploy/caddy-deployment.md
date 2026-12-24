# Caddy deployment (operator procedure)

This is an additive configuration for the existing Caddy installation, not a
replacement for its configuration. Do not remove Beszel or other site blocks.
The Caddy stack serves Django on loopback and keeps SeaweedFS ports internal. The frontend publisher adds
files without deleting older hashed assets. The existing external database,
static, media and protected volumes are retained; only public static/media and
the new frontend volume are read by Caddy. Never expose `tisa_protected`.

Prerequisites: Docker Compose supporting `!reset`, Node 22 image builds, Caddy
with permission to read the three volume mountpoints and route to the Docker
storage bridge, DNS and TLS for both site and dedicated files hostname. This
example assumes host Caddy on Linux with direct access to Docker bridge IPs.
A containerized Caddy or rootless Docker needs a separately reviewed network and
mount arrangement; do not attach existing services or change their settings
without checking their deployment. Caddy's `request_body` requires a version
supporting that directive. Set `DJANGO_SITE_URL` to the canonical HTTPS origin,
`S3_PUBLIC_ENDPOINT_URL` to the dedicated HTTPS files origin (no path), S3
credentials, `DJANGO_ALLOWED_HOSTS` and trusted origins through the existing
operator environment. S3 path-style and bucket `videos` are assumed; change the
Caddy path matcher if the bucket differs. Check DNS, TLS, local ports, volume
ownership, and whether Caddy can read them before changing traffic. Caddy's
upstream Host must remain the original files hostname for S3 signatures.

Before deployment, capture the current checkout/release, exact Compose command,
Caddy configuration, running image IDs, database backup and migration state.
Tag the current backend and frontend images with unique rollback tags without
changing the existing tags. Confirm backups and account for Django migrations:
restoring old code after an incompatible migration may require a separately
planned database restore, with potential data loss. Never use `down -v`, prune,
or remove any volume. Retain the old release and images.

From the release directory with the existing Compose project name and existing
secrets/environment loaded (the commands do not edit `.env` or secrets):

```sh
export COMPOSE_PROJECT_NAME=REPLACE_WITH_EXISTING_PROJECT_NAME
export DJANGO_SITE_URL=https://tisavista.ir
export S3_PUBLIC_ENDPOINT_URL=https://files.example.com
export TISA_GUNICORN_WORKERS=2
# S3 credentials are mounted from secrets/s3_access_key.txt and secrets/s3_secret_key.txt.
docker volume inspect tisa_frontend >/dev/null 2>&1 || docker volume create tisa_frontend
docker compose -f docker-compose.yml -f compose.seaweed.yml -f compose.caddy.yml config --quiet
docker compose -f docker-compose.yml -f compose.seaweed.yml -f compose.caddy.yml build backend frontend-assets
docker compose -f docker-compose.yml -f compose.seaweed.yml -f compose.caddy.yml run --rm frontend-assets
docker compose -f docker-compose.yml -f compose.seaweed.yml -f compose.caddy.yml up -d db seaweedfs backend
```

Find mountpoints with `docker volume inspect tisa_frontend tisa_static tisa_media`
and the current SeaweedFS storage-network IP with
`docker inspect $(docker compose -f docker-compose.yml -f compose.seaweed.yml -f compose.caddy.yml ps -q seaweedfs)`.
Do not paste inspection output containing secrets into logs. Replace the three
paths, both hostnames, bucket and Seaweed IP in a copy of
`deploy/Caddyfile.example`. The Caddy process needs read/traverse permission
on the volume directories; do not make private volumes readable. Seaweed's IP
can change on recreation: update and validate the files site before switching
traffic whenever it changes. Check the bridge and firewall allow Caddy alone
as intended. Caddy must preserve the incoming Host and URI/query for SigV4.

Add/import only these site blocks into the existing Caddy config, resolving any
existing site block for the same hostnames without duplicating them. Validate
the **complete** resulting config with the installed Caddy, e.g.
`caddy validate --config /path/to/complete/Caddyfile --adapter caddyfile`, then
reload Caddy using the server's established procedure. Preserve all unrelated
blocks, certificates and global settings. After successful verification, stop
only the old application proxies. Run this from the saved previous release
with its original Compose files, environment and project name:

```sh
docker compose -f docker-compose.yml -f compose.seaweed.yml stop edge frontend
```

Verify `/`, canonical and OG URLs, hashed and stable asset cache headers,
`/static/`, `/media/`, `/api/v1/ready/`, `/admin/`, `/accounts/`, `/courses/`,
`/blog/`, webhook and payment flows, CSRF, redirects and 6/11 MiB upload limits.
From an authorized account test a valid presigned download and expiry; test an
unsigned GET, PUT, bucket listing and management endpoint all fail externally.
Verify certificate issuance and unrelated sites. Do not log signed URLs.
The proxy checks request shape and method; SeaweedFS validates the signature.

Rollback uses the saved previous checkout, its original Compose files and the
matching image tags. Restore the previous services and verify readiness before
restoring the saved Caddy configuration. Assess migration compatibility before
returning to older code and retain all volumes.

For example, if the old deployment used the two original Compose files and the
saved image tags were `tisa-store:rollback` and `tisa-frontend:rollback`, run
these commands **from the saved old release directory**, using the same project
name and its original environment. Substitute the tags actually recorded:

```sh
export TISA_IMAGE=tisa-store:rollback
export TISA_FRONTEND_IMAGE=tisa-frontend:rollback
docker compose -f docker-compose.yml -f compose.seaweed.yml up -d --no-build db seaweedfs backend frontend edge
# Restore the saved complete Caddy configuration, validate it, and reload Caddy
# with the existing server-specific command.
```

This recreates the backend and may cause a short interruption. Do not copy this
example blindly if the previous deployment used a different Compose command or
external S3. Before serving the existing media volume publicly, audit its actual
contents for legacy private video files: early migrations used default storage,
and repository code cannot establish what is already in a production volume.

Confirm `DJANGO_MEDIA_ROOT` is `/app/media` (or adjust the deployment consistently)
and that `TISA_BACKEND_PORT` matches the sample's upstream. Use an HTTPS
canonical `DJANGO_SITE_URL` without a path or trailing slash. If a separate
proxy sits in front of Caddy, review trusted proxy configuration explicitly;
the example assumes Caddy terminates client TLS directly. Confirm the storage
bridge is inaccessible to untrusted containers and outside networks.
