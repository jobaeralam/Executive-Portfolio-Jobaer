// Exercises the bundled API (api/dist/portal.cjs, the exact file the Azure Function loads) with an in-memory database.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

process.env.PORTAL_DEV = '1';
let handle;
const env = { ADMIN_GITHUB_USERS: 'jobaeralam', PORTAL_DEV: '1' };
const H = 'https://www.example.test';
const principal = (u = 'jobaeralam') => Buffer.from(JSON.stringify({ identityProvider: 'github', userId: '1', userDetails: u, userRoles: ['authenticated'] })).toString('base64');
const call = (path, { method = 'GET', user = 'jobaeralam', body, origin = H, raw } = {}) => {
  const headers = new Headers({ host: 'www.example.test' });
  if (user) headers.set('x-ms-client-principal', principal(user));
  if (origin && method !== 'GET') headers.set('origin', origin);
  let b = raw;
  if (body !== undefined) { headers.set('content-type', 'application/json'); b = JSON.stringify(body); }
  return handle(new Request(H + path, { method, headers, body: b }), env);
};

before(() => {
  execFileSync(process.execPath, ['scripts/build-api.mjs'], { stdio: 'ignore' });
  handle = createRequire(import.meta.url)('../../../api/dist/portal.cjs').handle;
});

test('admin API rejects anonymous and non-allow-listed users', async () => {
  assert.equal((await call('/api/admin/content', { user: null })).status, 401);
  assert.equal((await call('/api/admin/content', { user: 'stranger' })).status, 403);
  assert.equal((await call('/api/admin/content')).status, 200);
});

test('writes must come from the same origin', async () => {
  assert.equal((await call('/api/admin/content/faq', { method: 'PUT', body: {}, origin: 'https://evil.test' })).status, 403);
  assert.equal((await call('/api/admin/content/faq', { method: 'PUT', body: {}, origin: null })).status, 403);
});

test('draft -> validate -> publish -> history -> rollback', async () => {
  const cur = await (await call('/api/admin/content/hero')).json();
  assert.equal(cur.ok, true); assert.ok(cur.schema.properties.status);
  const bad = await call('/api/admin/content/hero', { method: 'PUT', body: { value: { x: 1 } } });
  assert.equal(bad.status, 422);
  const v1 = { ...cur.working, status: 'FIRST' };
  assert.equal((await call('/api/admin/content/hero', { method: 'PUT', body: { value: v1 } })).status, 200);
  assert.equal((await (await call('/api/admin/content/hero')).json()).hasDraft, true);
  const pub = await call('/api/admin/content/hero?action=publish', { method: 'POST' });
  assert.equal(pub.status, 200); assert.equal((await pub.json()).rebuild, false); // no GH token configured
  await call('/api/admin/content/hero', { method: 'PUT', body: { value: { ...v1, status: 'SECOND' } } });
  await call('/api/admin/content/hero?action=publish', { method: 'POST' });
  const item = await (await call('/api/admin/content/hero')).json();
  assert.equal(item.published.status, 'SECOND');
  const rb = await call('/api/admin/content/hero?action=rollback', { method: 'POST', body: { version: item.versions[0].id } });
  assert.equal(rb.status, 200);
  assert.equal((await (await call('/api/admin/content/hero')).json()).published.status, 'FIRST');
  assert.equal((await call('/api/admin/content/nope')).status, 404);
});

test('media: upload, list, public download with cache headers, delete', async () => {
  const fd = new FormData(); fd.append('file', new File([new Uint8Array([71, 73, 70])], 'My Pic.gif'));
  const up = await (await handle(new Request(H + '/api/admin/media', { method: 'POST', headers: { origin: H, host: 'www.example.test', 'x-ms-client-principal': principal() }, body: fd }), env)).json();
  assert.equal(up.ok, true); assert.match(up.url, /^\/api\/media\/[0-9a-f]{8}-my-pic\.gif$/);
  const got = await call(up.url, { user: null });
  assert.equal(got.status, 200); assert.equal(got.headers.get('content-type'), 'image/gif');
  assert.match(got.headers.get('cache-control'), /immutable/);
  const bad = new FormData(); bad.append('file', new File(['x'], 'a.html'));
  assert.equal((await handle(new Request(H + '/api/admin/media', { method: 'POST', headers: { origin: H, host: 'www.example.test', 'x-ms-client-principal': principal() }, body: bad }), env)).status, 415);
  assert.equal((await call('/api/media/..%2f..%2fsecret', { user: null })).status, 404);
  assert.equal((await call('/api/admin/media?key=' + up.url.split('/').pop(), { method: 'DELETE' })).status, 200);
  assert.equal((await call(up.url, { user: null })).status, 404);
});

test('contact form: validation and honeypot', async () => {
  assert.equal((await call('/api/contact', { method: 'POST', user: null, body: {} })).status, 400);
  const bot = await call('/api/contact', { method: 'POST', user: null, body: { website: 'spam' } });
  assert.equal(bot.status, 200);
});

test('unknown routes 404', async () => { assert.equal((await call('/api/other', { user: null })).status, 404); });
