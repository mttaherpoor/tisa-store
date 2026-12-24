# Release and rollback

Follow the [Caddy deployment guide](caddy-deployment.md) for the production
Compose files, asset publishing, cutover and rollback. Use the same Compose
files for the production commands below.

## Configuration

Create `secrets/django_secret_key.txt`, `secrets/postgres_password.txt`, `secrets/telegram_bot_token.txt`, `secrets/telegram_webhook_secret.txt`, `secrets/contact_mail_url.txt` and `secrets/zarinpal_merchant_id.txt` on the deployment host before running production Compose, using the `.example` files as guides. They are excluded from Git and the build context. Ensure the backend container user can read the mounted files. For an existing PostgreSQL volume, the password file must match the existing database role password; changing the file alone does not rotate that password. Keep S3 credentials in the untracked `.env`.

Required deployment values include the existing Django/database/Zarinpal variables and:

- `DOCKER_COMPOSE_DJANGO_DEBUG=False` and a strong unique Django secret in `secrets/django_secret_key.txt`.
- `DOCKER_COMPOSE_DJANGO_ALLOWED_HOSTS`: the public hostname plus `localhost` for the container health check.
- `DOCKER_COMPOSE_DJANGO_CSRF_TRUSTED_ORIGINS`: exact public HTTPS origin(s).
- `DJANGO_SITE_URL`: public HTTPS origin used for canonical URLs and sitemap, e.g. `https://tisavista.ir`.
- For private video storage, follow [the S3 deployment and migration guide](storage.md) before restarting the backend.
- `DJANGO_MEDIA_ROOT=/app/media` for the mounted public image volume (the container default).
- `DJANGO_SECURE_SSL_REDIRECT=True` in HTTPS production. For a deliberately local HTTP smoke check only, set this false and use the existing preview settings; secure session/CSRF cookies require HTTPS in production.
- `DJANGO_HSTS_SECONDS`: default 0. Enable a bounded value only after validating TLS and rollback for the deployed hostname. Subdomain/preload HSTS remains disabled by default.

## Telegram sign-in

1. Use an empty user table for migration `core.0009_telegram_auth`. It drops the old identifiers and does not migrate existing users. Back up the database first. Set `DJANGO_TELEGRAM_BOT_USERNAME` to the BotFather username without @ and `DJANGO_SITE_URL` to the public HTTPS origin.
2. Compose mounts the bot token and independent random webhook secret under `/run/secrets/` via `DJANGO_TELEGRAM_BOT_TOKEN_FILE` and `DJANGO_TELEGRAM_WEBHOOK_SECRET_FILE`. Generate the latter with `openssl rand -hex 32`. Keep secrets out of Git, logs and command arguments. Contact delivery uses only `DJANGO_CONTACT_MAIL_URL_FILE`. See the example in `secrets/` and verify contact delivery after deployment.
3. Build both images, start the database, run `docker compose run --rm backend python manage.py migrate --noinput` and start the services. Allow HTTPS POST to `/telegram/webhook/` with the original `X-Telegram-Bot-Api-Secret-Token` header. Run `docker compose exec backend python manage.py set_telegram_webhook`. It calls setWebhook for message updates and checks getWebhookInfo. Repeat after rotating secrets or changing origins.
4. Test a private /start link, share the matching contact, request a code and verify sign-in and logout. If needed, create an administrator with `docker compose exec backend python manage.py createsuperuser --noinput --mobile 09XXXXXXXXX` using the administrator's own number before first connection. Admin uses the same Telegram login.
5. Link lifetime is 10 minutes. Each mobile can request 5 links and 3 codes per 10 minutes. Each code lasts 120 seconds and allows 5 failures. Apply per-client throttling at the trusted public proxy too. The backend counts its immediate peer, which may be a shared proxy. Never enable terminal delivery in public deployments.

The existing external network `shared_net` and volumes `tisa_db`, `tisa_static`, `tisa_media`, `tisa_protected` are retained. Confirm these names refer to the intended environment before release. No production resources are provisioned automatically.

