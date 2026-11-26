import { NextRequest, NextResponse } from 'next/server';
import { getErrorMessage } from '@/lib/constants';
import { validateCronAuthorization } from '@/lib/cron-auth';
import { executeListingExpirySweep } from '@/lib/cron-expiry';

export async function GET(request: NextRequest) {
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
    return NextResponse.json({
      success: result.ok,
      ...result,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: getErrorMessage(err, 'Cron execution failed.') },
      { status: 500 }
    );
  }
}
