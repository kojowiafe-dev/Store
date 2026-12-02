/**
 * Helpers for turning unhandled server errors into chat alerts without
 * flooding the channel. The sending happens in `src/instrumentation.ts`
 * (Next's `onRequestError` hook), which fires for errors thrown in Server
 * Components, Route Handlers, Server Actions and the proxy: the errors that
 * show a user the error page.
 *
 * The throttle matters. A broken page gets hit again and again, and fifty
 * identical alerts teach you to mute the channel. So each distinct error
 * (same message on the same route) alerts at most once per window.
 *
 * Limits, on purpose:
 * - The throttle lives in memory, per server instance. On Vercel several
 *   instances can run at once, so you may get one alert per instance, not one
 *   in total. For a site this size that is a few, not hundreds.
 * - Only the path is reported, never headers (they carry session cookies) or
 *   the query string (it can carry reset tokens or search terms).
 */
// No imports on purpose: the unit tests run this file in plain Node.

export const ERROR_ALERT_WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_ERRORS = 200;

export interface ServerErrorInfo {
  message: string;
  digest?: string;
  path: string;
  method: string;
  routePath: string;
  routeType: string;
}

/** Pull what we need out of `onRequestError`'s arguments. `err` is `unknown`. */
export function describeServerError(
  err: unknown,
  request: { path: string; method: string },
  context: { routePath: string; routeType: string }
): ServerErrorInfo {
  const message = err instanceof Error ? err.message : String(err);
  const digest =
    typeof err === 'object' && err !== null && 'digest' in err ? String(err.digest) : undefined;
  return {
    message,
    digest,
    path: request.path.split('?')[0],
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
  };
}

/**
 * Remembers when each error last alerted. `now` is a parameter so tests can
 * move time forward without waiting.
 */
export function createErrorThrottle(windowMs = ERROR_ALERT_WINDOW_MS) {
  const lastSent = new Map<string, number>();

  return function shouldAlert(key: string, now = Date.now()): boolean {
    const previous = lastSent.get(key);
    if (previous !== undefined && now - previous < windowMs) return false;

    // Keep memory bounded: drop the oldest entry (Maps keep insertion order).
    if (lastSent.size >= MAX_TRACKED_ERRORS && previous === undefined) {
      const oldest = lastSent.keys().next().value;
      if (oldest !== undefined) lastSent.delete(oldest);
    }
    lastSent.delete(key); // re-insert so this key becomes the newest
    lastSent.set(key, now);
    return true;
  };
}

export function errorKey(info: ServerErrorInfo): string {
  return `${info.routePath}::${info.message}`;
}

/** The alert text for one error. */
export function formatErrorAlertLines(info: ServerErrorInfo, version?: string): string[] {
  const lines = [
    `${info.method} ${info.path} (${info.routeType}: ${info.routePath})`,
    `Error: ${info.message}`,
  ];
  if (info.digest) lines.push(`Digest: ${info.digest} (search for it in the Vercel logs)`);
  if (version) lines.push(`Version: ${version}`);
  return lines;
}
