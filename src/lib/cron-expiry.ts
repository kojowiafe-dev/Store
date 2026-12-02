import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/constants';
import {
  purgeExpiredDemoStorefronts,
  syncDemoAdCampaigns,
} from '@/lib/admin-demo-store';

export interface AdSyncResult {
  activatedCount: number;
  expiredCount: number;
  clearedTargetsCount: number;
}

export interface ExpirySweepResult {
  ok: boolean;
  method: 'offline' | 'database_rpc' | 'programmatic_fallback';
  expiredCount: number;
  needsConfirmationCount: number;
  adsActivatedCount: number;
  adsExpiredCount: number;
  purgedStorefrontsCount: number;
  ranAt: string;
  /** Steps that failed this run (each is logged and safe to retry). */
  failures: string[];
}

/**
 * The sweep runs unattended at midnight, so a silent failure can go unnoticed
 * for days. Every failure is logged with a searchable prefix; each step is
 * written to be safely re-runnable, so the fix is usually "wait for the next run".
 */
function logSweepError(failures: string[], step: string, error: unknown): void {
  console.error(`[cron-expiry] ${step} failed:`, error);
  failures.push(step);
}

export async function purgeExpiredDeletedStorefronts(
  failures: string[] = []
): Promise<{
  purgedStorefrontsCount: number;
}> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { purgedStorefrontsCount: purgeExpiredDemoStorefronts(nowMs) };
  }

  let purgedStorefrontsCount = 0;

  try {
    const adminClient = createAdminClient();
    const { data: dueStores, error: fetchError } = await adminClient
      .from('seller_profiles')
      .select('id')
      .not('deleted_at', 'is', null)
      .lte('scheduled_purge_at', nowIso);

    if (fetchError) logSweepError(failures, 'purge:select-due', fetchError);
    if (fetchError || !dueStores || dueStores.length === 0) {
      return { purgedStorefrontsCount: 0 };
    }

    for (const store of dueStores) {
      const { error: listingsErr } = await adminClient
        .from('listings')
        .delete()
        .eq('seller_id', store.id);

      if (listingsErr) {
        // Store stays soft-deleted and due, so the next run retries it.
        logSweepError(failures, `purge:listings store=${store.id}`, listingsErr);
        continue;
      }

      await adminClient.from('ad_campaigns').delete().eq('seller_id', store.id);

      const { error: sellerErr } = await adminClient
        .from('seller_profiles')
        .delete()
        .eq('id', store.id);

      if (sellerErr) {
        logSweepError(failures, `purge:storefront store=${store.id}`, sellerErr);
      } else {
        purgedStorefrontsCount += 1;
      }
    }
  } catch (err) {
    logSweepError(failures, 'purge', err);
  }

  return { purgedStorefrontsCount };
}

