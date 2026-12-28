import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAdminRestore,
  computeExpiryWindow,
  getEffectiveAvailabilityStatus,
} from '../src/lib/listing-availability.ts';

const NOW = Date.UTC(2026, 11, 6, 12, 0, 0);
const hoursFromNow = (h: number) => new Date(NOW + h * 3600_000).toISOString();

test('AVAILABLE stays AVAILABLE before the confirm window opens', () => {
  assert.equal(
    getEffectiveAvailabilityStatus('AVAILABLE', hoursFromNow(2), hoursFromNow(6), NOW),
    'AVAILABLE'
  );
});

test('AVAILABLE becomes NEEDS_CONFIRMATION once confirm_before passes, without waiting for the sweep', () => {
  assert.equal(
    getEffectiveAvailabilityStatus('AVAILABLE', hoursFromNow(-1), hoursFromNow(3), NOW),
    'NEEDS_CONFIRMATION'
  );
});

test('a listing past expires_at reads as EXPIRED even if the stored status is stale', () => {
  assert.equal(
    getEffectiveAvailabilityStatus('AVAILABLE', hoursFromNow(-5), hoursFromNow(-1), NOW),
    'EXPIRED'
  );
  assert.equal(
    getEffectiveAvailabilityStatus('NEEDS_CONFIRMATION', hoursFromNow(-5), hoursFromNow(-1), NOW),
    'EXPIRED'
  );
});

test('boundaries are inclusive: the exact expiry instant counts as expired', () => {
  assert.equal(
    getEffectiveAvailabilityStatus('AVAILABLE', hoursFromNow(-1), hoursFromNow(0), NOW),
    'EXPIRED'
  );
});

test('seller and moderation states are never overridden by the clock', () => {
  for (const status of ['PAUSED', 'SOLD_OUT', 'REMOVED', 'EXPIRED', 'DRAFT'] as const) {
    assert.equal(
      getEffectiveAvailabilityStatus(status, hoursFromNow(-5), hoursFromNow(-1), NOW),
      status
    );
  }
});

test('missing or malformed timestamps leave the stored status alone', () => {
  assert.equal(getEffectiveAvailabilityStatus('AVAILABLE', null, null, NOW), 'AVAILABLE');
  assert.equal(
    getEffectiveAvailabilityStatus('AVAILABLE', 'not-a-date', undefined, NOW),
    'AVAILABLE'
  );
});

test('restoring needs a fresh timer: status alone leaves an old listing expired', () => {
  const old = getEffectiveAvailabilityStatus(
    'AVAILABLE',
    hoursFromNow(-30),
    hoursFromNow(-26),
    NOW
  );
  assert.equal(old, 'EXPIRED');

  const food = { default_expiry_hours: 24, default_confirm_lead_hours: 4 };
  const { expiresAt, confirmBefore } = computeExpiryWindow(food, new Date(NOW));
  assert.equal(expiresAt, hoursFromNow(24));
  assert.equal(confirmBefore, hoursFromNow(20));
  assert.equal(
    getEffectiveAvailabilityStatus('AVAILABLE', confirmBefore, expiresAt, NOW),
    'AVAILABLE'
  );
});

test('admins can restore expired and removed listings only', () => {
  assert.equal(canAdminRestore('EXPIRED'), true);
  assert.equal(canAdminRestore('REMOVED'), true);
  for (const status of ['AVAILABLE', 'NEEDS_CONFIRMATION', 'SOLD_OUT', 'PAUSED'] as const) {
    assert.equal(canAdminRestore(status), false);
  }
});
