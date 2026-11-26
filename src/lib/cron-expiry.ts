import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/constants';

export interface ExpirySweepResult {
  ok: boolean;
  method: 'offline' | 'database_rpc' | 'programmatic_fallback';
  expiredCount: number;
  needsConfirmationCount: number;
  ranAt: string;
}

export async function executeListingExpirySweep(): Promise<ExpirySweepResult> {
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      ok: true,
      method: 'offline',
      expiredCount: 0,
      needsConfirmationCount: 0,
      ranAt: nowIso,
    };
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient.rpc('process_listing_expiry_transitions');

  if (!error && data && typeof data === 'object' && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    const needsConfirmationCount =
      typeof record.needs_confirmation_updated === 'number'
        ? record.needs_confirmation_updated
        : 0;
    const expiredCount =
      typeof record.expired_updated === 'number' ? record.expired_updated : 0;

    return {
      ok: true,
      method: 'database_rpc',
      expiredCount,
      needsConfirmationCount,
      ranAt:
        typeof record.executed_at === 'string' ? record.executed_at : nowIso,
    };
  }

  // Programmatic fallback if RPC is not installed or fails
  const { data: expiredRows, error: expireError } = await adminClient
    .from('listings')
    .update({
      availability_status: 'EXPIRED',
      updated_at: nowIso,
    })
    .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
    .lte('expires_at', nowIso)
    .is('deleted_at', null)
    .select('id');

  if (expireError) {
    throw new Error(expireError.message);
  }

  const { data: confirmRows, error: confirmError } = await adminClient
    .from('listings')
    .update({
      availability_status: 'NEEDS_CONFIRMATION',
      updated_at: nowIso,
    })
    .eq('availability_status', 'AVAILABLE')
    .lte('confirm_before', nowIso)
    .gt('expires_at', nowIso)
    .is('deleted_at', null)
    .select('id');

  if (confirmError) {
    throw new Error(confirmError.message);
  }

  return {
    ok: true,
    method: 'programmatic_fallback',
    expiredCount: expiredRows?.length ?? 0,
    needsConfirmationCount: confirmRows?.length ?? 0,
    ranAt: nowIso,
  };
}
