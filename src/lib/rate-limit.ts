import { createHash } from 'node:crypto';

/**
 * Server-only rate limiting for public actions.
 *
 * Uses the `consume_rate_limit` Postgres function (shared across all serverless
 * instances) when the service role is available, and falls back to a
 * per-instance in-memory counter otherwise (local dev, or before the phase 8
 * migration has been applied).
 */

export interface RateLimitRule {
  limit: number;
  windowSeconds: number;
}

export const RATE_LIMITS = {
  loginPerIp: { limit: 20, windowSeconds: 15 * 60 },
  loginPerEmail: { limit: 8, windowSeconds: 15 * 60 },
  registerPerIp: { limit: 5, windowSeconds: 60 * 60 },
  passwordResetPerIp: { limit: 10, windowSeconds: 60 * 60 },
  passwordResetPerEmail: { limit: 3, windowSeconds: 60 * 60 },
  // Guessing a 6-digit code: cap wrong attempts well below what brute force needs.
  passwordResetVerifyPerIp: { limit: 20, windowSeconds: 15 * 60 },
  passwordResetVerifyPerEmail: { limit: 5, windowSeconds: 15 * 60 },
  // Sign-up codes: sending (resends included) and guessing, like password reset.
  signupCodePerEmail: { limit: 4, windowSeconds: 60 * 60 },
  signupVerifyPerIp: { limit: 20, windowSeconds: 15 * 60 },
  signupVerifyPerEmail: { limit: 5, windowSeconds: 15 * 60 },
  reportPerIp: { limit: 10, windowSeconds: 60 * 60 },
  reportPerListingPerIp: { limit: 2, windowSeconds: 24 * 60 * 60 },
  ugVerificationPerUser: { limit: 3, windowSeconds: 60 * 60 },
  contactTapPerListingPerIp: { limit: 3, windowSeconds: 60 * 60 },
  // Counted per upload request (a request may carry up to 3 listing photos).
  imageUploadPerUser: { limit: 40, windowSeconds: 60 * 60 },
  listingCreatePerUser: { limit: 10, windowSeconds: 24 * 60 * 60 },
} as const satisfies Record<string, RateLimitRule>;

export const RATE_LIMIT_MESSAGE =
  'Too many attempts. Please wait a few minutes and try again.';

interface MemoryBucket {
  windowStart: number;
  hits: number;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __campusStoreRateLimits?: Map<string, MemoryBucket>;
};

function memoryStore(): Map<string, MemoryBucket> {
  if (!globalForRateLimit.__campusStoreRateLimits) {
    globalForRateLimit.__campusStoreRateLimits = new Map();
  }
  return globalForRateLimit.__campusStoreRateLimits;
}

/** In-memory fixed-window limiter. Exported for tests. */
export function consumeMemoryRateLimit(
  key: string,
  rule: RateLimitRule,
  nowMs = Date.now(),
  store: Map<string, MemoryBucket> = memoryStore()
): boolean {
  const windowMs = rule.windowSeconds * 1000;
  const bucket = store.get(key);

  if (!bucket || nowMs - bucket.windowStart >= windowMs) {
    store.set(key, { windowStart: nowMs, hits: 1 });
    if (store.size > 10_000) {
      for (const [k, b] of store) {
        if (nowMs - b.windowStart >= windowMs) store.delete(k);
      }
    }
    return 1 <= rule.limit;
  }

  bucket.hits += 1;
  return bucket.hits <= rule.limit;
}

/** Hash identifiers so raw IPs / emails are never stored in the counter table. */
export function rateLimitKey(action: string, identifier: string): string {
  const digest = createHash('sha256')
    .update(identifier.trim().toLowerCase())
    .digest('hex')
    .slice(0, 32);
  return `${action}:${digest}`;
}

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export function getClientIpFromHeaders(headerStore: {
  get(name: string): string | null;
}): string {
  const forwarded = headerStore.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return headerStore.get('x-real-ip')?.trim() || 'unknown';
}

export async function getClientIp(): Promise<string> {
  const { headers } = await import('next/headers');
  return getClientIpFromHeaders(await headers());
}

/**
 * Records one attempt for `action` + `identifier` and returns whether it is allowed.
 * Never throws: if the shared store is unavailable it degrades to the in-memory limiter.
 */
export async function consumeRateLimit(
  action: string,
  identifier: string,
  rule: RateLimitRule
): Promise<boolean> {
  const key = rateLimitKey(action, identifier);

  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    try {
      const { createAdminClient } = await import('@/lib/supabase/admin');
      const { data, error } = await createAdminClient().rpc(
        'consume_rate_limit',
        {
          p_key: key,
          p_limit: rule.limit,
          p_window_seconds: rule.windowSeconds,
        }
      );
      if (!error && typeof data === 'boolean') return data;
    } catch {
      // fall through to the in-memory limiter
    }
  }

  return consumeMemoryRateLimit(key, rule);
}

/** Checks several limits; every one is consumed so counters stay accurate. */
export async function consumeRateLimits(
  checks: Array<{ action: string; identifier: string; rule: RateLimitRule }>
): Promise<boolean> {
  const results = await Promise.all(
    checks.map((c) => consumeRateLimit(c.action, c.identifier, c.rule))
  );
  return results.every(Boolean);
}
