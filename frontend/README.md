# TisaVista home islands

Django owns `/`, document metadata, navigation, the hero, founders and editorial content. React enhances the four public catalogue sections using same-origin API requests. Without JavaScript or a frontend build, the server-rendered content remains available. A section displays loading, empty and retryable error states independently. Persian/English labels and number formatting follow the document language; FAQ uses native keyboard-accessible details/summary controls.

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

Phase 6 also mounts React panels inside the existing account tabs and cart page. Orders and password changes retain their existing Django flow. Product actions use `/api/v1/cart/` and `/api/v1/wishlist/`. All mutations read the current CSRF cookie immediately before sending the request. The cart GET initializes the guest session/CSRF cookie. Profile email and username are read-only in this API; email changes continue through the existing account flow. Profile images retain the 5 MB backend validation. Ticket responses and statuses are read-only; only subject/message can be submitted. Account lists follow pagination until all pages are loaded.

Phase 7 adds owner-scoped order history, checkout, payment initiation and purchased-file downloads. Checkout persists a UUID key in session storage so repeating a request after a lost response returns the original order. A changed payload with the same key returns 409; “شروع سفارش تازه” explicitly creates a new draft key. Payment is a separate button and has no automatic retry. The server reuses an existing gateway authority instead of overwriting it. For an expired gateway request, start a new order explicitly.

Run backend migrations before starting the new version (`orders.0007_order_checkout_key`). The callback URL remains `/payment/callback/`, server verification alone marks an order paid, and cart contents added after checkout are preserved. Signed download URLs are requested only on an explicit download click, expire after 600 seconds and are never included in catalogue/order metadata. Storage must be configured with working S3/MinIO credentials. Local preview disables real payment credentials.


Phase 8 adds `pnpm test:e2e` (Chromium desktop/mobile/RTL, a fresh temporary Django database per run and seeded test account) and axe accessibility checks. Set `TISA_E2E_PYTHON` to the backend virtualenv Python and run `pnpm exec playwright install chromium` first. The server uses port 8099 and refuses to seed outside `config.e2e_settings`; payment navigation is mocked. Browser tests are configured for CI and must pass there before release. `pnpm build` enforces total gzip budgets of 140 KiB JavaScript and 6 KiB CSS. See `../deploy/README.md` for image build, TLS, migration and rollback instructions.