## Validate and build

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm build
pnpm test
cd ../backend
python manage.py test apps --settings=config.setting.test --noinput
python manage.py spectacular --settings=config.setting.test --validate --fail-on-warn --file ../api-schema.yml
cd ../frontend
pnpm types
cd ..
docker compose config --quiet
export TISA_IMAGE=tisa-store:release-YYYYMMDD-N
export TISA_ASSETS_IMAGE=tisa-frontend-assets:release-YYYYMMDD-N
docker compose build backend frontend-assets
```

Tests use a uniquely named temporary PostgreSQL database. Local defaults use PostgreSQL 17 on port 5434 with peer authentication; CI or another environment can override these defaults with `TISA_TEST_POSTGRES_HOST`, `TISA_TEST_POSTGRES_DB`, `TISA_TEST_POSTGRES_USER`, `TISA_TEST_POSTGRES_PASSWORD` and optionally `TISA_TEST_POSTGRES_PORT`. These are separate from application database settings. Test runners create/delete a test database; the role must have CREATEDB. Browser tests explicitly use an isolated temporary SQLite database.

## PostgreSQL 17 upgrade

PostgreSQL 17 cannot start directly from a PostgreSQL 16 data directory. Before starting the updated Compose services against an existing volume, back up and verify the database, then migrate it with a supported major-version upgrade such as `pg_dump`/`pg_restore` or `pg_upgrade`. Keep the old volume and image available for rollback. Merely changing the image tag does not migrate the data.

## Release

1. Record the previous immutable backend and frontend image tags, deployment revision, current migration list and current volume names. Keep the previous images locally or in your registry.
2. Back up the database and public/protected media before schema changes; verify that the backup can be restored into a separate database. For a running database service:

   ```sh
   mkdir -p backups
   docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > backups/pre-release.dump
   ```

3. **The production backend starts with `migrate` automatically. Do not start the candidate against the target database before the checks below.** Use a restored isolated backup and the candidate image first. Override the Compose service command when running checks so the startup command cannot migrate the target database:

   ```sh
   docker compose run --rm --no-deps backend python manage.py payment_migration_preflight
   docker compose run --rm --no-deps backend python manage.py migrate --plan
   ```

   Confirm the commands point to the isolated restore, not production. The preflight reports counts of duplicate slugs, duplicate or unclassified legacy authorities, and inventory values above one. Investigate any blocking results without automatically renaming existing links or altering financial records. Rehearse all migrations and verify financial snapshots on the restore. A preflight pass alone does not establish that production data is safe.

   After a verified backup and a coordinated maintenance window, repeat the read-only preflight and migration plan against the intended target. Apply migrations with the approved deployment procedure. Existing title/slug snapshots use the product values at migration time; historical values are not recoverable if they were never stored.
4. Before removing the old payment callback from a live deployment, let gateway attempts issued by the previous release finish and review outstanding attempts. New gateway requests use `/payment/callback/`. Publish the assets and start the release as described in the [Caddy deployment guide](caddy-deployment.md). Wait for container readiness (`/api/v1/ready/` checks the database); `/api/v1/health/` only checks process liveness.
5. Over the final HTTPS origin verify home, product/blog/path detail pages, CSS/JS, `/robots.txt`, `/sitemap.xml`, login/CSRF, cart, profile and ownership denials. Use mocked/sandbox payment and an isolated order for checkout/callback/download; do not use production payment credentials for a smoke test.
6. Verify logs with `docker compose logs --tail=100 backend`. Keep access logs private and rotate them through the Docker logging driver or host policy; do not log tokens, payment payloads or signed download URLs.

Gunicorn uses a bounded 60-second timeout; gateway HTTP calls have their existing 10-second timeout. Readiness failures return a generic 503 without database connection details.

## Rollback

Restore the previous release using its own Compose files and saved image tags.
See the [Caddy rollback procedure](caddy-deployment.md#caddy-deployment-operator-procedure)
and assess schema compatibility before restoring code or data.

## Verification limits

Local test results and browser checks are recorded in `AUDIT_REPORT.md`. CI browser tests use isolated fixtures and gateway mocks; they do not verify a production TLS proxy, real payment credentials or real S3 bucket policy. Those environment-specific checks must be completed on the target deployment before opening it to customers.

The Docker user `app` must be able to write the public media/static volumes. If the previous deployment wrote public uploads to `/var/www/media`, copy those files into the retained media volume before switching to `/app/media`; changing a mount path does not move existing files. Check this in staging and keep the old container/backup until migration is verified.

Browser suite: `TISA_E2E_PYTHON=/absolute/path/to/python pnpm --dir frontend test:e2e` after installing Chromium with Playwright. It starts its own server on port 8099 and creates a fresh temporary SQLite database for each run and removes it after the test server exits. The seeding command refuses normal application settings. CI runs desktop, mobile English and mobile Persian RTL projects. Checkout tests simulate a lost success response and verify that an explicit retry returns the original order. This suite is separate from Vitest; only `src/**/*.test.{ts,tsx}` belongs to the component suite.

`check --deploy` may report HSTS subdomain/preload warnings with the deliberately conservative defaults. Do not silence them by enabling these options before every affected subdomain has working HTTPS and an operational rollback plan.

Set `DJANGO_ZARINPAL_SANDBOX=True` explicitly for a sandbox deployment; when unset, the application retains its prior DEBUG-based behavior. Compose passes this variable through only when supplied in the environment.
