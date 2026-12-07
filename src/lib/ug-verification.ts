/**
 * UG Student Verified by emailed code: for sellers whose login email is NOT a
 * @st.ug.edu.gh address. They enter their student email, receive a 6-digit
 * code there, and type it back; only someone who can read that inbox can do so.
 *
 * Pure helpers only (no Supabase, no framework), so they're unit-testable.
 * The code is never stored: only a SHA-256 hash bound to the store's id.
 */
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

export const UG_CODE_LENGTH = 6;
export const UG_CODE_TTL_MINUTES = 15;
export const UG_CODE_MAX_ATTEMPTS = 5;

// A single, plain address at the UG student domain (no spaces, one @).
const UG_EMAIL_PATTERN = /^[a-z0-9._%+-]+@st\.ug\.edu\.gh$/;

/** Lower-cased, trimmed UG student email, or null if it isn't one. */
export function normalizeUgEmail(input: string | null | undefined): string | null {
  const email = (input ?? '').trim().toLowerCase();
  return UG_EMAIL_PATTERN.test(email) ? email : null;
}

/** A uniformly random 6-digit code, leading zeros kept ("004193"). */
export function generateUgCode(): string {
  return String(randomInt(0, 10 ** UG_CODE_LENGTH)).padStart(UG_CODE_LENGTH, '0');
}

/** Hash bound to the store, so a leaked hash is useless for any other store. */
export function hashUgCode(code: string, sellerId: string): string {
  return createHash('sha256').update(`${sellerId}:${code}`).digest('hex');
}

/** Constant-time comparison of a typed code with the stored hash. */
export function ugCodeMatches(code: string, sellerId: string, storedHash: string): boolean {
  const cleaned = code.replace(/\D/g, '');
  if (cleaned.length !== UG_CODE_LENGTH) return false;
  const a = Buffer.from(hashUgCode(cleaned, sellerId), 'hex');
  const b = Buffer.from(storedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export type PendingCodeState = 'ok' | 'expired' | 'locked';

/** Whether a pending code can still be tried. */
export function pendingCodeState(
  pending: { expires_at: string; attempts: number },
  nowMs: number = Date.now()
): PendingCodeState {
  if (pending.attempts >= UG_CODE_MAX_ATTEMPTS) return 'locked';
  if (new Date(pending.expires_at).getTime() <= nowMs) return 'expired';
  return 'ok';
}

export function ugCodeExpiry(nowMs: number = Date.now()): string {
  return new Date(nowMs + UG_CODE_TTL_MINUTES * 60_000).toISOString();
}
