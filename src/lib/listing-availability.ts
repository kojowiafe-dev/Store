import type { ListingAvailabilityStatus } from '@/types/database.types';

/**
 * The status a listing *really* has right now.
 *
 * `availability_status` in the database is only updated by the expiry sweep,
 * which Vercel runs once a day. Food listings live for ~24h with a confirm
 * window ~4h before that, so the stored value can be hours behind the clock.
 * The timestamps (`confirm_before`, `expires_at`) are always right, so we
 * derive the status from them whenever we read a listing. The sweep then only
 * has to catch the stored column up; it no longer decides what buyers see.
 *
 * Only the time-driven states move: a seller's own choice (PAUSED, SOLD_OUT)
 * or a moderation action (REMOVED) is never overridden.
 */
export function getEffectiveAvailabilityStatus(
  status: ListingAvailabilityStatus,
  confirmBefore: string | null | undefined,
  expiresAt: string | null | undefined,
  nowMs: number = Date.now()
): ListingAvailabilityStatus {
  if (status !== 'AVAILABLE' && status !== 'NEEDS_CONFIRMATION') {
    return status;
  }

  if (isPast(expiresAt, nowMs)) return 'EXPIRED';
  if (isPast(confirmBefore, nowMs)) return 'NEEDS_CONFIRMATION';
  return status;
}

function isPast(iso: string | null | undefined, nowMs: number): boolean {
  if (!iso) return false;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && ms <= nowMs;
}

/** How long a category's listings stay up, and how early to ask for a confirm. */
export interface CategoryTiming {
  default_expiry_hours: number | null;
  default_confirm_lead_hours: number | null;
}

/**
 * A fresh timer for a listing that is going live: new, confirmed, relisted by
 * its seller or restored by an admin. Setting the status to AVAILABLE without
 * also renewing these dates does nothing visible, because the status is
 * derived from them (see getEffectiveAvailabilityStatus).
 */
export function computeExpiryWindow(category: CategoryTiming | null, now = new Date()) {
  const expiryHours = category?.default_expiry_hours ?? 168;
  const leadHours = category?.default_confirm_lead_hours ?? 24;
  const expiresAt = new Date(now.getTime() + expiryHours * 3600 * 1000);
  const confirmBefore = new Date(now.getTime() + (expiryHours - leadHours) * 3600 * 1000);
  return {
    expiresAt: expiresAt.toISOString(),
    confirmBefore: confirmBefore.toISOString(),
  };
}

/**
 * Admins can bring back what ran out of time or was removed. Sold-out and
 * paused listings are the seller's own choice, so they are left alone.
 */
export function canAdminRestore(status: ListingAvailabilityStatus): boolean {
  return status === 'EXPIRED' || status === 'REMOVED';
}
