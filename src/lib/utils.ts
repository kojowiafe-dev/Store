import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatPrice(
  price: number | null | undefined,
  currency: string = 'GHS',
  negotiable: boolean = false
): string {
  if (price === null || price === undefined) {
    return negotiable ? 'Price Negotiable' : 'Contact for Price';
  }

  const amount = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
  const symbol = currency === 'GHS' ? 'GH₵' : `${currency} `;
  const formatted = `${symbol}${amount}`;

  return negotiable ? `${formatted} (Negotiable)` : formatted;
}

/**
 * "5m ago" for past dates, "in 5h" for future ones (e.g. a listing's expiry).
 * It used to treat every future date as "Just now", so the seller dashboard
 * said "Expires Just now" on listings with a day left.
 */
export function formatRelativeDate(isoDate: string, nowMs: number = Date.now()): string {
  const date = new Date(isoDate);
  const diffInSeconds = Math.floor((nowMs - date.getTime()) / 1000);
  const isFuture = diffInSeconds < 0;
  const seconds = Math.abs(diffInSeconds);
  const label = (amount: string) => (isFuture ? `in ${amount}` : `${amount} ago`);

  if (seconds < 60) return isFuture ? 'in under a minute' : 'Just now';
  if (seconds < 3600) return label(`${Math.floor(seconds / 60)}m`);
  if (seconds < 86400) return label(`${Math.floor(seconds / 3600)}h`);
  if (seconds < 604800) return label(`${Math.floor(seconds / 86400)}d`);

  const formatted = date.toLocaleDateString('en-GH', { month: 'short', day: 'numeric' });
  return isFuture ? `on ${formatted}` : formatted;
}

/**
 * Strip characters that carry meaning in PostgREST filter strings (, ( ) " \ :)
 * and ILIKE wildcards (% _ *), so user search text can't break or extend an
 * `.or()` filter. Without this, a query like "rice, beans" makes the query error
 * and the marketplace silently falls back to the demo listings.
 */
export function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/[,()"\\%_*:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
}

/**
 * Returns `candidate` only if it is a same-origin relative path (optionally under
 * `requiredPrefix`), otherwise `fallback`. Rejects protocol-relative ("//evil.com")
 * and backslash ("/\evil.com") forms that browsers treat as off-site URLs.
 */
export function getSafeRedirectPath(
  candidate: string | null | undefined,
  fallback: string,
  requiredPrefix = '/'
): string {
  if (!candidate || !candidate.startsWith('/')) return fallback;
  if (candidate.startsWith('//') || candidate.startsWith('/\\')) return fallback;
  if (/[\u0000-\u001f]/.test(candidate)) return fallback;
  if (requiredPrefix !== '/') {
    const isUnderPrefix =
      candidate === requiredPrefix ||
      candidate.startsWith(`${requiredPrefix}/`) ||
      candidate.startsWith(`${requiredPrefix}?`);
    if (!isUnderPrefix) return fallback;
  }
  return candidate;
}

/**
 * Normalizes Ghana phone/WhatsApp inputs (e.g. `024 123 4567`, `233241234567`,
 * `+233-24-123-4567`) to canonical E.164 `+233XXXXXXXXX`.
 */
export function normalizeGhanaPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '').trim();
  if (/^0\d{9}$/.test(cleaned)) {
    return `+233${cleaned.slice(1)}`;
  }
  if (/^233\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  return cleaned;
}

