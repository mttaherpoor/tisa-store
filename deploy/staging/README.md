# Local staging smoke environment

This disposable Caddy stack serves the application on `http://localhost:8088/`.
It uses a fresh PostgreSQL 17 database in tmpfs. Database contents disappear
when the database container stops.

```sh
docker build --target production -t tisa-store:local ./backend
docker compose -f deploy/staging/compose.yml up -d --build
curl -f http://localhost:8088/
curl -f http://localhost:8088/api/v1/ready/
```

Set `TISA_STAGING_IMAGE` to use an existing backend release image.
Stop with `docker compose -f deploy/staging/compose.yml down`.
The stack uses placeholder credentials and does not configure S3, payment or TLS.
