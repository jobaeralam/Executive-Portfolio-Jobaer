import { defineConfig } from 'astro/config';

// Fully static output: pages are rendered at build time from the content database (see src/lib/content.ts)
// and deployed to Azure Static Web Apps. The dashboard API runs as an Azure Function (src/api, bundled into api/dist).
export default defineConfig({
  site: 'https://www.jobaeralam.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'auto' },
  compressHTML: true,
});
