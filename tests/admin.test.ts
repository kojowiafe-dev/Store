import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdminSessionToken,
  verifyAdminSessionToken,
  verifyInterimAdminCredentials,
} from '../src/lib/admin-session.ts';
import {
  getAdminDemoState,
  purgeExpiredDemoStorefronts,
  verifyDemoAdminCredentials,
} from '../src/lib/admin-demo-store.ts';
import {
  computeAdProgress,
  computePurgeCountdown,
  sanitizeHallSlug,
} from '../src/lib/ad-lifecycle.ts';
import { toCsvString } from '../src/lib/csv-export.ts';

test('verifyInterimAdminCredentials matches default special admin login', () => {
  assert.equal(verifyInterimAdminCredentials('admin@campusstore.ug', 'CampusAdmin#2026'), true);
  assert.equal(verifyInterimAdminCredentials('ADMIN@CAMPUSSTORE.UG', 'CampusAdmin#2026'), true);
  assert.equal(verifyInterimAdminCredentials('admin@campusstore.ug', 'wrong-pass'), false);
});

test('verifyInterimAdminCredentials rejects default password in production and honors disable flag', () => {
  assert.equal(
    verifyInterimAdminCredentials('admin@campusstore.ug', 'CampusAdmin#2026', {
      NODE_ENV: 'production',
    }),
    false
  );
  assert.equal(
    verifyInterimAdminCredentials('admin@campusstore.ug', 'CampusAdmin#2026', {
      NODE_ENV: 'production',
      ADMIN_PORTAL_PASSWORD: 'CampusAdmin#2026',
    }),
    false
  );
  assert.equal(
    verifyInterimAdminCredentials('owner@campusstore.ug', 'CustomStrongPass!99', {
      NODE_ENV: 'production',
      ADMIN_PORTAL_EMAIL: 'owner@campusstore.ug',
      ADMIN_PORTAL_PASSWORD: 'CustomStrongPass!99',
    }),
    true
  );
  assert.equal(
    verifyInterimAdminCredentials('owner@campusstore.ug', 'CustomStrongPass!99', {
      NODE_ENV: 'production',
      ADMIN_PORTAL_EMAIL: 'owner@campusstore.ug',
      ADMIN_PORTAL_PASSWORD: 'CustomStrongPass!99',
      DISABLE_INTERIM_ADMIN_LOGIN: 'true',
    }),
    false
  );
});

test('admin session tokens sign, verify, preserve roles, reject tampering, and reject expiry', async () => {
  const superToken = await createAdminSessionToken('admin@campusstore.ug', 3600, 'super_admin');
  const verifiedSuper = await verifyAdminSessionToken(superToken);
  assert.ok(verifiedSuper);
  assert.equal(verifiedSuper.email, 'admin@campusstore.ug');
  assert.equal(verifiedSuper.role, 'super_admin');

  const staffToken = await createAdminSessionToken('coordinator@campusstore.ug', 3600, 'admin');
  const verifiedStaff = await verifyAdminSessionToken(staffToken);
  assert.ok(verifiedStaff);
  assert.equal(verifiedStaff.role, 'admin');

  const tampered = `${superToken.slice(0, -2)}xx`;
  assert.equal(await verifyAdminSessionToken(tampered), null);

  const expiredToken = await createAdminSessionToken('admin@campusstore.ug', -10);
  assert.equal(await verifyAdminSessionToken(expiredToken), null);
});

test('verifyDemoAdminCredentials validates Super Admin and Hall Coordinator accounts', () => {
  const superAdmin = verifyDemoAdminCredentials('admin@campusstore.ug', 'CampusAdmin#2026');
  assert.ok(superAdmin);
  assert.equal(superAdmin.role, 'super_admin');

  const hallCoord = verifyDemoAdminCredentials('coordinator@campusstore.ug', 'HallCoord#2026');
  assert.ok(hallCoord);
  assert.equal(hallCoord.role, 'admin');

  assert.equal(verifyDemoAdminCredentials('coordinator@campusstore.ug', 'wrong'), null);
});

