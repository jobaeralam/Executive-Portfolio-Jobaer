import type { APIRoute } from 'astro';
import { siteEnv } from '../../../../lib/env';
import { getStore } from '../../../../lib/admin/store';
import { json } from '../../../../lib/admin/http';
import { contentKeys } from '../../../../content/schema';

export const prerender = false;
export const GET: APIRoute = async () => {
  const store = await getStore(siteEnv());
  if (!store) return json(503, { ok: false, error: 'no_database' });
  const rows = new Map((await store.rows()).map((r) => [r.key, r]));
  return json(200, {
    ok: true,
    items: contentKeys.map((key) => {
      const r = rows.get(key);
      return { key, stored: !!r?.data, hasDraft: !!r?.draft, publishedAt: r?.publishedAt ?? null, updatedAt: r?.updatedAt ?? null };
    }),
  });
};
