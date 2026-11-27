import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdminSessionToken,
  verifyAdminSessionToken,
  verifyInterimAdminCredentials,
} from '../src/lib/admin-session.ts';
import { verifyDemoAdminCredentials } from '../src/lib/admin-demo-store.ts';
import { computeAdProgress, sanitizeHallSlug } from '../src/lib/ad-lifecycle.ts';

test('verifyInterimAdminCredentials matches default special admin login', () => {
  assert.equal(verifyInterimAdminCredentials('admin@campusstore.ug', 'CampusAdmin#2026'), true);
  assert.equal(verifyInterimAdminCredentials('ADMIN@CAMPUSSTORE.UG', 'CampusAdmin#2026'), true);
  assert.equal(verifyInterimAdminCredentials('admin@campusstore.ug', 'wrong-pass'), false);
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
