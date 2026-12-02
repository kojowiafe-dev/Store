import test from 'node:test';
import assert from 'node:assert/strict';
import {
  consumeMemoryRateLimit,
  getClientIpFromHeaders,
  rateLimitKey,
} from '../src/lib/rate-limit.ts';

test('consumeMemoryRateLimit allows up to the limit then blocks until the window resets', () => {
  const store = new Map();
  const rule = { limit: 3, windowSeconds: 60 };
  const t0 = 1_000_000;

  assert.ok(consumeMemoryRateLimit('k', rule, t0, store));
  assert.ok(consumeMemoryRateLimit('k', rule, t0 + 1, store));
  assert.ok(consumeMemoryRateLimit('k', rule, t0 + 2, store));
  assert.ok(!consumeMemoryRateLimit('k', rule, t0 + 3, store));
  assert.ok(
    consumeMemoryRateLimit('other', rule, t0 + 3, store),
    'keys are independent'
  );
  assert.ok(
    consumeMemoryRateLimit('k', rule, t0 + 60_000, store),
    'new window resets'
  );
});

test('rateLimitKey hashes identifiers and normalises case', () => {
  const a = rateLimitKey('login', 'Student@st.ug.edu.gh ');
  const b = rateLimitKey('login', 'student@st.ug.edu.gh');
  assert.strictEqual(a, b);
  assert.ok(a.startsWith('login:'));
  assert.ok(!a.includes('student'), 'raw identifier must not be stored');
});

test('getClientIpFromHeaders prefers the first x-forwarded-for hop', () => {
  const h = (values: Record<string, string>) => ({
    get: (n: string) => values[n] ?? null,
  });
  assert.strictEqual(
    getClientIpFromHeaders(h({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' })),
    '1.2.3.4'
  );
  assert.strictEqual(
    getClientIpFromHeaders(h({ 'x-real-ip': '5.6.7.8' })),
    '5.6.7.8'
  );
  assert.strictEqual(getClientIpFromHeaders(h({})), 'unknown');
});
