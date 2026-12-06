import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPrice,
  formatRelativeDate,
  normalizeGhanaPhone,
} from '../src/lib/utils.ts';
import { getStoreStatusMeta } from '../src/lib/store-status.ts';
import { isFeaturedActive, isUgStudentEmail } from '../src/lib/constants.ts';
import { isNoRowsError, toUserFacingError } from '../src/lib/db-errors.ts';
import { formatAlert } from '../src/lib/alerts.ts';
import { detectImageType } from '../src/lib/image-signature.ts';
import { validateCronAuthorization } from '../src/lib/cron-auth.ts';
import {
  isAllowedListingImagePath,
  resolveStorageImageUrl,
} from '../src/lib/storage-url.ts';

test('formatPrice formats null and undefined gracefully', () => {
  assert.strictEqual(formatPrice(null, 'GHS', false), 'Contact for Price');
  assert.strictEqual(formatPrice(null, 'GHS', true), 'Price Negotiable');
  assert.strictEqual(formatPrice(undefined, 'GHS', false), 'Contact for Price');
});

test('formatPrice formats numerical GHS amounts', () => {
  const result = formatPrice(35, 'GHS', false);
  assert.ok(result.includes('35.00') || result.includes('35'));
  assert.ok(result.includes('GH') || result.includes('GHS'));
});

test('formatPrice appends Negotiable tag when requested', () => {
  const result = formatPrice(120, 'GHS', true);
  assert.ok(result.includes('(Negotiable)'));
});

test('isUgStudentEmail detects @st.ug.edu.gh emails accurately', () => {
  assert.strictEqual(isUgStudentEmail('ama.osei@st.ug.edu.gh'), true);
  assert.strictEqual(isUgStudentEmail('  KOFI.ADDO@ST.UG.EDU.GH '), true);
  assert.strictEqual(isUgStudentEmail('student@gmail.com'), false);
  assert.strictEqual(isUgStudentEmail(null), false);
  assert.strictEqual(isUgStudentEmail(undefined), false);
});

test('isFeaturedActive checks featured flag and optional expiration timestamp', () => {
  const now = Date.UTC(2026, 10, 25, 12, 0, 0);
  const future = new Date(now + 60_000).toISOString();
  const past = new Date(now - 60_000).toISOString();

  assert.strictEqual(isFeaturedActive(true, null, now), true);
  assert.strictEqual(isFeaturedActive(true, future, now), true);
  assert.strictEqual(isFeaturedActive(true, past, now), false);
  assert.strictEqual(isFeaturedActive(false, future, now), false);
  assert.strictEqual(isFeaturedActive(undefined, future, now), false);
});

test('validateCronAuthorization enforces CRON_SECRET in production and bearer matching', () => {
  assert.deepStrictEqual(
    validateCronAuthorization({
      authHeader: null,
      cronSecret: undefined,
      isProduction: true,
    }),
    {
      allowed: false,
      status: 500,
      error: 'CRON_SECRET is not configured in production.',
    }
  );

  assert.deepStrictEqual(
    validateCronAuthorization({
      authHeader: 'Bearer wrong-token',
      cronSecret: 'super-secret',
      isProduction: true,
    }),
    {
      allowed: false,
      status: 401,
      error: 'Unauthorized.',
    }
  );

  assert.deepStrictEqual(
    validateCronAuthorization({
      authHeader: 'Bearer super-secret',
      cronSecret: 'super-secret',
      isProduction: true,
    }),
    { allowed: true }
  );

  assert.deepStrictEqual(
    validateCronAuthorization({
      authHeader: null,
      cronSecret: undefined,
      isProduction: false,
    }),
    { allowed: true }
  );
});

test('resolveStorageImageUrl normalizes full URLs, relative storage paths, and empty values', () => {
  assert.strictEqual(resolveStorageImageUrl(null), null);
  assert.strictEqual(resolveStorageImageUrl('   '), null);
  assert.strictEqual(
    resolveStorageImageUrl('https://images.unsplash.com/photo-1.jpg'),
    'https://images.unsplash.com/photo-1.jpg'
  );
  assert.strictEqual(
    resolveStorageImageUrl('/local/banner.png'),
    '/local/banner.png'
  );
  assert.strictEqual(
    resolveStorageImageUrl('user-123/item.jpg', 'https://demo.supabase.co/'),
    'https://demo.supabase.co/storage/v1/object/public/product-images/user-123/item.jpg'
  );
  assert.strictEqual(
    resolveStorageImageUrl('  user-123/item.jpg  ', 'https://demo.supabase.co'),
    'https://demo.supabase.co/storage/v1/object/public/product-images/user-123/item.jpg'
  );
  assert.strictEqual(resolveStorageImageUrl('user-123/item.jpg', ''), null);
});

test('isAllowedListingImagePath only accepts our storage, relative paths, and seed CDN', () => {
  const base = 'https://abc.supabase.co';
  assert.ok(isAllowedListingImagePath('user-id/123-abc.jpg', base));
  assert.ok(
    isAllowedListingImagePath(
      `${base}/storage/v1/object/public/product-images/u/1.jpg`,
      base
    )
  );
  assert.ok(
    isAllowedListingImagePath('https://images.unsplash.com/photo-1?w=800', base)
  );

  assert.ok(
    !isAllowedListingImagePath('https://evil.example.com/tracker.png', base)
  );
  assert.ok(
    !isAllowedListingImagePath(
      'https://other.supabase.co/storage/v1/object/public/x.jpg',
      base
    )
  );
  assert.ok(!isAllowedListingImagePath(`${base}/rest/v1/profiles`, base));
  assert.ok(!isAllowedListingImagePath('javascript:alert(1)', base));
  assert.ok(!isAllowedListingImagePath('../../etc/passwd', base));
  assert.ok(!isAllowedListingImagePath('/absolute.png', base));
  assert.ok(!isAllowedListingImagePath('', base));
});

