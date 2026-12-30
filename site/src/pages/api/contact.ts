import type { APIRoute } from 'astro';
// @ts-ignore plain JS module
import * as lib from '../../lib/contact/lib.js';
import { siteEnv } from '../../lib/env';

export const prerender = false;
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request, locals }) => {
  let body: any;
  try { body = await request.json(); } catch { return json(400, { ok: false, error: 'invalid_json' }); }

  // Honeypot: real visitors never fill this hidden field. Pretend success so bots move on.
  if (body?.website) return json(200, { ok: true });

  const v = lib.validate(body);
  if (!v.ok) return json(400, { ok: false, error: v.error });

  const ip = (request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  const now = Date.now();
  if (lib.throttled('ip:' + ip, now) || lib.throttled('em:' + v.data.email.toLowerCase(), now)) return json(429, { ok: false, error: 'too_many_requests' });

  const env = siteEnv();
  const cfg = lib.getConfig(env);
  if (!cfg.apiKey) { console.error('RESEND_API_KEY is not set'); return json(503, { ok: false, error: 'not_configured' }); }

  // 1) Deliver the inquiry to the site owner. If this fails the visitor must be told.
  const note = await lib.sendViaResend(cfg.apiKey, lib.notificationEmail(v.data, cfg), fetch);
  if (!note.ok) { console.error('Notification email failed', note.status, note.detail); return json(502, { ok: false, error: 'send_failed' }); }

  // 2) Keep a copy in the dashboard inbox (best effort), and send the automatic thank-you.
  const cf = (locals as any).cfContext;
  const save = saveMessage(env.DATABASE_URL, v.data).catch((e) => console.error('message not saved', String(e)));
  cf?.waitUntil ? cf.waitUntil(save) : void save;

  let replied = true;
  try {
    const auto = await lib.sendViaResend(cfg.apiKey, lib.autoReplyEmail(v.data, cfg), fetch);
    if (!auto.ok) { replied = false; console.warn('Auto-reply failed', auto.status, auto.detail); }
  } catch (e) { replied = false; console.warn('Auto-reply error', String(e)); }

  return json(200, { ok: true, autoReply: replied });
};

async function saveMessage(url: string | undefined, d: { name: string; email: string; org: string; type: string; message: string }) {
  if (!url) return;
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  await sql`insert into messages (name, email, organization, inquiry_type, message) values (${d.name}, ${d.email}, ${d.org}, ${d.type}, ${d.message})`;
}
