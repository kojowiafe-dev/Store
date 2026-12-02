import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createErrorThrottle,
  describeServerError,
  errorKey,
  formatErrorAlertLines,
} from '../src/lib/error-alerts.ts';

const context = { routePath: '/listings/[slug]', routeType: 'render' };

test('describeServerError strips the query string and keeps the digest', () => {
  const err = Object.assign(new Error('boom'), { digest: 'abc123' });
  const info = describeServerError(
    err,
    { path: '/seller/reset-password?token=secret', method: 'GET' },
    context
  );
  assert.strictEqual(info.path, '/seller/reset-password');
  assert.strictEqual(info.message, 'boom');
  assert.strictEqual(info.digest, 'abc123');
});

test('describeServerError handles non-Error throws', () => {
  const info = describeServerError('plain string', { path: '/', method: 'GET' }, context);
  assert.strictEqual(info.message, 'plain string');
  assert.strictEqual(info.digest, undefined);
});

test('throttle alerts once per error per window, then again after it', () => {
  const shouldAlert = createErrorThrottle(1000);
  assert.strictEqual(shouldAlert('a', 0), true);
  assert.strictEqual(shouldAlert('a', 500), false);
  assert.strictEqual(shouldAlert('b', 500), true); // a different error is not throttled
  assert.strictEqual(shouldAlert('a', 1000), true);
});

test('same message on different routes counts as different errors', () => {
  const base = describeServerError(new Error('boom'), { path: '/', method: 'GET' }, context);
  const other = { ...base, routePath: '/stores' };
  assert.notStrictEqual(errorKey(base), errorKey(other));
});

test('alert text never includes the query string', () => {
  const info = describeServerError(
    new Error('boom'),
    { path: '/seller/reset-password?token=secret', method: 'GET' },
    context
  );
  const text = formatErrorAlertLines(info, 'bc8678f').join('\n');
  assert.ok(!text.includes('secret'));
  assert.ok(text.includes('Version: bc8678f'));
});
