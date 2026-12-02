import type { Instrumentation } from 'next';
import { sendAlert } from '@/lib/alerts';
import {
  createErrorThrottle,
  describeServerError,
  errorKey,
  formatErrorAlertLines,
} from '@/lib/error-alerts';

// One throttle per server instance. See src/lib/error-alerts.ts for why.
const shouldAlert = createErrorThrottle();

/**
 * Next calls this for every unhandled server error (page renders, route
 * handlers, server actions, proxy). We forward each distinct error to the
 * alert webhook at most once per 15 minutes.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  try {
    const info = describeServerError(err, request, context);
    if (!shouldAlert(errorKey(info))) return;
    const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
    await sendAlert('server error', formatErrorAlertLines(info, version));
  } catch (alertErr) {
    // Reporting must never cause a second failure.
    console.error('[instrumentation] failed to report error:', alertErr);
  }
};
