# S M Jobaer Alam — portfolio (`www.jobaeralam.com`)

Dynamic site: **Astro** pages pre-built from a **Neon Postgres** content database, hosted on **Azure Static Web Apps**,
with a GitHub-protected `/admin` dashboard and an Azure Functions API.

* `site/` — the Astro project, admin pages and API source. **Start with [site/README.md](site/README.md)** (architecture, local run, secrets).
* `api/` — Azure Functions wrapper (bundles `site/src/api` at deploy time).
* `.github/workflows/` — build + deploy (runs on push to `main`, on pull requests, and when the dashboard publishes).
* The previous static version is kept on the `old-static` branch.
