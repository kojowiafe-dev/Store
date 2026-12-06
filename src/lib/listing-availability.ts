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
