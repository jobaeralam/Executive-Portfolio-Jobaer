import seed from '../content/seed.json';
import { schemas, contentKeys, type ContentKey, type SiteContent } from '../content/schema';
import { getStore } from './admin/store';

/* Content source, in order: the draft (preview only) or published row from the database (Neon in
   production, a local JSON file in `astro dev`), then src/content/seed.json. Anything missing or
   invalid falls back to the seed, so a bad edit can never take the public site down. */
export type Env = { DATABASE_URL?: string };

export async function loadContent(env: Env = {}, opts: { preview?: boolean } = {}): Promise<SiteContent> {
  const stored: Record<string, unknown> = {};
  try {
    const store = await getStore(env);
    for (const r of (await store?.rows()) ?? []) {
      const v = opts.preview ? r.draft ?? r.data : r.data;
      if (v != null) stored[r.key] = v;
    }
  } catch (err) { console.error('content: store unavailable, using seed', err); }

  const out: Record<string, unknown> = {};
  for (const key of contentKeys as ContentKey[]) {
    const parsed = schemas[key].safeParse(stored[key] ?? (seed as Record<string, unknown>)[key]);
    if (parsed.success) out[key] = parsed.data;
    else {
      console.error(`content: "${key}" failed validation, using seed`, parsed.error.issues[0]);
      out[key] = schemas[key].parse((seed as Record<string, unknown>)[key]);
    }
  }
  return out as SiteContent;
}
