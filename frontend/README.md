# TisaVista home islands

Django owns `/`, document metadata, navigation, the hero, founders and editorial content. React enhances the four public catalogue sections using same-origin API requests. Without JavaScript or a frontend build, the server-rendered content remains available. A section displays loading, empty and retryable error states independently. Persian/English labels and number formatting follow the document language; FAQ uses native keyboard-accessible details/summary controls.

## Browser authentication API

The existing django-allauth browser API is available under `/api/v1/auth/browser/v1/`. It uses same-origin session cookies and requires CSRF on mutations: first GET `config`, then send the `csrftoken` cookie as `X-CSRFToken`. Logging in rotates the token, so read the cookie again after login.

Use `auth/login` (POST with `email` or `username` and `password`), `auth/signup` (POST with `username`, `email`, `password`), `auth/email/verify` (POST with `key`), and `auth/session` (GET for session state, DELETE to log out). Password flows are `auth/password/request`, `auth/password/reset`, and `account/password/change`. These are allauth endpoints and return allauth's response format, which differs from the DRF error envelope. Email verification remains mandatory: an unverified signup does not get profile access, and after verification the user may need to log in. Only the browser client is enabled; no app session-token authentication is exposed.

The existing Django account pages remain in place until the React account screens are migrated.

## Source structure

- `src/main.tsx` is the Vite entry point.
- `src/app/` connects React to the existing Django-rendered pages.
- `src/features/` contains feature components and their tests.
- `src/shared/api/` contains the shared HTTP client and request helpers.
- `src/shared/styles/` contains the Tailwind entry and shared island styles. Prefer Tailwind utility classes for new component styles.
- `src/schema.d.ts` is generated from the backend API schema; `src/test/` contains test setup.

The application is still hybrid: these folders do not yet replace Django templates or the authentication and content-management flows.

Requires Node 22 and pnpm 10.11.0.

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

Run Django normally after building. Vite writes hashed assets and its manifest to `backend/static/home/`. The Django template tag loads the manifest and includes the generated CSS/module script. Build **before** `collectstatic` in deployment and ship the manifest with the backend source. Assets are ignored by Git and must be rebuilt from the lockfile. For development, use `pnpm dev` (build watch) alongside Django. No cross-origin frontend server or CORS configuration is needed.

Types are generated from the real backend OpenAPI contract:

```sh
cd backend
python manage.py spectacular --validate --fail-on-warn --file ../api-schema.yml
cd ../frontend
pnpm types
```

Commit both `api-schema.yml` and `src/schema.d.ts` when the API changes. Public API requests are read-only and share session cookies. Future mutations must explicitly include the Django CSRF token; they are outside this phase.

Phase 6 also mounts React panels inside the existing account tabs. The cart and checkout pages render their main content in React through the shared Django page shell; JavaScript and a built frontend are required for these pages. The legacy checkout POST remains available for compatibility. Password changes retain their existing Django flow. Product actions use `/api/v1/cart/` and `/api/v1/wishlist/`. All mutations read the current CSRF cookie immediately before sending the request. The cart GET initializes the guest session/CSRF cookie. Profile email and username are read-only in this API; email changes continue through the existing account flow. Profile images retain the 5 MB backend validation. Ticket responses and statuses are read-only; only subject/message can be submitted. Account lists follow pagination until all pages are loaded.

Phase 7 adds owner-scoped order history, checkout, payment initiation and purchased-file downloads. Checkout persists a UUID key in session storage so repeating a request after a lost response returns the original order. A changed payload with the same key returns 409; “شروع سفارش تازه” explicitly creates a new draft key. Payment is a separate button and has no automatic retry. The server reuses an existing gateway authority instead of overwriting it. For an expired gateway request, start a new order explicitly.

Run backend migrations before starting the new version (`orders.0007_order_checkout_key`). The callback URL is `/api/v1/site/payment/callback/`, server verification alone marks an order paid, and cart contents added after checkout are preserved. Signed download URLs are requested only on an explicit download click, expire after 600 seconds and are never included in catalogue/order metadata. Storage must be configured with working S3/MinIO credentials. Local preview disables real payment credentials.


Phase 8 adds `pnpm test:e2e` (Chromium desktop/mobile/RTL, a fresh temporary Django database per run and seeded test account) and axe accessibility checks. Set `TISA_E2E_PYTHON` to the backend virtualenv Python and run `pnpm exec playwright install chromium` first. The server uses port 8099 and refuses to seed outside `config.setting.test with TISA_E2E=1`; payment navigation is mocked. Browser tests are configured for CI and must pass there before release. `pnpm build` enforces total gzip budgets of 140 KiB JavaScript and 6 KiB CSS. See `../deploy/README.md` for image build, TLS, migration and rollback instructions.
