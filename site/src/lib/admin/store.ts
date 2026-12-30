import { contentKeys, type ContentKey } from '../../content/schema';

export type Row = { key: string; data: unknown | null; draft: unknown | null; publishedAt: string | null; updatedAt: string | null; updatedBy: string | null };
export type Version = { id: number; createdAt: string; createdBy: string | null };
export type Message = { id: number; name: string; email: string; organization: string; inquiryType: string; message: string; read: boolean; createdAt: string };

export interface Store {
  rows(): Promise<Row[]>;
  saveDraft(key: ContentKey, draft: unknown, by: string): Promise<void>;
  discardDraft(key: ContentKey): Promise<void>;
  publish(key: ContentKey, by: string): Promise<boolean>;
  versions(key: ContentKey): Promise<Version[]>;
  rollback(key: ContentKey, versionId: number, by: string): Promise<boolean>;
  messages(limit?: number): Promise<Message[]>;
  addMessage(m: Omit<Message, 'id' | 'read' | 'createdAt'>): Promise<void>;
  markRead(id: number, read: boolean): Promise<void>;
  deleteMessage(id: number): Promise<void>;
}

const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);

/* ---------------- Neon Postgres ---------------- */
export async function neonStore(url: string): Promise<Store> {
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  return {
    async rows() {
      const r = (await sql`select key, data, draft, published_at, updated_at, updated_by from content`) as any[];
      return r.map((x) => ({ key: x.key, data: x.data, draft: x.draft, publishedAt: iso(x.published_at), updatedAt: iso(x.updated_at), updatedBy: x.updated_by }));
    },
    async saveDraft(key, draft, by) {
      await sql`insert into content (key, draft, updated_at, updated_by) values (${key}, ${JSON.stringify(draft)}::jsonb, now(), ${by})
                on conflict (key) do update set draft = excluded.draft, updated_at = now(), updated_by = ${by}`;
    },
    async discardDraft(key) { await sql`update content set draft = null, updated_at = now() where key = ${key}`; },
    async publish(key, by) {
      const r = (await sql`select data, draft from content where key = ${key}`) as any[];
      if (!r[0]?.draft) return false;
      await sql.transaction([
        sql`insert into content_versions (key, data, created_by) select key, data, ${by} from content where key = ${key} and data is not null`,
        sql`update content set data = draft, draft = null, published_at = now(), updated_at = now(), updated_by = ${by} where key = ${key}`,
      ]);
      return true;
    },
    async versions(key) {
      const r = (await sql`select id, created_at, created_by from content_versions where key = ${key} order by id desc limit 20`) as any[];
      return r.map((x) => ({ id: x.id, createdAt: iso(x.created_at)!, createdBy: x.created_by }));
    },
    async rollback(key, id, by) {
      const r = (await sql`select data from content_versions where id = ${id} and key = ${key}`) as any[];
      if (!r[0]) return false;
      await sql.transaction([
        sql`insert into content_versions (key, data, created_by) select key, data, ${by} from content where key = ${key} and data is not null`,
        sql`update content set data = ${JSON.stringify(r[0].data)}::jsonb, draft = null, published_at = now(), updated_at = now(), updated_by = ${by} where key = ${key}`,
      ]);
      return true;
    },
    async messages(limit = 100) {
      const r = (await sql`select id, name, email, organization, inquiry_type, message, read, created_at from messages order by id desc limit ${limit}`) as any[];
      return r.map((x) => ({ id: x.id, name: x.name, email: x.email, organization: x.organization, inquiryType: x.inquiry_type, message: x.message, read: x.read, createdAt: iso(x.created_at)! }));
    },
    async addMessage(m) { await sql`insert into messages (name, email, organization, inquiry_type, message) values (${m.name}, ${m.email}, ${m.organization}, ${m.inquiryType}, ${m.message})`; },
    async markRead(id, read) { await sql`update messages set read = ${read} where id = ${id}`; },
    async deleteMessage(id) { await sql`delete from messages where id = ${id}`; },
  };
}

/* ---------------- Local development: a JSON file, so the dashboard works before Neon exists ---------------- */
export async function fileStore(): Promise<Store> {
  // Local development only: the dev runtime is sandboxed (no disk access), so the sample database lives in memory
  // and resets when the dev server restarts. Production uses Neon.
  type DB = { rows: Record<string, Row>; versions: (Version & { key: string; data: unknown })[]; messages: Message[]; seq: number };
  const g = globalThis as any;
  const load = async (): Promise<DB> => (g.__devdb ??= { rows: {}, versions: [], messages: [], seq: 1 });
  const save = async (_db: DB) => {};
  const now = () => new Date().toISOString();
  return {
    async rows() { return Object.values((await load()).rows); },
    async saveDraft(key, draft, by) { const db = await load(); const r = db.rows[key] ?? { key, data: null, draft: null, publishedAt: null, updatedAt: null, updatedBy: null }; db.rows[key] = { ...r, draft, updatedAt: now(), updatedBy: by }; await save(db); },
    async discardDraft(key) { const db = await load(); if (db.rows[key]) db.rows[key].draft = null; await save(db); },
    async publish(key, by) {
      const db = await load(); const r = db.rows[key]; if (!r?.draft) return false;
      if (r.data) db.versions.push({ id: db.seq++, key, data: r.data, createdAt: now(), createdBy: by });
      db.rows[key] = { ...r, data: r.draft, draft: null, publishedAt: now(), updatedAt: now(), updatedBy: by }; await save(db); return true;
    },
    async versions(key) { return (await load()).versions.filter((v) => v.key === key).reverse().slice(0, 20).map(({ id, createdAt, createdBy }) => ({ id, createdAt, createdBy })); },
    async rollback(key, id, by) {
      const db = await load(); const v = db.versions.find((x) => x.id === id && x.key === key); if (!v) return false;
      const r = db.rows[key]; if (r?.data) db.versions.push({ id: db.seq++, key, data: r.data, createdAt: now(), createdBy: by });
      db.rows[key] = { key, data: v.data, draft: null, publishedAt: now(), updatedAt: now(), updatedBy: by }; await save(db); return true;
    },
    async messages() { return (await load()).messages.slice().reverse(); },
    async addMessage(m) { const db = await load(); db.messages.push({ ...m, id: db.seq++, read: false, createdAt: now() }); await save(db); },
    async markRead(id, read) { const db = await load(); const m = db.messages.find((x) => x.id === id); if (m) m.read = read; await save(db); },
    async deleteMessage(id) { const db = await load(); db.messages = db.messages.filter((x) => x.id !== id); await save(db); },
  };
}

export async function getStore(env: { DATABASE_URL?: string }): Promise<Store | null> {
  if (env.DATABASE_URL) return neonStore(env.DATABASE_URL);
  if (process.env.PORTAL_DEV === '1') return fileStore();
  return null;
}
export const allKeys = contentKeys as string[];
