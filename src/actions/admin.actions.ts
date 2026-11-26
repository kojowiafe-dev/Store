'use server';

import { revalidatePath } from 'next/cache';
import { createClient, createServerDbClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getErrorMessage, isSupabaseConfigured } from '@/lib/constants';
import { executeListingExpirySweep, type ExpirySweepResult } from '@/lib/cron-expiry';
import type { ActionResult } from '@/types/api.types';

async function verifyAdminUser(): Promise<
  { ok: true; userId: string } | { ok: false; error: string }
> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, error: 'Unauthorized.' };
  }

  const db = await createServerDbClient();
  const { data: profile } = await db
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  if (!profile?.is_admin) {
    return { ok: false, error: 'Administrator access required.' };
  }

  return { ok: true, userId: user.id };
}

export async function approveSeller(
  sellerProfileId: string
): Promise<ActionResult<{ approved: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const adminClient = createAdminClient();
    const now = new Date().toISOString();

    const { error: updateError } = await adminClient
      .from('seller_profiles')
      .update({
        is_approved: true,
        approved_at: now,
        approved_by: auth.userId,
        updated_at: now,
      })
      .eq('id', sellerProfileId);

    if (updateError) return { success: false, error: updateError.message };

    revalidatePath('/admin');
    revalidatePath('/admin/sellers');
    revalidatePath('/');

    return { success: true, data: { approved: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to approve seller.') };
  }
}

export async function takedownListing(
  listingId: string,
  reason: string
): Promise<ActionResult<{ removed: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const adminClient = createAdminClient();
    const now = new Date().toISOString();

    const { error: updateError } = await adminClient
      .from('listings')
      .update({
        availability_status: 'REMOVED',
        deleted_at: now,
        updated_at: now,
      })
      .eq('id', listingId);

    if (updateError) return { success: false, error: updateError.message };

    await Promise.all([
      adminClient
        .from('reports')
        .update({
          status: 'actioned',
          reviewed_by: auth.userId,
          reviewed_at: now,
        })
        .eq('listing_id', listingId)
        .eq('status', 'pending'),
      adminClient.from('listing_events').insert({
        listing_id: listingId,
        actor_id: auth.userId,
        event_type: 'admin_takedown',
        payload: { reason },
      }),
    ]);

    revalidatePath('/admin');
    revalidatePath('/admin/reports');
    revalidatePath('/');
    return { success: true, data: { removed: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to takedown listing.') };
  }
}

export async function dismissReport(
  reportId: string
): Promise<ActionResult<{ dismissed: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const adminClient = createAdminClient();
    const now = new Date().toISOString();

    const { error: updateError } = await adminClient
      .from('reports')
      .update({
        status: 'dismissed',
        reviewed_by: auth.userId,
        reviewed_at: now,
      })
      .eq('id', reportId);

    if (updateError) return { success: false, error: updateError.message };

    revalidatePath('/admin');
    revalidatePath('/admin/reports');
    return { success: true, data: { dismissed: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to dismiss report.') };
  }
}

export async function toggleFeaturedListing(
  listingId: string,
  featured: boolean,
  durationDays = 3
): Promise<ActionResult<{ is_featured: boolean; featured_until: string | null }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const adminClient = createAdminClient();
    const now = new Date();
    const featuredUntil = featured
      ? new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    const { error: updateError } = await adminClient
      .from('listings')
      .update({
        is_featured: featured,
        featured_until: featuredUntil,
        updated_at: now.toISOString(),
      })
      .eq('id', listingId);

    if (updateError) return { success: false, error: updateError.message };

    revalidatePath('/');
    revalidatePath('/admin');
    return {
      success: true,
      data: { is_featured: featured, featured_until: featuredUntil },
    };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to update featured listing.') };
  }
}

export async function toggleFeaturedStorefront(
  sellerProfileId: string,
  featured: boolean,
  durationDays = 7
): Promise<ActionResult<{ is_featured: boolean; featured_until: string | null }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const adminClient = createAdminClient();
    const now = new Date();
    const featuredUntil = featured
      ? new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    const { error: updateError } = await adminClient
      .from('seller_profiles')
      .update({
        is_featured: featured,
        featured_until: featuredUntil,
        updated_at: now.toISOString(),
      })
      .eq('id', sellerProfileId);

    if (updateError) return { success: false, error: updateError.message };

    revalidatePath('/');
    revalidatePath('/admin');
    return {
      success: true,
      data: { is_featured: featured, featured_until: featuredUntil },
    };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to update featured storefront.') };
  }
}

export async function runAdminExpirySweep(): Promise<ActionResult<ExpirySweepResult>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const result = await executeListingExpirySweep();
    revalidatePath('/admin');
    revalidatePath('/');
    return { success: true, data: result };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to run expiry sweep.') };
  }
}
