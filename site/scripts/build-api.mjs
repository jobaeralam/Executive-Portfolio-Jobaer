// Bundles the dashboard/contact API (src/api/router.ts) into api/dist/portal.cjs for the Azure Function.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../../api/dist/portal.cjs', import.meta.url));
await build({
  entryPoints: [fileURLToPath(new URL('../src/api/router.ts', import.meta.url))],
  outfile: out, bundle: true, platform: 'node', format: 'cjs', target: 'node20', minify: true, legalComments: 'none', logLevel: 'info',
});
