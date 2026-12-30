// Loads src/content/seed.json into Neon (published content). Safe to re-run: existing rows are only
// overwritten with --force, so dashboard edits are never lost by accident.
//   DATABASE_URL=postgres://... node scripts/seed-db.mjs [--force]
import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'node:fs';

const url = process.env.DATABASE_URL;
if (!url) { console.error('Set DATABASE_URL first (Neon connection string).'); process.exit(1); }
const force = process.argv.includes('--force');
const sql = neon(url);
const seed = JSON.parse(readFileSync(new URL('../src/content/seed.json', import.meta.url), 'utf8'));

let inserted = 0, skipped = 0;
for (const [key, data] of Object.entries(seed)) {
  const json = JSON.stringify(data);
  const rows = force
    ? await sql`insert into content (key, data, published_at, updated_by) values (${key}, ${json}::jsonb, now(), 'seed')
                on conflict (key) do update set data = excluded.data, published_at = now(), updated_at = now(), updated_by = 'seed' returning key`
    : await sql`insert into content (key, data, published_at, updated_by) values (${key}, ${json}::jsonb, now(), 'seed')
                on conflict (key) do nothing returning key`;
  rows.length ? inserted++ : skipped++;
}
console.log(`content: ${inserted} written, ${skipped} left unchanged${force ? ' (forced)' : ''}`);
