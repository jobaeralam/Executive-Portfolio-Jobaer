import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { schemas } from './schema.ts';

const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
for (const key of Object.keys(schemas)) {
  test(`seed.${key} matches its schema`, () => {
    const r = schemas[key].safeParse(seed[key]);
    assert.ok(r.success, r.success ? '' : JSON.stringify(r.error.issues.slice(0, 3)));
  });
}
