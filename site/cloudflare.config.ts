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
      MEDIA: bindings.r2({ name: 'jobaeralam-media' }), // uploaded images and files
    },
  },
}));
