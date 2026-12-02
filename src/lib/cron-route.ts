import { NextResponse, type NextRequest } from 'next/server';
import { getErrorMessage } from '@/lib/constants';
import { sendAlert } from '@/lib/alerts';
import { validateCronAuthorization } from '@/lib/cron-auth';
import { executeListingExpirySweep } from '@/lib/cron-expiry';

/**
 * Shared handler for the cron endpoints (/api/cron/expire-listings and the
 * legacy /api/cron/process-expiry): authorize, run the sweep, alert on failure.
 */
export async function handleExpirySweepRequest(request: NextRequest): Promise<NextResponse> {
  const authCheck = validateCronAuthorization({
    authHeader: request.headers.get('authorization'),
    cronSecret: process.env.CRON_SECRET,
    isProduction: process.env.NODE_ENV === 'production',
  });

  if (!authCheck.allowed) {
    return NextResponse.json(
      { error: authCheck.error ?? 'Unauthorized.' },
      { status: authCheck.status ?? 401 }
    );
  }

  try {
    const result = await executeListingExpirySweep();

    if (!result.ok) {
      await sendAlert('nightly sweep finished with failures', [
        `Failed steps: ${result.failures.join(', ')}`,
        `Method: ${result.method}`,
        'Every step is safe to retry: it reruns tonight, or an admin can run it from the dashboard.',
        'Search the Vercel logs for [cron-expiry] for details.',
      ]);
    }

    return NextResponse.json({ success: result.ok, ...result });
  } catch (err: unknown) {
    await sendAlert('nightly sweep crashed', [
      getErrorMessage(err, 'Unknown error'),
      'Listings may not have expired tonight. Search the Vercel logs for [cron-expiry].',
    ]);
    return NextResponse.json(
      { error: getErrorMessage(err, 'Cron execution failed.') },
      { status: 500 }
    );
  }
}
