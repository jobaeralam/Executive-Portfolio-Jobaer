import { defineMiddleware } from 'astro:middleware';
import { getAdmin } from './lib/admin/auth';
import { siteEnv } from './lib/env';

/* 1) /admin and /api/admin require a signed-in admin; writes must be same-origin JSON.
   2) Public pages are cached at the edge for a short time. Rendering reads the database, so each
      Cloudflare location keeps the finished HTML for ~1 minute: visitors get it instantly and the
      database is queried about once a minute per location. */
const isAdminPath = (p: string) => p === '/admin' || p.startsWith('/admin/');
const isAdminApi = (p: string) => p.startsWith('/api/admin/');
const PUBLIC_OPEN = new Set(['/admin/login']);
const cacheable = (p: string) => !isAdminPath(p) && !p.startsWith('/api') && !p.startsWith('/_');

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname } = ctx.url;
  const env = siteEnv();

  if ((isAdminPath(pathname) && !PUBLIC_OPEN.has(pathname)) || isAdminApi(pathname)) {
    const admin = await getAdmin(ctx.request, env as any);
    if (!admin) {
      return isAdminApi(pathname)
        ? new Response(JSON.stringify({ ok: false, error: 'unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } })
        : ctx.redirect('/admin/login');
    }
    if (ctx.request.method !== 'GET' && ctx.request.method !== 'HEAD') {
      const origin = ctx.request.headers.get('origin');
      const sameOrigin = origin ? new URL(origin).host === ctx.url.host : false;
      const ct = ctx.request.headers.get('content-type') ?? '';
      const jsonBody = ct.includes('application/json') || ctx.request.headers.get('content-length') === '0' || (pathname === '/api/admin/media' && ct.includes('multipart/form-data')) || (pathname === '/api/admin/media' && ctx.request.method === 'DELETE');
      if (!sameOrigin || !jsonBody) return new Response(JSON.stringify({ ok: false, error: 'bad_request_origin' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    }
    (ctx.locals as any).admin = admin;
    const res = await next();
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('X-Frame-Options', 'DENY');
    return res;
  }

  if (ctx.url.searchParams.has('preview') && cacheable(pathname)) {
    const admin = await getAdmin(ctx.request, env as any);
    if (!admin) { const u = new URL(ctx.url); u.searchParams.delete('preview'); return ctx.redirect(u.pathname + u.search); }
    (ctx.locals as any).preview = true;
    return next();
  }
  if (ctx.request.method !== 'GET' || !cacheable(pathname)) return next();
  const cache = (globalThis as any).caches?.default as Cache | undefined;
  if (cache) {
    const hit = await cache.match(ctx.request);
    if (hit) return hit;
  }
  const res = await next();
  if (cache && res.status === 200 && res.headers.get('content-type')?.includes('text/html')) {
    const cf = (ctx.locals as any).cfContext;
    const store = cache.put(ctx.request, res.clone());
    cf?.waitUntil ? cf.waitUntil(store) : void store;
  }
  return res;
});
