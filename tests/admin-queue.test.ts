import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStaleSellerQueue,
  type QueueListingRow,
} from '../src/lib/admin-queue.ts';

const NOW = Date.UTC(2026, 11, 6, 12, 0, 0);
const h = (hours: number) => new Date(NOW + hours * 3600_000).toISOString();
const row = (over: Partial<QueueListingRow>): QueueListingRow => ({
  id: Math.random().toString(36).slice(2),
  title: 'Item',
  seller_id: 's1',
  availability_status: 'AVAILABLE',
  confirm_before: h(10),
  expires_at: h(20),
  ...over,
});

test('fresh listings never enter the queue', () => {
  assert.deepEqual(buildStaleSellerQueue([row({})], NOW), []);
});

test('groups needs-confirmation and recently expired items per seller', () => {
  const queue = buildStaleSellerQueue(
    [
      // stored AVAILABLE but past confirm_before: derived NEEDS_CONFIRMATION
      row({ title: 'Waakye', confirm_before: h(-1), expires_at: h(3) }),
      row({
        title: 'Sobolo',
        availability_status: 'EXPIRED',
        confirm_before: h(-30),
        expires_at: h(-24),
      }),
      row({
        title: 'Jacket',
        seller_id: 's2',
        availability_status: 'NEEDS_CONFIRMATION',
        confirm_before: h(-2),
        expires_at: h(5),
      }),
    ],
    NOW
  );
  assert.deepEqual(queue, [
    { sellerId: 's1', needsConfirmation: ['Waakye'], expired: ['Sobolo'] },
    { sellerId: 's2', needsConfirmation: ['Jacket'], expired: [] },
  ]);
});

test('long-expired, paused and sold-out listings are left out', () => {
  const queue = buildStaleSellerQueue(
    [
      row({
        title: 'Old',
        availability_status: 'EXPIRED',
        expires_at: h(-24 * 30),
      }),
      row({
        title: 'Paused',
        availability_status: 'PAUSED',
        confirm_before: h(-5),
        expires_at: h(-1),
      }),
      row({
        title: 'Gone',
        availability_status: 'SOLD_OUT',
        confirm_before: h(-5),
        expires_at: h(-1),
      }),
    ],
    NOW
  );
  assert.deepEqual(queue, []);
});

test('sellers with more items waiting for confirmation come first', () => {
  const queue = buildStaleSellerQueue(
    [
      row({
        seller_id: 'a',
        availability_status: 'EXPIRED',
        expires_at: h(-2),
      }),
      row({ seller_id: 'b', confirm_before: h(-1) }),
      row({ seller_id: 'b', confirm_before: h(-1) }),
    ],
    NOW
  );
  assert.deepEqual(
    queue.map((e) => e.sellerId),
    ['b', 'a']
  );
});
