import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://www.jobaeralam.com',
  output: 'server',
  // No Astro <Image> or sessions are used, so skip the extra Cloudflare bindings (Images, KV).
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: false,
  trailingSlash: 'never',
  build: { inlineStylesheets: 'auto' },
  compressHTML: true,
});
