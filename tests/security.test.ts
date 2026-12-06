import test from 'node:test';
import assert from 'node:assert/strict';
import { getSafeRedirectPath, sanitizeSearchTerm } from '../src/lib/utils.ts';
import { toCsvString } from '../src/lib/csv-export.ts';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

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

function listSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listSourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

// The old interim admin login used a self-signed cookie that skipped Supabase
// (no revocation, defaulted to super_admin). It was removed on 2026-12-06; any
// code that reads it again would reopen a second, weaker way into /admin.
test('no source file reads the removed interim admin session cookie', () => {
  const offenders = listSourceFiles('src').filter((file) => {
    const text = readFileSync(file, 'utf8');
    return text.includes('campus_admin_session') || text.includes('admin-session');
  });
  assert.deepStrictEqual(offenders, []);
});
