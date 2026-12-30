import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as lib from './lib.js';

const cfg = lib.getConfig({ RESEND_API_KEY: 'k' });
test('validation rejects bad input', () => {
  assert.equal(lib.validate({}).error, 'missing_fields');
  assert.equal(lib.validate({ name: 'A', email: 'bad', message: 'hello world' }).error, 'invalid_email');
  assert.equal(lib.validate({ name: 'see http://x.co', email: 'a@b.co', message: 'hello world' }).error, 'invalid_name');
  assert.equal(lib.validate({ name: 'A', email: 'a@b.co\r\nBcc:x@y.z', message: 'hello world' }).error, 'invalid_email');
});
test('emails escape HTML and use hello@ as sender', () => {
  const v = lib.validate({ name: '<b>Bob</b>', email: 'bob@x.com', organization: 'A<script>', inquiry_type: 'T', message: '<img src=x onerror=1>' }).data;
  const n = lib.notificationEmail(v, cfg), a = lib.autoReplyEmail(v, cfg);
  assert.ok(!/<script|<img src=x|<b>Bob/.test(n.html + a.html));
  assert.match(a.from, /hello@jobaeralam\.com/); assert.match(n.from, /hello@jobaeralam\.com/);
  assert.deepEqual(a.to, ['bob@x.com']); assert.equal(n.reply_to, 'bob@x.com');
  assert.ok(!a.text.includes('<img'));
});
test('throttle allows 5 per window', () => {
  let blocked = 0; for (let i = 0; i < 7; i++) if (lib.throttled('t:1', 5000 + i)) blocked++;
  assert.equal(blocked, 2);
});