export async function syncAdCampaignStatuses(
  failures: string[] = []
): Promise<AdSyncResult> {
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return syncDemoAdCampaigns(Date.now());
  }

  let activatedCount = 0;
  let expiredCount = 0;
  let clearedTargetsCount = 0;

  try {
    const adminClient = createAdminClient();

    // 1. Activate scheduled campaigns whose starts_at has arrived and ends_at is still in the future
    const { data: dueToStart, error: dueStartError } = await adminClient
      .from('ad_campaigns')
      .select('id, target_type, seller_id, listing_id, starts_at, ends_at')
      .eq('status', 'scheduled')
      .lte('starts_at', nowIso)
      .gt('ends_at', nowIso);

    if (dueStartError) logSweepError(failures, 'ads:select-due-to-start', dueStartError);

    if (!dueStartError && dueToStart && dueToStart.length > 0) {
      for (const camp of dueToStart) {
        // Order matters for retries: feature the target FIRST, then mark the
        // campaign active. If we crash in between, the campaign is still
        // 'scheduled', so the next run picks it up again. Featuring twice is
        // harmless (idempotent); a campaign marked active whose target was never
        // featured would be a paid boost that silently never ran.
        let targetError: unknown = null;
        if (camp.target_type === 'listing' && camp.listing_id) {
          ({ error: targetError } = await adminClient
            .from('listings')
            .update({
              is_featured: true,
              featured_starts_at: camp.starts_at,
              featured_until: camp.ends_at,
              updated_at: nowIso,
            })
            .eq('id', camp.listing_id));
        } else {
          ({ error: targetError } = await adminClient
            .from('seller_profiles')
            .update({
              is_featured: true,
              featured_starts_at: camp.starts_at,
              featured_until: camp.ends_at,
              updated_at: nowIso,
            })
            .eq('id', camp.seller_id));
        }

        if (targetError) {
          logSweepError(failures, `ads:feature-target campaign=${camp.id}`, targetError);
          continue; // stays 'scheduled' -> retried next run
        }

        const { error: activateError } = await adminClient
          .from('ad_campaigns')
          .update({ status: 'active', updated_at: nowIso })
          .eq('id', camp.id);
        if (activateError) {
          logSweepError(failures, `ads:activate campaign=${camp.id}`, activateError);
          continue;
        }
        activatedCount += 1;
      }
    }

    // 2. Expire active (or scheduled) campaigns whose ends_at has passed
    const { data: dueToExpire, error: dueExpireError } = await adminClient
      .from('ad_campaigns')
      .select('id, target_type, seller_id, listing_id')
      .in('status', ['active', 'scheduled'])
      .lte('ends_at', nowIso);

    if (!dueExpireError && dueToExpire && dueToExpire.length > 0) {
      const expireIds = dueToExpire.map((c) => c.id);
      await adminClient
        .from('ad_campaigns')
        .update({ status: 'expired', updated_at: nowIso })
        .in('id', expireIds);

      expiredCount = expireIds.length;

      for (const camp of dueToExpire) {
        if (camp.target_type === 'listing' && camp.listing_id) {
          const { count } = await adminClient
            .from('ad_campaigns')
            .select('id', { count: 'exact', head: true })
            .eq('listing_id', camp.listing_id)
            .eq('status', 'active')
            .gt('ends_at', nowIso);

          if (!count || count === 0) {
            await adminClient
              .from('listings')
              .update({
                is_featured: false,
                featured_until: null,
                updated_at: nowIso,
              })
              .eq('id', camp.listing_id);
            clearedTargetsCount += 1;
          }
        } else {
          const { count } = await adminClient
            .from('ad_campaigns')
            .select('id', { count: 'exact', head: true })
            .eq('seller_id', camp.seller_id)
            .neq('target_type', 'listing')
            .eq('status', 'active')
            .gt('ends_at', nowIso);

          if (!count || count === 0) {
            await adminClient
              .from('seller_profiles')
              .update({
                is_featured: false,
                featured_until: null,
                updated_at: nowIso,
              })
              .eq('id', camp.seller_id);
            clearedTargetsCount += 1;
          }
        }
      }
    }

    // 3. Clean up any standalone manual featured boosts whose featured_until has passed
    const [clearedSellers, clearedListings] = await Promise.all([
      adminClient
        .from('seller_profiles')
        .update({ is_featured: false, featured_until: null, updated_at: nowIso })
        .eq('is_featured', true)
        .lte('featured_until', nowIso)
        .select('id'),
      adminClient
        .from('listings')
        .update({ is_featured: false, featured_until: null, updated_at: nowIso })
        .eq('is_featured', true)
        .lte('featured_until', nowIso)
        .select('id'),
    ]);

    clearedTargetsCount +=
      (clearedSellers.data?.length ?? 0) + (clearedListings.data?.length ?? 0);
  } catch (err) {
    logSweepError(failures, 'ads:sync', err);
  }

  return { activatedCount, expiredCount, clearedTargetsCount };
}

export async function executeListingExpirySweep(): Promise<ExpirySweepResult> {
  const nowIso = new Date().toISOString();
  // Per-run list (not module state): admin pages can run sweep steps at the
  // same time as the cron, and their failures must not mix.
  const failures: string[] = [];
  const [adSync, purgeSync] = await Promise.all([
    syncAdCampaignStatuses(failures),
    purgeExpiredDeletedStorefronts(failures),
  ]);

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      ok: true,
      method: 'offline',
      expiredCount: 0,
      needsConfirmationCount: 0,
      adsActivatedCount: adSync.activatedCount,
      adsExpiredCount: adSync.expiredCount,
      purgedStorefrontsCount: purgeSync.purgedStorefrontsCount,
      ranAt: nowIso,
      failures,
    };
  }

  const adminClient = createAdminClient();
  // Best-effort housekeeping; ignored if the phase 8 migration isn't applied yet.
  await adminClient.rpc('purge_stale_rate_limits').then(
    () => undefined,
    () => undefined
  );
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
      ok: failures.length === 0,
      method: 'database_rpc',
      expiredCount,
      needsConfirmationCount,
      adsActivatedCount: adSync.activatedCount,
      adsExpiredCount: adSync.expiredCount,
      purgedStorefrontsCount: purgeSync.purgedStorefrontsCount,
      ranAt:
        typeof record.executed_at === 'string' ? record.executed_at : nowIso,
      failures,
    };
  }

  // Programmatic fallback if RPC is not installed or fails. Log it: running on
  // the fallback for weeks usually means a migration was never applied.
  if (error) logSweepError(failures, 'rpc:process_listing_expiry_transitions', error);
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
    ok: failures.length === 0,
    method: 'programmatic_fallback',
    expiredCount: expiredRows?.length ?? 0,
    needsConfirmationCount: confirmRows?.length ?? 0,
    adsActivatedCount: adSync.activatedCount,
    adsExpiredCount: adSync.expiredCount,
    purgedStorefrontsCount: purgeSync.purgedStorefrontsCount,
    ranAt: nowIso,
    failures,
  };
}
