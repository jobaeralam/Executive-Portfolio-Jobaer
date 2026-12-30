import type { APIRoute } from 'astro';
import { siteEnv } from '../../lib/env';
import { mediaStore, TYPES, extOf } from '../../lib/admin/media';

export const prerender = false;
/** Public file delivery. Names contain a random id, so a file never changes once uploaded: cache it forever. */
export const GET: APIRoute = async ({ params }) => {
  const key = params.key ?? '';
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(key)) return new Response('Not found', { status: 404 });
  const m = mediaStore(siteEnv()); const o = m && (await m.get(key));
  if (!o) return new Response('Not found', { status: 404 });
  const type = TYPES[extOf(key)] ?? 'application/octet-stream'; // never trust stored type
  const h = new Headers({ 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
  if (type === 'application/zip') h.set('Content-Disposition', `attachment; filename="${key.slice(9)}"`);
  return new Response(o.body as BodyInit, { headers: h });
};
