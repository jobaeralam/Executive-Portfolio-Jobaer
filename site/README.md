# jobaeralam.com — dynamic version (Astro + Azure Static Web Apps + Neon)

Every part of the site is a typed content document stored in Postgres (Neon). The `/admin` dashboard builds its
edit forms from the same Zod schemas (`src/content/schema.ts`), so adding a field there adds it to the dashboard.

## How it fits together
```
Visitors ──> Azure Static Web App (pre-built pages, free, CDN)         <── GitHub Actions builds from Neon
Owner ─────> /admin (static pages) ──> /api/admin/* Azure Function ──> Neon Postgres
                 sign-in: Azure's built-in GitHub login               └─> Azure Blob Storage (uploads)
Publish ──> API calls GitHub (repository_dispatch) ──> workflow rebuilds the site and deploys (~2 min)
Contact form ──> /api/contact (same Function) ──> Resend (notification + thank-you) + dashboard inbox
```
* `src/` — the Astro site and admin pages. `src/api/` — the API (one `handle(Request)` function).
* `../api/` — the Azure Function wrapper. The workflow bundles `src/api` into `api/dist/portal.cjs`.
* If Neon is down during a build the build **fails** (`REQUIRE_DB=1`) instead of publishing stale content.

## Run locally
```
npm install
npm test
npm run build && npm run build:api
node scripts/local-portal.mjs      # http://localhost:4400 — site + dashboard (pretends you're signed in)
```
Without `DATABASE_URL` the local portal uses an in-memory database, so nothing real is touched.
To work against Neon, put `DATABASE_URL=...` in `site/.dev.vars` and run
`node --env-file=.dev.vars scripts/local-portal.mjs`.

## One-time setup (secrets never go in git or chat)
1. **Neon**: `npm run db:migrate && npm run db:seed` (with `DATABASE_URL` set, see `.dev.vars` above).
2. **GitHub repo secret** `DATABASE_URL` (Settings > Secrets and variables > Actions) — used by the build.
3. **Azure Static Web App > Environment variables** (these are read by the Function):
   `DATABASE_URL`, `RESEND_API_KEY`, `ADMIN_GITHUB_USERS` (e.g. `jobaeralam`),
   `AZURE_STORAGE_ACCOUNT`, `AZURE_STORAGE_KEY` (container `media`, private), `GH_DISPATCH_TOKEN`
   (fine-grained GitHub token for this repo; permission "Contents: Read and write" so it can trigger the rebuild).
4. Sign in at `/admin` with GitHub. Only usernames in `ADMIN_GITHUB_USERS` can use the API.

## How editing works
Save draft → Publish. Each publish keeps the previous version for one-click restore. Publishing triggers a rebuild;
the change shows on the public site in about 2 minutes.
