# jobaeralam.com — v2 (Astro + Cloudflare + Neon)

Every part of the site is a typed content document stored in Postgres (Neon). The `/admin` dashboard builds its
edit forms from the same Zod schemas (`src/content/schema.ts`), so adding a field there adds it to the dashboard.
If the database is unreachable the site falls back to `src/content/seed.json`, so it never shows an empty page.

## Run locally
```
npm install
npm run dev          # http://localhost:4321  (no database needed: content = seed, drafts live in memory)
# dashboard: http://localhost:4321/admin/login  -> "Local development sign-in"
npm test
```

## One-time setup (done by the site owner, secrets never go in git or chat)
1. **Neon**: create a project in Singapore (aws-ap-southeast-1). Put the connection string in `site/.dev.vars`
   as `DATABASE_URL=...` (git-ignored), then `npm run db:migrate && npm run db:seed`.
2. **GitHub OAuth app**: callback URL `https://<your-domain>/api/auth/callback`.
3. **Cloudflare**: `npx cf auth`, then set secrets: `DATABASE_URL`, `RESEND_API_KEY`, `GITHUB_CLIENT_ID`,
   `GITHUB_CLIENT_SECRET`, `SESSION_SECRET` (random, 32+ chars), `ADMIN_GITHUB_USERS` (comma-separated GitHub usernames).
4. `npm run deploy:check`, then `npm run deploy`.
5. Before pointing the domain at Cloudflare, copy **every** existing DNS record (MX, SPF, DKIM, autodiscover,
   Resend, Google verification) so email keeps working.

## How editing works
Save draft -> Preview draft (admin only, never indexed) -> Publish. Each publish keeps the previous version for
one-click restore. Public pages are edge-cached ~60 s, so a publish shows within about a minute.

## Not built yet
Image / file uploads (Cloudflare R2). Until then, images and downloads are files in `public/`.
