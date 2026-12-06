import type { ListingAvailabilityStatus } from '@/types/database.types';
import { getEffectiveAvailabilityStatus } from './listing-availability.ts';

export interface QueueListingRow {
  id: string;
  title: string;
  seller_id: string;
  availability_status: ListingAvailabilityStatus;
  confirm_before: string | null;
  expires_at: string | null;
}

export interface StaleSellerEntry {
  sellerId: string;
  needsConfirmation: string[];
  expired: string[];
}

/** Expired longer than this is treated as abandoned, not worth a nudge. */
export const RECENTLY_EXPIRED_DAYS = 7;

/**
 * Groups listings that need the seller's attention by seller: waiting for
 * confirmation (still visible) and recently expired (hidden). Sellers with
 * items about to disappear come first, then those with the most stale items.
 * Pure: the clock is passed in.
 */
export function buildStaleSellerQueue(
  rows: QueueListingRow[],
  nowMs: number = Date.now()
): StaleSellerEntry[] {
  const cutoff = nowMs - RECENTLY_EXPIRED_DAYS * 86_400_000;
  const bySeller = new Map<string, StaleSellerEntry>();
  const entry = (sellerId: string) => {
    let e = bySeller.get(sellerId);
    if (!e) {
      e = { sellerId, needsConfirmation: [], expired: [] };
      bySeller.set(sellerId, e);
    }
    return e;
  };

  for (const row of rows) {
    const status = getEffectiveAvailabilityStatus(
      row.availability_status,
      row.confirm_before,
      row.expires_at,
      nowMs
    );
    if (status === 'NEEDS_CONFIRMATION') {
      entry(row.seller_id).needsConfirmation.push(row.title);
    } else if (status === 'EXPIRED') {
      const expiredAt = row.expires_at ? Date.parse(row.expires_at) : NaN;
      if (Number.isFinite(expiredAt) && expiredAt >= cutoff) {
        entry(row.seller_id).expired.push(row.title);
      }
    }
  }

  return [...bySeller.values()].sort(
    (a, b) =>
      b.needsConfirmation.length - a.needsConfirmation.length ||
      b.expired.length - a.expired.length
  );
}
