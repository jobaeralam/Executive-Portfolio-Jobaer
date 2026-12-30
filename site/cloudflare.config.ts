import { bindings, defineConfig } from 'cf/config';

// Worker settings for the portfolio. Secrets are never written here: add them in the Cloudflare
// dashboard (Workers, jobaeralam-site, Settings, Variables and Secrets) or with `npx cf secret`.
export default defineConfig(() => ({
  worker: {
    name: 'jobaeralam-site',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    env: {
      DATABASE_URL: bindings.secret(),   // Neon connection string
      RESEND_API_KEY: bindings.secret(), // Resend key (sending access)
      GITHUB_CLIENT_ID: bindings.secret(),     // GitHub OAuth app (dashboard sign-in)
      GITHUB_CLIENT_SECRET: bindings.secret(),
      SESSION_SECRET: bindings.secret(),       // signs the dashboard session cookie
      ADMIN_GITHUB_USERS: bindings.secret(),   // GitHub usernames allowed into /admin
      AZURE_STORAGE_ACCOUNT: bindings.secret(), // Azure Blob Storage for uploads
      AZURE_STORAGE_KEY: bindings.secret(),
    },
  },
}));
