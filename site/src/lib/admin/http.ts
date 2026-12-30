import { z } from 'zod';
import { schemas, type ContentKey } from '../../content/schema';
import { cleanBySchema } from './sanitize';

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const isKey = (k: unknown): k is ContentKey => typeof k === 'string' && k in schemas;
export const jsonSchemaOf = (key: ContentKey) => z.toJSONSchema(schemas[key]) as any;

/** Cleans (sanitizes rich text / URLs) then validates against the schema. */
export function validateContent(key: ContentKey, input: unknown) {
  const cleaned = cleanBySchema(input, jsonSchemaOf(key));
  return schemas[key].safeParse(cleaned);
}
