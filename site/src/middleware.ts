import { defineMiddleware } from 'astro:middleware';

/* Edge cache for public pages. Rendering reads the database, so each Cloudflare location keeps the
   finished HTML for a short time. Visitors get cached HTML instantly; the database is only queried
   about once a minute per location. After you publish in the dashboard, pages refresh within ~1 minute. */
const CACHEABLE = (p: string) => !p.startsWith('/admin') && !p.startsWith('/api') && !p.startsWith('/_');

export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.request.method !== 'GET' || !CACHEABLE(ctx.url.pathname)) return next();
  const cache = (globalThis as any).caches?.default as Cache | undefined;
  if (cache) {
    const hit = await cache.match(ctx.request);
    if (hit) return hit;
  }
  const res = await next();
  if (cache && res.status === 200 && res.headers.get('content-type')?.includes('text/html')) {
    const waitUntil = (ctx.locals as any).cfContext?.waitUntil?.bind((ctx.locals as any).cfContext);
    const store = cache.put(ctx.request, res.clone());
    waitUntil ? waitUntil(store) : void store;
  }
  return res;
});
