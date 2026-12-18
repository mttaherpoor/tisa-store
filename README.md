# TisaVista

**English** · [فارسی](README.fa.md)

TisaVista is a Persian-language storefront for GIS and spatial analysis courses. Learners can follow learning paths, read articles, buy courses through Zarinpal and access purchased files from their account. The storefront also supports wishlists, order history and support tickets.

The React frontend and Django REST API share one origin. Django manages sessions and permissions. In production, Nginx serves the frontend build and routes API traffic to Django. PostgreSQL stores application data, and private course files are accessed through time-limited download links.

## Try it locally

The quickest way to explore the storefront uses a temporary SQLite database, sample courses and a prelinked test account. It requires Bash, Python 3.12, uv, Node.js 22 and pnpm 10.11.0. On Windows, run these commands in WSL.

```bash
git clone https://github.com/mttaherpoor/tisa-store.git
cd tisa-store
uv sync --locked --project backend
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend build
bash scripts/telegram-preview.sh
```

1. Open [the local sign-in page](http://127.0.0.1:8102/accounts/login/) and enter `09120000001`.
2. Select **ارسال کد ورود در تلگرام** to request a code. The test account is already linked, so you can skip the connection step.
3. Enter the six digits printed in the terminal running the preview. Visit [your account](http://127.0.0.1:8102/accounts/profile/) to confirm the session.

The preview runs on loopback and never contacts Telegram. Stop it with `Ctrl+C`. Each run starts with a fresh database. Rebuild the frontend after changing React code.

## How sign-in works

On a live installation, enter an Iranian mobile number and open the bot link. Start a private chat, share your own contact using the bot keyboard, then return to the site and request a code. The server checks that the contact belongs to the sender and matches the requested number. Returning users can request a code directly.

- A connection link expires after 10 minutes. A mobile number can request up to five links and three codes per 10 minutes.
- A six-digit code expires after two minutes or five incorrect attempts. A successful sign-in consumes it. Sending a replacement invalidates the previous code.
- The database stores a hash of the code. Django rotates the CSRF token at sign-in. Browser requests use session cookies and CSRF protection.
- Email delivery is reserved for the contact form. Administrators also sign in through Telegram.

See the [browser API guide](frontend/README.md) for request details and the [OpenAPI schema](api-schema.yml) for the API contract.

## Run checks

Run these commands from the repository root after installing dependencies and building the frontend. The Django suite requires PostgreSQL 17 and a role allowed to create test databases. Local defaults use peer authentication on port `5434`. For TCP, set `TISA_TEST_POSTGRES_HOST` and, as needed, `TISA_TEST_POSTGRES_PORT`, `TISA_TEST_POSTGRES_USER`, `TISA_TEST_POSTGRES_PASSWORD` and `TISA_TEST_POSTGRES_DB`.

```bash
(
  cd backend
  export DJANGO_SETTINGS_MODULE=config.setting.test
  uv run python manage.py check
  uv run python manage.py makemigrations --check --dry-run
  uv run python manage.py test --noinput
)
pnpm --dir frontend test
pnpm --dir frontend exec playwright install chromium
TISA_E2E_PYTHON="$PWD/backend/.venv/bin/python" pnpm --dir frontend test:e2e
```

Playwright starts an isolated test server on port `8099`. Set `TISA_E2E_PORT` to choose another port. The [CI workflow](.github/workflows/quality.yml) also validates the schema and generated TypeScript types.

## Deploy

> **Migration warning** — [core.0009](backend/apps/core/migrations/0009_telegram_auth.py) assumes an empty user table. It removes the former sign-in identifiers without converting existing accounts. Back up the database and plan a separate data migration if accounts already exist.

Follow the [deployment and rollback guide](deploy/README.md) and [secret file instructions](secrets/README.md). Set the public HTTPS origin and bot username. Mount the bot token and an independent webhook secret as files. Keep credentials out of Git and disable terminal delivery on public servers.

Once the backend is running and the public proxy forwards `/telegram/webhook/` with the Telegram secret header intact, register the webhook:

```bash
docker compose exec backend python manage.py set_telegram_webhook
```

The command calls Telegram’s `setWebhook` and verifies the registered URL with `getWebhookInfo`. Repeat it after changing the origin or rotating credentials. Test a real contact exchange, sign-in, sign-out and contact form delivery before opening the site to customers.

## Repository map

| Path | Contents |
| --- | --- |
| [backend/apps](backend/apps/) | Django apps for accounts, courses, content, carts, orders and payments |
| [backend/config](backend/config/) | Settings, routing, storage and secret handling |
| [frontend/src](frontend/src/) | React pages, shared components, translations and API client |
| [frontend/e2e](frontend/e2e/) | Playwright scenarios and isolated server |
| [deploy](deploy/) | Nginx configuration, staging and release procedures |
