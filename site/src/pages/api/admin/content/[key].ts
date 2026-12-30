import type { APIRoute } from 'astro';
import { siteEnv } from '../../../../lib/env';
import { getStore } from '../../../../lib/admin/store';
import { isKey, json, jsonSchemaOf, validateContent } from '../../../../lib/admin/http';
import { loadContent } from '../../../../lib/content';

export const prerender = false;

const setup = async (key: string | undefined) => {
  if (!isKey(key)) return { err: json(404, { ok: false, error: 'unknown_key' }), key: undefined, store: undefined } as const;
  const store = await getStore(siteEnv());
  if (!store) return { err: json(503, { ok: false, error: 'no_database' }), key: undefined, store: undefined } as const;
  return { err: undefined, key, store } as const;
};

/** Everything the editor needs: the form schema, the live value, the draft (if any) and the history. */
export const GET: APIRoute = async ({ params }) => {
  const s = await setup(params.key); if (s.err) return s.err; const k = s.key!, st = s.store!;
  const row = (await st.rows()).find((r) => r.key === k);
  const published = (await loadContent(siteEnv()))[k];
  const working = row?.draft ?? published;
  return json(200, { ok: true, key: k, schema: jsonSchemaOf(k), published, working, hasDraft: !!row?.draft, versions: await st.versions(k) });
};

/** Save a draft (not visible to visitors until published). */
export const PUT: APIRoute = async ({ params, request, locals }) => {
  const s = await setup(params.key); if (s.err) return s.err; const k = s.key!, st = s.store!;
  let body: any; try { body = await request.json(); } catch { return json(400, { ok: false, error: 'invalid_json' }); }
  const parsed = validateContent(k, body?.value);
  if (!parsed.success) return json(422, { ok: false, error: 'invalid', issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  await st.saveDraft(k, parsed.data, (locals as any).admin);
  return json(200, { ok: true, value: parsed.data });
};

/** ?action=publish | discard | rollback (rollback needs {version}). */
export const POST: APIRoute = async ({ params, request, url, locals }) => {
  const s = await setup(params.key); if (s.err) return s.err; const k = s.key!, st = s.store!;
  const by = (locals as any).admin as string;
  const action = url.searchParams.get('action');
  if (action === 'publish') {
    const row = (await st.rows()).find((r) => r.key === k);
    if (row?.draft) {
      const v = validateContent(k, row.draft);
      if (!v.success) return json(422, { ok: false, error: 'invalid_draft' });
    }
    const ok = await st.publish(k, by);
    return json(ok ? 200 : 409, { ok, error: ok ? undefined : 'nothing_to_publish' });
  }
  if (action === 'discard') { await st.discardDraft(k); return json(200, { ok: true }); }
  if (action === 'rollback') {
    let body: any = {}; try { body = await request.json(); } catch {}
    const id = Number(body?.version);
    if (!Number.isInteger(id)) return json(400, { ok: false, error: 'bad_version' });
    const ok = await st.rollback(k, id, by);
    return json(ok ? 200 : 404, { ok });
  }
  return json(400, { ok: false, error: 'unknown_action' });
};
