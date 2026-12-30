'use strict';

/* Contact form helpers: validation, escaping, email templates, Resend client.
   Kept free of Azure dependencies so it can be unit-tested with plain Node. */

var LIMITS = { name: 100, email: 254, org: 150, type: 120, message: 5000 };
var EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function clean(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}
function oneLine(v, max) { return clean(v, max).replace(/[\r\n\t]+/g, ' '); }
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* Returns { ok:true, data } or { ok:false, error } */
function validate(body) {
  body = body || {};
  var data = {
    name: oneLine(body.name, LIMITS.name),
    email: oneLine(body.email, LIMITS.email),
    org: oneLine(body.organization, LIMITS.org),
    type: oneLine(body.inquiry_type, LIMITS.type) || 'Portfolio Inquiry',
    message: clean(body.message, LIMITS.message)
  };
  if (!data.name || !data.email || !data.message) return { ok: false, error: 'missing_fields' };
  if (!EMAIL_RE.test(data.email)) return { ok: false, error: 'invalid_email' };
  if (data.message.length < 5) return { ok: false, error: 'message_too_short' };
  // The name is echoed back in the auto-reply, so refuse link-like text there.
  if (/https?:|www\.|@/i.test(data.name)) return { ok: false, error: 'invalid_name' };
  return { ok: true, data: data };
}

function notificationEmail(d, cfg) {
  var subject = '[' + d.type + '] Inquiry from ' + d.name + (d.org ? ' (' + d.org + ')' : '');
  var text = 'Name: ' + d.name + '\nEmail: ' + d.email + '\nOrganization: ' + (d.org || 'N/A') + '\nInquiry type: ' + d.type + '\n\nMessage:\n' + d.message + '\n';
  var html = '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#0F172A">'
    + '<p><b>Name:</b> ' + esc(d.name) + '<br><b>Email:</b> ' + esc(d.email) + '<br><b>Organization:</b> ' + esc(d.org || 'N/A')
    + '<br><b>Inquiry type:</b> ' + esc(d.type) + '</p><p style="white-space:pre-wrap">' + esc(d.message) + '</p></div>';
  return { from: cfg.notifyFrom, to: [cfg.to], reply_to: d.email, subject: subject, text: text, html: html };
}

function autoReplyEmail(d, cfg) {
  var first = d.name.split(/\s+/)[0];
  var subject = 'Thank you for contacting S M Jobaer Alam';
  var text = 'Hello ' + first + ',\n\n'
    + 'Thank you for your message about "' + d.type + '". I have received it and will review it and reply to you personally as soon as I can.\n\n'
    + 'If you would like to add anything, just reply to this email.\n\n'
    + 'Best regards,\nS M Jobaer Alam\nMicrosoft 365, Azure & Security Engineer\nhttps://www.jobaeralam.com\nhttps://www.linkedin.com/in/smjobaeralam\n\n'
    + '--\nThis is an automatic confirmation. Your details are used only to respond to your enquiry.\n';
  var html = '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:15px;line-height:1.55;color:#0F172A;max-width:560px">'
    + '<div style="background:#0284C7;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0;font-weight:700;font-size:16px">S M Jobaer Alam</div>'
    + '<div style="border:1px solid #E2E8F0;border-top:0;padding:18px;border-radius:0 0 10px 10px">'
    + '<p>Hello ' + esc(first) + ',</p>'
    + '<p>Thank you for your message about <b>' + esc(d.type) + '</b>. I have received it and will review it and reply to you personally as soon as I can.</p>'
    + '<p>If you would like to add anything, just reply to this email.</p>'
    + '<p style="margin-bottom:4px">Best regards,<br><b>S M Jobaer Alam</b><br>Microsoft 365, Azure &amp; Security Engineer</p>'
    + '<p style="margin-top:4px"><a href="https://www.jobaeralam.com" style="color:#0369A1">www.jobaeralam.com</a> &nbsp;|&nbsp; <a href="https://www.linkedin.com/in/smjobaeralam" style="color:#0369A1">LinkedIn</a></p>'
    + '<p style="font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;padding-top:10px">This is an automatic confirmation. Your details are used only to respond to your enquiry.</p>'
    + '</div></div>';
  return { from: cfg.replyFrom, to: [d.email], reply_to: cfg.to, subject: subject, text: text, html: html };
}

function getConfig(env) {
  return {
    apiKey: env.RESEND_API_KEY || '',
    to: env.CONTACT_TO || 'hello@jobaeralam.com',
    replyFrom: env.CONTACT_FROM || 'S M Jobaer Alam <hello@jobaeralam.com>',
    notifyFrom: env.CONTACT_NOTIFY_FROM || 'Portfolio Contact <contact@jobaeralam.com>'
  };
}

function sendViaResend(apiKey, payload, fetchImpl) {
  return fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).then(function (res) {
    if (res.ok) return { ok: true };
    return res.text().then(function (t) { return { ok: false, status: res.status, detail: t.slice(0, 300) }; });
  });
}

/* Best-effort in-memory throttle (per function instance): 5 requests / 10 min per key. */
var hits = new Map();
function throttled(key, now) {
  var win = 10 * 60 * 1000, list = (hits.get(key) || []).filter(function (t) { return now - t < win; });
  if (list.length >= 5) { hits.set(key, list); return true; }
  list.push(now); hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

module.exports = { validate: validate, notificationEmail: notificationEmail, autoReplyEmail: autoReplyEmail, getConfig: getConfig, sendViaResend: sendViaResend, throttled: throttled, esc: esc };
