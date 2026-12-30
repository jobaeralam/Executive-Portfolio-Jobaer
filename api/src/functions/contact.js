'use strict';
const { app } = require('@azure/functions');
const lib = require('../lib');

app.http('contact', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'contact',
  handler: async (request, context) => {
    const json = (status, body) => ({ status, jsonBody: body, headers: { 'Cache-Control': 'no-store' } });

    let body;
    try { body = await request.json(); } catch (e) { return json(400, { ok: false, error: 'invalid_json' }); }

    // Honeypot: real visitors never fill this hidden field. Pretend success so bots move on.
    if (body && body.website) return json(200, { ok: true });

    const v = lib.validate(body);
    if (!v.ok) return json(400, { ok: false, error: v.error });

    const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    const now = Date.now();
    if (lib.throttled('ip:' + ip, now) || lib.throttled('em:' + v.data.email.toLowerCase(), now)) {
      return json(429, { ok: false, error: 'too_many_requests' });
    }

    const cfg = lib.getConfig(process.env);
    if (!cfg.apiKey) {
      context.error('RESEND_API_KEY is not set');
      return json(503, { ok: false, error: 'not_configured' });
    }

    // 1) Deliver the inquiry to the site owner. If this fails, the visitor must be told.
    const note = await lib.sendViaResend(cfg.apiKey, lib.notificationEmail(v.data, cfg), fetch);
    if (!note.ok) {
      context.error('Notification email failed', note.status, note.detail);
      return json(502, { ok: false, error: 'send_failed' });
    }

    // 2) Automatic thank-you to the visitor. A failure here must not hide that the inquiry was delivered.
    let replied = true;
    try {
      const auto = await lib.sendViaResend(cfg.apiKey, lib.autoReplyEmail(v.data, cfg), fetch);
      if (!auto.ok) { replied = false; context.warn('Auto-reply failed', auto.status, auto.detail); }
    } catch (e) { replied = false; context.warn('Auto-reply error', String(e)); }

    return json(200, { ok: true, autoReply: replied });
  }
});
