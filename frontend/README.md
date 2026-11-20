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
