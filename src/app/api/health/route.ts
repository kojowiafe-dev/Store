import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/constants';

export const dynamic = 'force-dynamic';

// Vercel sets VERCEL_GIT_COMMIT_SHA on every deployment; locally it is unset.
const DEPLOYED_VERSION = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local';

/**
 * Health check for an external uptime monitor (UptimeRobot, Better Stack, ...).
 *
 * Returns 200 when the app can reach the database, 503 when it can't, so the
 * monitor alerts on a real outage, not just on "the server answers HTTP".
 * Public, so it reveals nothing beyond up/down, latency and the deployed
 * commit: the real error goes to the server log.
 *
 * `version` is the short git commit this deployment was built from, so you can
 * check what is live: if it doesn't match `git log -1`, the deploy didn't happen.
 */
export async function GET() {
  const startedAt = Date.now();

  if (!isSupabaseConfigured()) {
    return respond(200, { status: 'ok', database: 'not_configured' });
  }

  try {
    const db = await createClient();
    // HEAD request with a count: touches the database, transfers no rows.
    const { error } = await db.from('categories').select('id', { count: 'exact', head: true });
    const latencyMs = Date.now() - startedAt;

    if (error) {
      console.error('[health] database check failed:', error);
      return respond(503, { status: 'degraded', database: 'unreachable', latencyMs });
    }
    return respond(200, { status: 'ok', database: 'ok', latencyMs });
  } catch (err) {
    console.error('[health] database check threw:', err);
    return respond(503, {
      status: 'degraded',
      database: 'unreachable',
      latencyMs: Date.now() - startedAt,
    });
  }
}

function respond(status: number, body: Record<string, unknown>) {
  return NextResponse.json(
    { ...body, version: DEPLOYED_VERSION, checkedAt: new Date().toISOString() },
    { status, headers: { 'Cache-Control': 'no-store' } }
  );
}