test('computeAdProgress evaluates scheduled, active, expiring soon, ended, and reverted states', () => {
  const now = Date.UTC(2026, 10, 26, 12, 0, 0);
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  const scheduled = computeAdProgress(
    new Date(now + 4 * hour).toISOString(),
    new Date(now + 3 * day).toISOString(),
    'scheduled',
    now
  );
  assert.equal(scheduled.effectiveStatus, 'scheduled');
  assert.equal(scheduled.percent, 0);

  const activeHealthy = computeAdProgress(
    new Date(now - 2 * day).toISOString(),
    new Date(now + 5 * day).toISOString(),
    'active',
    now
  );
  assert.equal(activeHealthy.effectiveStatus, 'active');
  assert.equal(activeHealthy.isExpiringSoon, false);
  assert.equal(activeHealthy.percent, 29);

  const expiringSoon = computeAdProgress(
    new Date(now - 2 * day).toISOString(),
    new Date(now + 6 * hour).toISOString(),
    'active',
    now
  );
  assert.equal(expiringSoon.effectiveStatus, 'active');
  assert.equal(expiringSoon.isExpiringSoon, true);

  const ended = computeAdProgress(
    new Date(now - 5 * day).toISOString(),
    new Date(now - 1 * hour).toISOString(),
    'active',
    now
  );
  assert.equal(ended.effectiveStatus, 'expired');
  assert.equal(ended.percent, 100);

  const reverted = computeAdProgress(
    new Date(now - 1 * day).toISOString(),
    new Date(now + 4 * day).toISOString(),
    'reverted',
    now
  );
  assert.equal(reverted.effectiveStatus, 'reverted');
  assert.equal(reverted.percent, 0);
});

test('sanitizeHallSlug normalizes campus hall names cleanly', () => {
  assert.equal(sanitizeHallSlug('  Commonwealth Hall  '), 'commonwealth-hall');
  assert.equal(sanitizeHallSlug('Pentagon (AU Hall)'), 'pentagon-au-hall');
});

test('toCsvString escapes commas, quotes, and null values cleanly', () => {
  const csv = toCsvString(
    ['Store', 'Amount', 'Note'],
    [
      ["Ama's Kitchen, UG", 50, 'Said "Priority"'],
      ['Simple Store', null, undefined],
    ]
  );
  assert.equal(
    csv,
    'Store,Amount,Note\r\n"Ama\'s Kitchen, UG",50,"Said ""Priority"""\r\nSimple Store,,'
  );
});

test('computePurgeCountdown formats 10-day retention windows and due-for-purge states', () => {
  const now = Date.UTC(2026, 10, 27, 12, 0, 0);
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  const tenDays = computePurgeCountdown(new Date(now + 10 * day).toISOString(), now);
  assert.equal(tenDays.expired, false);
  assert.equal(tenDays.daysRemaining, 10);
  assert.equal(tenDays.label, '10d 0h left');

  const fewHours = computePurgeCountdown(new Date(now + 6 * hour).toISOString(), now);
  assert.equal(fewHours.expired, false);
  assert.equal(fewHours.label, '6h 0m left');

  const dueNow = computePurgeCountdown(new Date(now - 1000).toISOString(), now);
  assert.equal(dueNow.expired, true);
  assert.equal(dueNow.daysRemaining, 0);
});

test('purgeExpiredDemoStorefronts removes only trashed stores past scheduled_purge_at', () => {
  const now = Date.now();
  const state = getAdminDemoState();
  state.sellers.push(
    {
      id: 'temp-expired-store',
      store_name: 'Expired Trash Store',
      storefront_slug: 'expired-trash-store',
      hall_id: state.halls[0].id,
      hall_name: state.halls[0].name,
      display_name: 'Test User',
      whatsapp_number: '+233500000001',
      is_approved: false,
      ug_student_verified: false,
      is_featured: false,
      featured_starts_at: null,
      featured_until: null,
      deleted_at: new Date(now - 11 * 86400_000).toISOString(),
      scheduled_purge_at: new Date(now - 60_000).toISOString(),
      created_at: new Date(now - 20 * 86400_000).toISOString(),
    },
    {
      id: 'temp-recoverable-store',
      store_name: 'Recoverable Trash Store',
      storefront_slug: 'recoverable-trash-store',
      hall_id: state.halls[0].id,
      hall_name: state.halls[0].name,
      display_name: 'Test User 2',
      whatsapp_number: '+233500000002',
      is_approved: false,
      ug_student_verified: false,
      is_featured: false,
      featured_starts_at: null,
      featured_until: null,
      deleted_at: new Date(now - 2 * 86400_000).toISOString(),
      scheduled_purge_at: new Date(now + 8 * 86400_000).toISOString(),
      created_at: new Date(now - 20 * 86400_000).toISOString(),
    }
  );

  const purgedCount = purgeExpiredDemoStorefronts(now);
  assert.equal(purgedCount, 1);
  assert.equal(state.sellers.some((s) => s.id === 'temp-expired-store'), false);
  assert.equal(state.sellers.some((s) => s.id === 'temp-recoverable-store'), true);

  // Clean up test fixture
  state.sellers = state.sellers.filter((s) => s.id !== 'temp-recoverable-store');
});

test('admin session tokens cannot be minted or verified with the default secret in production', async () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = {
    NODE_ENV: env.NODE_ENV,
    ADMIN_SESSION_SECRET: env.ADMIN_SESSION_SECRET,
    SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
  };
  try {
    delete env.ADMIN_SESSION_SECRET;
    delete env.SUPABASE_SERVICE_ROLE_KEY;
    env.NODE_ENV = 'development';
    const devToken = await createAdminSessionToken('admin@campusstore.ug');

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