test('isNoRowsError treats only PostgREST PGRST116 as a normal not-found', () => {
  assert.equal(isNoRowsError({ code: 'PGRST116', message: 'no rows' }), true);
  assert.equal(
    isNoRowsError({ code: '57014', message: 'statement timeout' }),
    false
  );
  assert.equal(isNoRowsError(new Error('fetch failed')), false);
  assert.equal(isNoRowsError(null), false);
});

test('detectImageType trusts file bytes, not the claimed type', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
  const png = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
  ]);
  const webp = new Uint8Array(
    [...'RIFF']
      .map((c) => c.charCodeAt(0))
      .concat(
        [0, 0, 0, 0],
        [...'WEBP'].map((c) => c.charCodeAt(0))
      )
  );
  const html = new TextEncoder().encode('<html><script>alert(1)</script>');
  const svg = new TextEncoder().encode(
    '<svg xmlns="http://www.w3.org/2000/svg">'
  );

  assert.equal(detectImageType(jpeg), 'image/jpeg');
  assert.equal(detectImageType(png), 'image/png');
  assert.equal(detectImageType(new Uint8Array(webp)), 'image/webp');
  assert.equal(detectImageType(html), null);
  assert.equal(detectImageType(svg), null);
  assert.equal(detectImageType(new Uint8Array([0xff, 0xd8])), null); // truncated
  // RIFF container that is not WebP (e.g. a WAV file)
  assert.equal(
    detectImageType(new TextEncoder().encode('RIFF\0\0\0\0WAVE')),
    null
  );
});

test('validateCronAuthorization rejects near-miss and length-mismatched secrets', () => {
  const base = { cronSecret: 'super-secret-value', isProduction: true };
  assert.equal(
    validateCronAuthorization({
      ...base,
      authHeader: 'Bearer super-secret-value',
    }).allowed,
    true
  );
  assert.equal(
    validateCronAuthorization({
      ...base,
      authHeader: 'Bearer super-secret-valuX',
    }).allowed,
    false
  );
  assert.equal(
    validateCronAuthorization({
      ...base,
      authHeader: 'Bearer super-secret-value-extra',
    }).allowed,
    false
  );
  assert.equal(
    validateCronAuthorization({ ...base, authHeader: 'Bearer super' }).allowed,
    false
  );
  assert.equal(
    validateCronAuthorization({ ...base, authHeader: '' }).allowed,
    false
  );
});

test('toUserFacingError hides raw database messages', () => {
  const original = console.error;
  console.error = () => {};
  try {
    const leaky = {
      code: 'XX000',
      message: 'relation "public.seller_profiles" column "secret" ...',
    };
    assert.equal(
      toUserFacingError('t', leaky, 'Failed to save.'),
      'Failed to save.'
    );
    assert.match(
      toUserFacingError('t', { code: '23505' }, 'x'),
      /already taken/
    );
    assert.match(toUserFacingError('t', { code: '42501' }, 'x'), /permission/);
  } finally {
    console.error = original;
  }
});

test('formatAlert keeps alerts readable and under Discord limits', () => {
  const short = formatAlert('sweep failed', ['step a', 'step b']);
  assert.match(short, /^🚨 Campus Store: sweep failed\n• step a\n• step b$/);

  const long = formatAlert('x', ['y'.repeat(5000)]);
  assert.ok(long.length <= 1800);
  assert.ok(long.endsWith('…'));
});

test('normalizeGhanaPhone converts local and 233 numbers to E.164', () => {
  assert.equal(normalizeGhanaPhone('024 123 4567'), '+233241234567');
  assert.equal(normalizeGhanaPhone('233-55-987-6543'), '+233559876543');
  assert.equal(normalizeGhanaPhone('+233(20)1112222'), '+233201112222');
});

test('getStoreStatusMeta returns consistent labels and dots for all statuses', () => {
  assert.deepEqual(getStoreStatusMeta('OPEN_NOW'), {
    label: 'Open Now',
    dotClass: 'bg-emerald-500',
  });
  assert.deepEqual(getStoreStatusMeta('PRE_ORDER'), {
    label: 'Pre-Order',
    dotClass: 'bg-amber-500',
  });
  assert.deepEqual(getStoreStatusMeta('CLOSED'), {
    label: 'Closed',
    dotClass: 'bg-neutral-400',
  });
  assert.deepEqual(getStoreStatusMeta(undefined), {
    label: 'Open Now',
    dotClass: 'bg-emerald-500',
  });
});

test('formatRelativeDate handles past and future dates', () => {
  const now = Date.UTC(2026, 11, 6, 12, 0, 0);
  const at = (seconds: number) => new Date(now + seconds * 1000).toISOString();
  assert.equal(formatRelativeDate(at(-30), now), 'Just now');
  assert.equal(formatRelativeDate(at(-5 * 60), now), '5m ago');
  assert.equal(formatRelativeDate(at(-3 * 3600), now), '3h ago');
  // Regression: future dates used to all read "Just now".
  assert.equal(formatRelativeDate(at(30), now), 'in under a minute');
  assert.equal(formatRelativeDate(at(24 * 3600 - 60), now), 'in 23h');
  assert.equal(formatRelativeDate(at(3 * 86400), now), 'in 3d');
  assert.match(formatRelativeDate(at(20 * 86400), now), /^on /);
});
