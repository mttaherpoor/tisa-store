# TisaVista frontend

React renders the storefront, navigation, account, cart and checkout screens. It reads catalogue and account data from same-origin APIs. In Docker, the frontend serves prerendered English and Persian homepages with canonical and Open Graph metadata from the configured public origin. React hydrates the homepage and loads the live catalogue. The no-cache `/api/v1/home-context/` endpoint supplies the cart count, account name and one-time notices. Django still supplies the document for other pages and provides a standalone homepage for local Python development.

## Browser authentication API

The existing django-allauth browser API is available under `/api/v1/auth/browser/v1/`. It uses same-origin session cookies and requires CSRF on mutations: first GET `config`, then send the `csrftoken` cookie as `X-CSRFToken`. Logging in rotates the token, so read the cookie again after login.

Use `auth/login` (POST with `email` or `username` and `password`), `auth/signup` (POST with `username`, `email`, `password`), `auth/email/verify` (POST with `key`), and `auth/session` (GET for session state, DELETE to log out). Password flows are `auth/password/request`, `auth/password/reset`, and `account/password/change`. These are allauth endpoints and return allauth's response format, which differs from the DRF error envelope. Email verification remains mandatory: an unverified signup does not get profile access, and after verification the user may need to log in. Only the browser client is enabled; no app session-token authentication is exposed.

## Source structure

- `src/main.tsx` is the Vite entry point.
- `src/app/` connects React to the existing Django-rendered pages.
- `src/features/` contains feature components and their tests.
- `src/shared/api/` contains the shared HTTP client and request helpers.
- `src/shared/styles/` contains the Tailwind entry and shared island styles. Prefer Tailwind utility classes for new component styles.
- `src/schema.d.ts` is generated from the backend API schema; `src/test/` contains test setup.

React uses English source messages and the Persian catalogue in `src/locales/fa.json`. Use `translate` for labels and `formatMessage` for messages with named placeholders. Pass the language explicitly when prerendering a document. Persian is the storefront default. Django's app-level `locale/fa/LC_MESSAGES/` catalogues still handle its own templates and server messages.

Requires Node 22 and pnpm 10.11.0.

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

Vite writes the build and manifest to `frontend/dist/`. For a local Python server, build the frontend before starting Django and open the server root (`/`). For Docker development, use `docker compose -f docker-compose-dev.yml up --build` with the development environment configured. Open `http://localhost:3000/` for the storefront. Nginx serves the frontend build and forwards API requests on that origin to Django.

The backend and frontend images are built separately. In Docker, Django renders the compatibility document from the read-only template mount and uses the frontend service's stable asset entries. JSON APIs remain under `/api/v1/`, while the storefront uses routes such as `/products/` and `/blog/`.

Types are generated from the real backend OpenAPI contract:

```sh
cd backend
python manage.py spectacular --validate --fail-on-warn --file ../api-schema.yml
cd ../frontend
pnpm types
```

Commit both `api-schema.yml` and `src/schema.d.ts` when the API changes. Authenticated requests share session cookies. Mutations send the current Django CSRF token.

Phase 6 also mounts React panels inside the existing account tabs. The cart and checkout pages render their main content in React through the shared Django page shell; JavaScript and a built frontend are required for these pages. The legacy checkout POST remains available for compatibility. Password changes retain their existing Django flow. Product actions use `/api/v1/cart/` and `/api/v1/wishlist/`. All mutations read the current CSRF cookie immediately before sending the request. The cart GET initializes the guest session/CSRF cookie. Profile email and username are read-only in this API; email changes continue through the existing account flow. Profile images retain the 5 MB backend validation. Ticket responses and statuses are read-only; only subject/message can be submitted. Account lists follow pagination until all pages are loaded.

Checkout persists a UUID key in session storage so retrying after a lost response returns the original order. A changed payload with the same key returns 409. “شروع سفارش تازه” creates a new draft key. The payment button sends an explicit request. The backend reuses a usable authority or opens a new payment attempt for the same order when the previous attempt can no longer be used.

The callback URL remains `/api/v1/site/payment/callback/`. The server verifies payment before marking the order paid and removing purchased quantities from the cart. Purchased-file requests are scoped to the order owner. Signed download URLs are requested on an explicit click, expire after 600 seconds and are excluded from catalogue and order metadata. Local smoke tests use mocked payment navigation.


`pnpm test:e2e` runs Chromium desktop/mobile/RTL and axe against an isolated, seeded Django server on port 8099. Set `TISA_E2E_PYTHON` to the backend virtualenv Python and run `pnpm exec playwright install chromium` first. To test the prerendered homepage, set `TISA_E2E_BASE_URL` to a seeded Docker test stack. Use the same origin as its `STOREFRONT_SITE_URL`. Payment navigation is mocked. `pnpm build` enforces total gzip budgets of 140 KiB JavaScript and 6 KiB CSS. See `../deploy/README.md` for image build, TLS, migration and rollback instructions.
