import { json } from '../lib/admin/http';
import { mediaStore, MAX_BYTES, TYPES, extOf } from '../lib/admin/media';

export async function listMedia(env: any) {
  const m = mediaStore(env); if (!m) return json(503, { ok: false, error: 'no_storage' });
  return json(200, { ok: true, items: (await m.list()).map((i) => ({ ...i, url: '/api/media/' + i.key })) });
}

/** multipart/form-data with a single "file" field. */
export async function uploadMedia(req: Request, env: any) {
  const m = mediaStore(env); if (!m) return json(503, { ok: false, error: 'no_storage' });
  let form: FormData; try { form = await req.formData(); } catch { return json(400, { ok: false, error: 'bad_form' }); }
  const f = form.get('file');
  if (!(f instanceof File)) return json(400, { ok: false, error: 'no_file' });
  const type = TYPES[extOf(f.name)];
  if (!type) return json(415, { ok: false, error: 'type_not_allowed', allowed: Object.keys(TYPES) });
  if (f.size > MAX_BYTES) return json(413, { ok: false, error: 'too_large', maxMB: MAX_BYTES / 1048576 });
  const key = await m.put(f.name, await f.arrayBuffer(), type);
  return json(200, { ok: true, key, url: '/api/media/' + key });
}

export async function deleteMedia(url: URL, env: any) {
  const m = mediaStore(env); if (!m) return json(503, { ok: false, error: 'no_storage' });
  const key = url.searchParams.get('key') ?? '';
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(key)) return json(400, { ok: false, error: 'bad_key' });
  await m.remove(key); return json(200, { ok: true });
}

/** Public file delivery. Names contain a random id, so a file never changes once uploaded: cache it for a year. */
export async function serveMedia(keyParam: string, env: any) {
  const key = keyParam ?? '';
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(key)) return new Response('Not found', { status: 404 });
  const m = mediaStore(env); const o = m && (await m.get(key));
  if (!o) return new Response('Not found', { status: 404 });
  const type = TYPES[extOf(key)] ?? 'application/octet-stream'; // never trust the stored type
  const h = new Headers({ 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
  if (type === 'application/zip') h.set('Content-Disposition', `attachment; filename="${key.slice(9)}"`);
  return new Response(o.body as BodyInit, { headers: h });
}
