import type { APIRoute } from 'astro';
import { siteEnv } from '../../../lib/env';
import { getStore } from '../../../lib/admin/store';
import { json } from '../../../lib/admin/http';

export const prerender = false;
export const GET: APIRoute = async () => {
  const store = await getStore(siteEnv());
  if (!store) return json(503, { ok: false, error: 'no_database' });
  return json(200, { ok: true, items: await store.messages(200) });
};
/** {id, read} marks read/unread; {id, delete:true} removes. */
export const POST: APIRoute = async ({ request }) => {
  const store = await getStore(siteEnv());
  if (!store) return json(503, { ok: false, error: 'no_database' });
  let b: any; try { b = await request.json(); } catch { return json(400, { ok: false }); }
  const id = Number(b?.id); if (!Number.isInteger(id)) return json(400, { ok: false, error: 'bad_id' });
  if (b.delete === true) await store.deleteMessage(id); else await store.markRead(id, b.read !== false);
  return json(200, { ok: true });
};
