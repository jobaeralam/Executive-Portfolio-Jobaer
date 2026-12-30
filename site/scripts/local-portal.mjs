// Local stand-in for Azure Static Web Apps: serves site/dist and routes /api to the same bundle the Azure Function
// uses. It pretends you are signed in as the first ADMIN_GITHUB_USERS entry (default "local-dev") — local use only.
//   npm run build && npm run build:api && node scripts/local-portal.mjs      (http://localhost:4400)
// Without DATABASE_URL it uses an in-memory database, so nothing real is touched.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist', import.meta.url));
const { handle } = createRequire(import.meta.url)('../../api/dist/portal.cjs');
process.env.PORTAL_DEV = process.env.DATABASE_URL ? '' : '1';
const user = (process.env.ADMIN_GITHUB_USERS || 'local-dev').split(',')[0].trim();
const env = { ...process.env, ADMIN_GITHUB_USERS: user, PORTAL_DEV: process.env.DATABASE_URL ? '' : '1' };
const principal = Buffer.from(JSON.stringify({ identityProvider: 'github', userId: 'local', userDetails: user, userRoles: ['authenticated'] })).toString('base64');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.zip': 'application/zip', '.txt': 'text/plain', '.xml': 'application/xml', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) headers.set(k, String(v));
    headers.set('x-ms-client-principal', principal);
    const r = await handle(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  let p = decodeURIComponent(url.pathname).replace(/\/+$/, '') || '/index';
  const file = [p, p + '.html', p + '/index.html'].map((x) => path.join(root, x)).find((f) => f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile());
  if (!file) { res.writeHead(404, { 'content-type': types['.html'] }); res.end(fs.readFileSync(path.join(root, '404.html'))); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file));
}).listen(4400, '127.0.0.1', () => console.log(`Local portal on http://localhost:4400 (admin: ${user})`));
