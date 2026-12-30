import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl, sanitizeHtml, cleanBySchema } from './sanitize.ts';
import { signSession, verifySession } from './auth.ts';

test('safeUrl blocks script-capable schemes', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl(' JaVaScRiPt:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,x'), '');
  assert.equal(safeUrl('//evil.com'), '');
  assert.equal(safeUrl('https://a.com/x'), 'https://a.com/x');
  assert.equal(safeUrl('/resume'), '/resume');
  assert.equal(safeUrl('#contact'), '#contact');
  assert.equal(safeUrl('mailto:a@b.com'), 'mailto:a@b.com');
});

test('sanitizeHtml keeps simple formatting and escapes the rest', () => {
  assert.equal(sanitizeHtml('<strong>hi</strong> <em>x</em>'), '<strong>hi</strong> <em>x</em>');
  const out = sanitizeHtml('<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)" onclick="x">l</a>');
  assert.ok(!/<script|<img|onerror=\S*>|javascript:/i.test(out.replace(/&lt;[^]*?&gt;/g, '')), out);
  assert.ok(!out.includes('<script') && !out.includes('<img'));
  assert.match(sanitizeHtml('<a href="https://a.com">ok</a>'), /<a href="https:\/\/a\.com"/);
});

test('cleanBySchema sanitizes html fields and urls only', () => {
  const schema = { type: 'object', properties: { body: { type: 'string', ui: 'html' }, link: { type: 'string', ui: 'url' }, plain: { type: 'string' } } };
  const out: any = cleanBySchema({ body: '<script>x</script><b>b</b>', link: 'javascript:1', plain: '<b>keep</b>' }, schema);
  assert.ok(!out.body.includes('<script'));
  assert.equal(out.link, '');
  assert.equal(out.plain, '<b>keep</b>');
});

test('session tokens: valid, tampered, expired, wrong secret', async () => {
  const t = await signSession('secret-one-0123456789', 'octo');
  assert.equal(await verifySession('secret-one-0123456789', t), 'octo');
  assert.equal(await verifySession('secret-two-0123456789', t), null);
  assert.equal(await verifySession('secret-one-0123456789', t.slice(0, -2) + 'xx'), null);
  assert.equal(await verifySession('secret-one-0123456789', await signSession('secret-one-0123456789', 'octo', -10)), null);
  assert.equal(await verifySession(undefined, t), null);
  assert.equal(await verifySession('secret-one-0123456789', undefined), null);
});
