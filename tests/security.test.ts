import test from 'node:test';
import assert from 'node:assert/strict';
import { getSafeRedirectPath, sanitizeSearchTerm } from '../src/lib/utils.ts';
import { toCsvString } from '../src/lib/csv-export.ts';
import {
  createAdminSessionToken,
  verifyAdminSessionToken,
} from '../src/lib/admin-session.ts';

test('getSafeRedirectPath allows same-origin relative paths', () => {
  assert.strictEqual(getSafeRedirectPath('/seller/listings/new', '/seller'), '/seller/listings/new');
  assert.strictEqual(getSafeRedirectPath('/admin/sellers?x=1', '/admin', '/admin'), '/admin/sellers?x=1');
  assert.strictEqual(getSafeRedirectPath('/admin', '/fallback', '/admin'), '/admin');
});

test('getSafeRedirectPath rejects off-site and malformed targets', () => {
  assert.strictEqual(getSafeRedirectPath('//evil.example', '/seller'), '/seller');
  assert.strictEqual(getSafeRedirectPath('/\\evil.example', '/seller'), '/seller');
  assert.strictEqual(getSafeRedirectPath('https://evil.example', '/seller'), '/seller');
  assert.strictEqual(getSafeRedirectPath('/\tevil', '/seller'), '/seller');
  assert.strictEqual(getSafeRedirectPath(null, '/seller'), '/seller');
  assert.strictEqual(getSafeRedirectPath('/adminx', '/admin', '/admin'), '/admin');
  assert.strictEqual(getSafeRedirectPath('/seller', '/admin', '/admin'), '/admin');
});

test('sanitizeSearchTerm strips PostgREST filter syntax and wildcards', () => {
  assert.strictEqual(sanitizeSearchTerm('  rice, beans  '), 'rice beans');
  assert.strictEqual(sanitizeSearchTerm('a),id.not.is.null'), 'a id.not.is.null');
  assert.strictEqual(sanitizeSearchTerm('100%_off*'), '100 off');
  assert.strictEqual(sanitizeSearchTerm('x'.repeat(300)).length, 100);
});

test('toCsvString neutralises spreadsheet formulas in text cells', () => {
  const csv = toCsvString(['name', 'amount'], [['=HYPERLINK("x")', -5], ['@SUM(A1)', 3]]);
  const lines = csv.split('\r\n');
  assert.strictEqual(lines[1], `"'=HYPERLINK(""x"")",-5`);
  assert.strictEqual(lines[2], `'@SUM(A1),3`);
});

test('admin session tokens are refused in production without a configured secret', async () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = {
    NODE_ENV: process.env.NODE_ENV,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  try {
    delete process.env.ADMIN_SESSION_SECRET;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    env.NODE_ENV = 'development';
    const devToken = await createAdminSessionToken('admin@campusstore.ug');
    assert.ok(await verifyAdminSessionToken(devToken));

    env.NODE_ENV = 'production';
    assert.strictEqual(await verifyAdminSessionToken(devToken), null);
    await assert.rejects(() => createAdminSessionToken('admin@campusstore.ug'));
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete env[key];
      else env[key] = value;
    }
  }
});
