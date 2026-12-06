import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAdProgress,
  computePurgeCountdown,
  sanitizeHallSlug,
} from '../src/lib/ad-lifecycle.ts';
import { toCsvString } from '../src/lib/csv-export.ts';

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
