import seed from '../content/seed.json';
import { schemas, contentKeys, type ContentKey, type SiteContent } from '../content/schema';

/* Content source:
   - production: Neon Postgres (`content` table, published JSON per key)
   - local dev / before the database is set up: src/content/seed.json
   Any key missing from the database falls back to the seed, so the site never breaks. */

export type Env = { DATABASE_URL?: string };

async function fromDatabase(url: string): Promise<Partial<Record<ContentKey, unknown>>> {
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  const rows = (await sql`select key, data from content where data is not null`) as { key: string; data: unknown }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.data]));
}

export async function loadContent(env: Env = {}): Promise<SiteContent> {
  let stored: Partial<Record<ContentKey, unknown>> = {};
  if (env.DATABASE_URL) {
    try { stored = await fromDatabase(env.DATABASE_URL); }
    catch (err) { console.error('content: database unavailable, using seed', err); }
  }
  const out: Record<string, unknown> = {};
  for (const key of contentKeys) {
    const candidate = stored[key] ?? (seed as Record<string, unknown>)[key];
    const parsed = schemas[key].safeParse(candidate);
    if (parsed.success) out[key] = parsed.data;
    else {
      console.error(`content: "${key}" failed validation, using seed`, parsed.error.issues[0]);
      out[key] = schemas[key].parse((seed as Record<string, unknown>)[key]);
    }
  }
  return out as SiteContent;
}
