import type { APIRoute } from 'astro';
import { siteEnv } from '../../../lib/env';
import { json } from '../../../lib/admin/http';
import { mediaStore, MAX_BYTES, TYPES, extOf } from '../../../lib/admin/media';

export const prerender = false;
const store = () => mediaStore(siteEnv());

export const GET: APIRoute = async () => {
  const m = store(); if (!m) return json(503, { ok: false, error: 'no_storage' });
  return json(200, { ok: true, items: (await m.list()).map((i) => ({ ...i, url: '/media/' + i.key })) });
};

/** multipart/form-data with a single "file" field. */
export const POST: APIRoute = async ({ request }) => {
  const m = store(); if (!m) return json(503, { ok: false, error: 'no_storage' });
  let form: FormData; try { form = await request.formData(); } catch { return json(400, { ok: false, error: 'bad_form' }); }
  const f = form.get('file');
  if (!(f instanceof File)) return json(400, { ok: false, error: 'no_file' });
  const type = TYPES[extOf(f.name)];
  if (!type) return json(415, { ok: false, error: 'type_not_allowed', allowed: Object.keys(TYPES) });
  if (f.size > MAX_BYTES) return json(413, { ok: false, error: 'too_large', maxMB: MAX_BYTES / 1048576 });
  const key = await m.put(f.name, await f.arrayBuffer(), type);
  return json(200, { ok: true, key, url: '/media/' + key });
};

export const DELETE: APIRoute = async ({ url }) => {
  const m = store(); if (!m) return json(503, { ok: false, error: 'no_storage' });
  const key = url.searchParams.get('key') ?? '';
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(key)) return json(400, { ok: false, error: 'bad_key' });
  await m.remove(key); return json(200, { ok: true });
};
