import { getStore } from '../lib/admin/store';
import { isKey, json, jsonSchemaOf, validateContent } from '../lib/admin/http';
import { loadContent } from '../lib/content';
import { triggerRebuild } from './rebuild';

async function setup(key: string | undefined, env: any) {
  if (!isKey(key)) return { err: json(404, { ok: false, error: 'unknown_key' }), key: undefined, store: undefined } as const;
  const store = await getStore(env);
  if (!store) return { err: json(503, { ok: false, error: 'no_database' }), key: undefined, store: undefined } as const;
  return { err: undefined, key, store } as const;
}

/** Everything the editor needs: the form schema, the live value, the draft (if any) and the history. */
export async function getItem(keyParam: string, env: any) {
  const s = await setup(keyParam, env); if (s.err) return s.err; const k = s.key!, st = s.store!;
  const row = (await st.rows()).find((r) => r.key === k);
  const published = (await loadContent(env))[k];
  return json(200, { ok: true, key: k, schema: jsonSchemaOf(k), published, working: row?.draft ?? published, hasDraft: !!row?.draft, versions: await st.versions(k) });
}

/** Save a draft (not visible to visitors until published). */
export async function putDraft(keyParam: string, req: Request, env: any, admin: string) {
  const s = await setup(keyParam, env); if (s.err) return s.err; const k = s.key!, st = s.store!;
  let body: any; try { body = await req.json(); } catch { return json(400, { ok: false, error: 'invalid_json' }); }
  const parsed = validateContent(k, body?.value);
  if (!parsed.success) return json(422, { ok: false, error: 'invalid', issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  await st.saveDraft(k, parsed.data, admin);
  return json(200, { ok: true, value: parsed.data });
}

/** action = publish | discard | rollback (rollback needs {version}). */
export async function postAction(keyParam: string, action: string | null, req: Request, env: any, admin: string) {
  const s = await setup(keyParam, env); if (s.err) return s.err; const k = s.key!, st = s.store!;
  if (action === 'publish') {
    const row = (await st.rows()).find((r) => r.key === k);
    if (row?.draft && !validateContent(k, row.draft).success) return json(422, { ok: false, error: 'invalid_draft' });
    const ok = await st.publish(k, admin);
    if (!ok) return json(409, { ok: false, error: 'nothing_to_publish' });
    return json(200, { ok: true, rebuild: await triggerRebuild(env) });
  }
  if (action === 'discard') { await st.discardDraft(k); return json(200, { ok: true }); }
  if (action === 'rollback') {
    let body: any = {}; try { body = await req.json(); } catch {}
    const id = Number(body?.version);
    if (!Number.isInteger(id)) return json(400, { ok: false, error: 'bad_version' });
    const ok = await st.rollback(k, id, admin);
    return ok ? json(200, { ok: true, rebuild: await triggerRebuild(env) }) : json(404, { ok: false });
  }
  return json(400, { ok: false, error: 'unknown_action' });
}
