import { getStore } from '../lib/admin/store';
import { json } from '../lib/admin/http';

export async function listMessages(env: any) {
  const store = await getStore(env);
  if (!store) return json(503, { ok: false, error: 'no_database' });
  return json(200, { ok: true, items: await store.messages(200) });
}
/** {id, read} marks read/unread; {id, delete:true} removes. */
export async function updateMessage(req: Request, env: any) {
  const store = await getStore(env);
  if (!store) return json(503, { ok: false, error: 'no_database' });
  let b: any; try { b = await req.json(); } catch { return json(400, { ok: false }); }
  const id = Number(b?.id); if (!Number.isInteger(id)) return json(400, { ok: false, error: 'bad_id' });
  if (b.delete === true) await store.deleteMessage(id); else await store.markRead(id, b.read !== false);
  return json(200, { ok: true });
}
