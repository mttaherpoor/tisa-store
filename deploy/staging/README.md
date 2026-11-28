# Local staging smoke environment

This disposable HTTP environment exercises the production image behind Nginx on `http://localhost:8088`. It uses a fresh PostgreSQL database stored in tmpfs, separate from the preview and production databases. The static volume belongs to the `tisa-local-staging` Compose project. Database contents disappear when the database container stops. Do not use this configuration or its placeholder secrets on a public server.

Build the production image as `tisa-store:phase9` first, or set `TISA_STAGING_IMAGE` to a locally built candidate image. Start with:

```sh
docker compose -f deploy/staging/compose.yml up -d
curl -f http://localhost:8088/api/v1/ready/
```

Stop with `docker compose -f deploy/staging/compose.yml down`. This stack uses an intentionally invalid payment merchant value; do not initiate payments. It does not configure S3 or TLS and contains no production data. Test real gateway sandbox, private storage, HTTPS, backups and rollback separately on the target staging environment before release. `nginx:latest` is used for the local smoke test; the production Compose configuration specifies its own version.
