import type { NextRequest } from 'next/server';
import { handleExpirySweepRequest } from '@/lib/cron-route';

export function GET(request: NextRequest) {
  return handleExpirySweepRequest(request);
}
