'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { createClient, createServerDbClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/admin-session';
import {
  createDemoHall,
  getAdminDemoState,
  recordDemoActivity,
  syncDemoAdCampaigns,
} from '@/lib/admin-demo-store';
import { sanitizeHallSlug, STOREFRONT_TRASH_RETENTION_DAYS } from '@/lib/ad-lifecycle';
import { getErrorMessage, isSupabaseConfigured, PILOT_HALL } from '@/lib/constants';
import { executeListingExpirySweep, type ExpirySweepResult } from '@/lib/cron-expiry';
import { setDemoAdsEnabled } from '@/lib/platform-settings';
import { validateStrongPassword } from '@/lib/password-policy';
import type { ActionResult } from '@/types/api.types';
import type { AdTargetType, AdminRole, Database } from '@/types/database.types';

const UG_UNIVERSITY_ID = '00000000-0000-0000-0000-000000000001';

function isLiveAdminBackendReady(): boolean {
  return isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function normalizeGhanaPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '').trim();
  if (/^0\d{9}$/.test(cleaned)) {
    return `+233${cleaned.slice(1)}`;
  }
  if (/^233\d{9}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  return cleaned;
}

function revalidateAllAdminAndPublic() {
  revalidatePath('/admin');
  revalidatePath('/admin/ads');
  revalidatePath('/admin/halls');
  revalidatePath('/admin/sellers');
  revalidatePath('/admin/listings');
  revalidatePath('/admin/reports');
  revalidatePath('/admin/team');
  revalidatePath('/admin/categories');
  revalidatePath('/admin/activity');
  revalidatePath('/');
}

async function verifyAdminUser(): Promise<
  | { ok: true; userId: string | null; email: string; isSuperAdmin: boolean }
  | { ok: false; error: string }
> {
  const cookieStore = await cookies();
  const interimSession = await verifyAdminSessionToken(
    cookieStore.get(ADMIN_SESSION_COOKIE)?.value
  );

  if (interimSession) {
    return {
      ok: true,
      userId: null,
      email: interimSession.email,
      isSuperAdmin: interimSession.role === 'super_admin',
    };
  }

  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Admin sign-in required.' };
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
  const { data: profile, error: profError } = await db
    .from('profiles')
    .select('is_admin, is_super_admin')
    .eq('id', user.id)
    .maybeSingle();

  let isAdmin = false;
  let isSuperAdmin = false;

  if (profError) {
    const legacy = await db
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle();
    isAdmin = Boolean(legacy.data?.is_admin);
  } else {
    isSuperAdmin = Boolean(profile?.is_super_admin);
    isAdmin = Boolean(profile?.is_admin) || isSuperAdmin;
  }

  if (!isAdmin) {
    return { ok: false, error: 'Administrator access required.' };
  }

  return {
    ok: true,
    userId: user.id,
    email: user.email ?? 'admin@campusstore.ug',
    isSuperAdmin,
  };
}

async function isProfileSuperAdmin(
  adminClient: ReturnType<typeof createAdminClient>,
  profileId: string
): Promise<boolean> {
  const { data, error } = await adminClient
    .from('profiles')
    .select('is_super_admin')
    .eq('id', profileId)
    .maybeSingle();
  // Older schemas without is_super_admin have no protected role to guard.
  if (error) return false;
  return Boolean(data?.is_super_admin);
}

async function verifySuperAdminUser() {
  const auth = await verifyAdminUser();
  if (!auth.ok) return auth;
  if (!auth.isSuperAdmin) {
    return {
      ok: false as const,
      error: 'Super Admin privileges are required to manage administrator accounts.',
    };
  }
  return auth;
}

export async function approveSeller(
  sellerProfileId: string
): Promise<ActionResult<{ approved: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const seller = state.sellers.find((s) => s.id === sellerProfileId);
      if (!seller) return { success: false, error: 'Storefront not found.' };
      seller.is_approved = true;
      revalidateAllAdminAndPublic();
      return { success: true, data: { approved: true } };
    }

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

    revalidateAllAdminAndPublic();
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

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const listing = state.listings.find((l) => l.id === listingId);
      if (!listing) return { success: false, error: 'Listing not found.' };
      listing.availability_status = 'REMOVED';
      listing.is_featured = false;
      listing.featured_until = null;
      state.reports.forEach((r) => {
        if (r.listing_id === listingId && r.status === 'pending') {
          r.status = 'actioned';
          r.reviewed_at = new Date().toISOString();
        }
      });
      revalidateAllAdminAndPublic();
      return { success: true, data: { removed: true } };
    }

    const adminClient = createAdminClient();
    const now = new Date().toISOString();

    const { error: updateError } = await adminClient
      .from('listings')
      .update({
        availability_status: 'REMOVED',
        is_featured: false,
        featured_until: null,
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
        event_type: 'removed',
        payload: { reason, source: 'admin_takedown' },
      }),
    ]);

    revalidateAllAdminAndPublic();
    return { success: true, data: { removed: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to takedown listing.') };
  }
}

export async function restoreListing(
  listingId: string
): Promise<ActionResult<{ restored: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const listing = state.listings.find((l) => l.id === listingId);
      if (!listing) return { success: false, error: 'Listing not found.' };
      listing.availability_status = 'AVAILABLE';
      revalidateAllAdminAndPublic();
      return { success: true, data: { restored: true } };
    }

    const adminClient = createAdminClient();
    const now = new Date().toISOString();

    const { error: updateError } = await adminClient
      .from('listings')
      .update({
        availability_status: 'AVAILABLE',
        deleted_at: null,
        updated_at: now,
      })
      .eq('id', listingId);

    if (updateError) return { success: false, error: updateError.message };

    await adminClient.from('listing_events').insert({
      listing_id: listingId,
      actor_id: auth.userId,
      event_type: 'reactivated',
      payload: { source: 'admin_restore' },
    });

    revalidateAllAdminAndPublic();
    return { success: true, data: { restored: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to restore listing.') };
  }
}

export async function setSellerApprovalStatus(
  sellerProfileId: string,
  approved: boolean
): Promise<ActionResult<{ approved: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const seller = state.sellers.find((s) => s.id === sellerProfileId);
      if (!seller) return { success: false, error: 'Storefront not found.' };
      seller.is_approved = approved;
      revalidateAllAdminAndPublic();
      return { success: true, data: { approved } };
    }

    const adminClient = createAdminClient();
    const now = new Date().toISOString();

    const { error: updateError } = await adminClient
      .from('seller_profiles')
      .update({
        is_approved: approved,
        approved_at: approved ? now : null,
        approved_by: approved ? auth.userId : null,
        updated_at: now,
      })
      .eq('id', sellerProfileId);

    if (updateError) return { success: false, error: updateError.message };

    revalidateAllAdminAndPublic();
    return { success: true, data: { approved } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to update storefront approval status.'),
    };
  }
}

export async function toggleSellerUgVerified(
  sellerProfileId: string,
  verified: boolean
): Promise<ActionResult<{ ug_student_verified: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const seller = state.sellers.find((s) => s.id === sellerProfileId);
      if (!seller) return { success: false, error: 'Storefront not found.' };
      seller.ug_student_verified = verified;
      revalidateAllAdminAndPublic();
      return { success: true, data: { ug_student_verified: verified } };
    }

    const adminClient = createAdminClient();
    const now = new Date().toISOString();

    const { error: updateError } = await adminClient
      .from('seller_profiles')
      .update({
        ug_student_verified: verified,
        updated_at: now,
      })
      .eq('id', sellerProfileId);

    if (updateError) return { success: false, error: updateError.message };

    revalidateAllAdminAndPublic();
    return { success: true, data: { ug_student_verified: verified } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to update UG student verification.'),
    };
  }
}

export async function dismissReport(
  reportId: string
): Promise<ActionResult<{ dismissed: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const report = state.reports.find((r) => r.id === reportId);
      if (!report) return { success: false, error: 'Report not found.' };
      report.status = 'dismissed';
      report.reviewed_at = new Date().toISOString();
      revalidateAllAdminAndPublic();
      return { success: true, data: { dismissed: true } };
    }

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

    revalidateAllAdminAndPublic();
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

    const now = new Date();
    const featuredUntil = featured
      ? new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const listing = state.listings.find((l) => l.id === listingId);
      if (!listing) return { success: false, error: 'Listing not found.' };
      listing.is_featured = featured;
      listing.featured_starts_at = featured ? now.toISOString() : null;
      listing.featured_until = featuredUntil;
      revalidateAllAdminAndPublic();
      return {
        success: true,
        data: { is_featured: featured, featured_until: featuredUntil },
      };
    }

    const adminClient = createAdminClient();
    const { error: updateError } = await adminClient
      .from('listings')
      .update({
        is_featured: featured,
        featured_until: featuredUntil,
        updated_at: now.toISOString(),
      })
      .eq('id', listingId);

    if (updateError) return { success: false, error: updateError.message };

    revalidateAllAdminAndPublic();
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

    const now = new Date();
    const featuredUntil = featured
      ? new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const seller = state.sellers.find((s) => s.id === sellerProfileId);
      if (!seller) return { success: false, error: 'Storefront not found.' };
      seller.is_featured = featured;
      seller.featured_starts_at = featured ? now.toISOString() : null;
      seller.featured_until = featuredUntil;
      revalidateAllAdminAndPublic();
      return {
        success: true,
        data: { is_featured: featured, featured_until: featuredUntil },
      };
    }

    const adminClient = createAdminClient();
    const { error: updateError } = await adminClient
      .from('seller_profiles')
      .update({
        is_featured: featured,
        featured_until: featuredUntil,
        updated_at: now.toISOString(),
      })
      .eq('id', sellerProfileId);

    if (updateError) return { success: false, error: updateError.message };

    revalidateAllAdminAndPublic();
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
    revalidateAllAdminAndPublic();
    return { success: true, data: result };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to run automation sweep.') };
  }
}

/* ============================================================================
 * Campus Halls Management Actions
 * ========================================================================== */

export async function createHall(input: {
  name: string;
  slug?: string;
  isActive?: boolean;
}): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const cleanName = input.name.trim();
    if (cleanName.length < 2) {
      return { success: false, error: 'Hall name must be at least 2 characters.' };
    }

    const cleanSlug = sanitizeHallSlug(input.slug?.trim() || cleanName);
    if (cleanSlug.length < 2) {
      return { success: false, error: 'Hall URL slug must contain at least 2 characters.' };
    }

    if (!isLiveAdminBackendReady()) {
      const created = createDemoHall({
        name: cleanName,
        slug: cleanSlug,
        isActive: input.isActive ?? true,
      });
      if (created.error || !created.hall) {
        return { success: false, error: created.error ?? 'Failed to add hall.' };
      }
      revalidateAllAdminAndPublic();
      return { success: true, data: { id: created.hall.id, slug: created.hall.slug } };
    }

    const adminClient = createAdminClient();

    await adminClient.from('universities').upsert(
      {
        id: UG_UNIVERSITY_ID,
        name: 'University of Ghana',
        slug: 'ug',
        city: 'Accra',
        country: 'GH',
        is_active: true,
      },
      { onConflict: 'id' }
    );

    const { data, error } = await adminClient
      .from('halls')
      .insert({
        university_id: UG_UNIVERSITY_ID,
        name: cleanName,
        slug: cleanSlug,
        is_active: input.isActive ?? true,
      })
      .select('id, slug')
      .single();

    if (error) {
      if (error.message.toLowerCase().includes('unique')) {
        return { success: false, error: `A hall with slug "${cleanSlug}" already exists.` };
      }
      return { success: false, error: error.message };
    }

    revalidateAllAdminAndPublic();
    return { success: true, data: { id: data.id, slug: data.slug } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to create campus hall.') };
  }
}

export async function toggleHallActiveStatus(
  hallId: string,
  isActive: boolean
): Promise<ActionResult<{ is_active: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const hall = state.halls.find((h) => h.id === hallId);
      if (!hall) return { success: false, error: 'Hall not found.' };
      hall.is_active = isActive;
      revalidateAllAdminAndPublic();
      return { success: true, data: { is_active: isActive } };
    }

    const adminClient = createAdminClient();
    const { error } = await adminClient
      .from('halls')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', hallId);

    if (error) return { success: false, error: error.message };

    revalidateAllAdminAndPublic();
    return { success: true, data: { is_active: isActive } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to update hall status.') };
  }
}

export async function deleteHall(
  hallId: string
): Promise<ActionResult<{ deleted: boolean }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (hallId === PILOT_HALL.id) {
      return {
        success: false,
        error: 'The primary Jean Nelson AKA Hall pilot cannot be deleted.',
      };
    }

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const hasSellers = state.sellers.some((s) => s.hall_id === hallId);
      if (hasSellers) {
        return {
          success: false,
          error: 'Pause this hall instead — it already has registered storefronts.',
        };
      }
      state.halls = state.halls.filter((h) => h.id !== hallId);
      revalidateAllAdminAndPublic();
      return { success: true, data: { deleted: true } };
    }

    const adminClient = createAdminClient();
    const { count } = await adminClient
      .from('seller_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('hall_id', hallId);

    if (count && count > 0) {
      return {
        success: false,
        error: 'This hall has existing storefronts. Pause it instead of deleting.',
      };
    }

    const { error } = await adminClient.from('halls').delete().eq('id', hallId);
    if (error) return { success: false, error: error.message };

    revalidateAllAdminAndPublic();
    return { success: true, data: { deleted: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to delete hall.') };
  }
}

/* ============================================================================
 * Paid Ad Campaigns & Automated Lifecycle Actions
 * ========================================================================== */

export interface CreateAdCampaignInput {
  packageId: string;
  packageName: string;
  targetType: AdTargetType;
  sellerId: string;
  listingId?: string | null;
  amountGhs: number;
  paymentMethod: string;
  paymentReference?: string;
  startsAtIso: string;
  durationDays: number;
  notes?: string;
}

export async function createAdCampaign(
  input: CreateAdCampaignInput
): Promise<ActionResult<{ id: string; status: 'scheduled' | 'active'; endsAt: string }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const durationDays = Math.min(90, Math.max(1, Math.round(input.durationDays)));
    const amountGhs = Math.max(0, Number(input.amountGhs) || 0);
    const parsedStartMs = Date.parse(input.startsAtIso);
    if (!Number.isFinite(parsedStartMs)) {
      return { success: false, error: 'Choose a valid ad start date and time.' };
    }

    if (input.targetType === 'listing' && !input.listingId) {
      return {
        success: false,
        error: 'Select a specific listing for a Featured Product Boost.',
      };
    }

    const nowMs = Date.now();
    const startsAtIso = new Date(parsedStartMs).toISOString();
    const endsAtIso = new Date(parsedStartMs + durationDays * 24 * 60 * 60 * 1000).toISOString();
    const status: 'scheduled' | 'active' =
      parsedStartMs > nowMs + 60_000 ? 'scheduled' : 'active';

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const seller = state.sellers.find((s) => s.id === input.sellerId);
      if (!seller) return { success: false, error: 'Selected seller storefront not found.' };

      const listing = input.listingId
        ? state.listings.find((l) => l.id === input.listingId)
        : undefined;

      const campaignId = `ad-${crypto.randomUUID()}`;
      state.campaigns.unshift({
        id: campaignId,
        package_id: input.packageId,
        package_name: input.packageName,
        target_type: input.targetType,
        seller_id: seller.id,
        seller_name: seller.store_name,
        storefront_slug: seller.storefront_slug,
        seller_whatsapp: seller.whatsapp_number,
        listing_id: listing?.id ?? null,
        listing_title: listing?.title ?? null,
        listing_slug: listing?.slug ?? null,
        hall_id: seller.hall_id,
        hall_name: seller.hall_name,
        amount_ghs: amountGhs,
        payment_method: input.paymentMethod.trim() || 'MTN MoMo',
        payment_reference: input.paymentReference?.trim() || null,
        status,
        starts_at: startsAtIso,
        ends_at: endsAtIso,
        reverted_at: null,
        revert_reason: null,
        notes: input.notes?.trim() || null,
        created_at: new Date(nowMs).toISOString(),
      });

      syncDemoAdCampaigns(nowMs);
      revalidateAllAdminAndPublic();
      return { success: true, data: { id: campaignId, status, endsAt: endsAtIso } };
    }

    const adminClient = createAdminClient();
    const nowIso = new Date(nowMs).toISOString();

    const { data: sellerRow } = await adminClient
      .from('seller_profiles')
      .select('id, hall_id')
      .eq('id', input.sellerId)
      .maybeSingle();

    if (!sellerRow) {
      return { success: false, error: 'Selected seller storefront not found.' };
    }

    // Activate immediate target featured flag when starting now
    if (status === 'active') {
      if (input.targetType === 'listing' && input.listingId) {
        await adminClient
          .from('listings')
          .update({
            is_featured: true,
            featured_until: endsAtIso,
            updated_at: nowIso,
          })
          .eq('id', input.listingId);
      } else {
        await adminClient
          .from('seller_profiles')
          .update({
            is_featured: true,
            featured_until: endsAtIso,
            updated_at: nowIso,
          })
          .eq('id', input.sellerId);
      }
    }

    const { data: inserted, error: insertError } = await adminClient
      .from('ad_campaigns')
      .insert({
        package_id: input.packageId,
        package_name: input.packageName,
        target_type: input.targetType,
        seller_id: input.sellerId,
        listing_id: input.targetType === 'listing' ? (input.listingId ?? null) : null,
        hall_id: sellerRow.hall_id,
        amount_ghs: amountGhs,
        payment_method: input.paymentMethod.trim() || 'MTN MoMo',
        payment_reference: input.paymentReference?.trim() || null,
        status,
        starts_at: startsAtIso,
        ends_at: endsAtIso,
        notes: input.notes?.trim() || null,
        created_by: auth.userId,
      })
      .select('id')
      .single();

    if (insertError) {
      return {
        success: false,
        error: `Run Phase 4 SQL migration (20261126000001_phase4_admin_ads_halls.sql) to save campaign logs: ${insertError.message}`,
      };
    }

    revalidateAllAdminAndPublic();
    return {
      success: true,
      data: { id: inserted.id, status, endsAt: endsAtIso },
    };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to record ad campaign.') };
  }
}

export async function revertAdCampaign(
  campaignId: string,
  reason?: string
): Promise<ActionResult<{ reverted: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const cleanReason = reason?.trim() || 'Reverted by admin';
    const nowIso = new Date().toISOString();

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const camp = state.campaigns.find((c) => c.id === campaignId);
      if (!camp) return { success: false, error: 'Ad campaign not found.' };
      camp.status = 'reverted';
      camp.reverted_at = nowIso;
      camp.revert_reason = cleanReason;

      // Clear target featured flag if no other active campaign covers it
      if (camp.target_type === 'listing' && camp.listing_id) {
        const listing = state.listings.find((l) => l.id === camp.listing_id);
        if (listing) {
          listing.is_featured = false;
          listing.featured_starts_at = null;
          listing.featured_until = null;
        }
      } else {
        const seller = state.sellers.find((s) => s.id === camp.seller_id);
        if (seller) {
          seller.is_featured = false;
          seller.featured_starts_at = null;
          seller.featured_until = null;
        }
      }

      syncDemoAdCampaigns();
      revalidateAllAdminAndPublic();
      return { success: true, data: { reverted: true } };
    }

    const adminClient = createAdminClient();
    const { data: camp, error: fetchError } = await adminClient
      .from('ad_campaigns')
      .select('id, target_type, seller_id, listing_id')
      .eq('id', campaignId)
      .maybeSingle();

    if (fetchError || !camp) {
      return { success: false, error: 'Ad campaign not found.' };
    }

    const { error: updateError } = await adminClient
      .from('ad_campaigns')
      .update({
        status: 'reverted',
        reverted_at: nowIso,
        revert_reason: cleanReason,
        updated_at: nowIso,
      })
      .eq('id', campaignId);

    if (updateError) return { success: false, error: updateError.message };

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
          .update({ is_featured: false, featured_until: null, updated_at: nowIso })
          .eq('id', camp.listing_id);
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
          .update({ is_featured: false, featured_until: null, updated_at: nowIso })
          .eq('id', camp.seller_id);
      }
    }

    revalidateAllAdminAndPublic();
    return { success: true, data: { reverted: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to revert ad campaign.') };
  }
}

export async function extendAdCampaign(
  campaignId: string,
  extraDays = 3
): Promise<ActionResult<{ endsAt: string }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const days = Math.min(60, Math.max(1, Math.round(extraDays)));
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const camp = state.campaigns.find((c) => c.id === campaignId);
      if (!camp) return { success: false, error: 'Ad campaign not found.' };
      const baseMs = Math.max(nowMs, Date.parse(camp.ends_at) || nowMs);
      const nextEndsIso = new Date(baseMs + days * 24 * 60 * 60 * 1000).toISOString();
      camp.ends_at = nextEndsIso;
      camp.reverted_at = null;
      camp.revert_reason = null;
      camp.status = Date.parse(camp.starts_at) > nowMs + 60_000 ? 'scheduled' : 'active';
      syncDemoAdCampaigns(nowMs);
      revalidateAllAdminAndPublic();
      return { success: true, data: { endsAt: nextEndsIso } };
    }

    const adminClient = createAdminClient();
    const { data: camp, error: fetchError } = await adminClient
      .from('ad_campaigns')
      .select('id, target_type, seller_id, listing_id, starts_at, ends_at')
      .eq('id', campaignId)
      .maybeSingle();

    if (fetchError || !camp) {
      return { success: false, error: 'Ad campaign not found.' };
    }

    const baseMs = Math.max(nowMs, Date.parse(camp.ends_at) || nowMs);
    const nextEndsIso = new Date(baseMs + days * 24 * 60 * 60 * 1000).toISOString();
    const nextStatus = Date.parse(camp.starts_at) > nowMs + 60_000 ? 'scheduled' : 'active';

    const { error: updateError } = await adminClient
      .from('ad_campaigns')
      .update({
        ends_at: nextEndsIso,
        status: nextStatus,
        reverted_at: null,
        revert_reason: null,
        updated_at: nowIso,
      })
      .eq('id', campaignId);

    if (updateError) return { success: false, error: updateError.message };

    if (nextStatus === 'active') {
      if (camp.target_type === 'listing' && camp.listing_id) {
        await adminClient
          .from('listings')
          .update({ is_featured: true, featured_until: nextEndsIso, updated_at: nowIso })
          .eq('id', camp.listing_id);
      } else {
        await adminClient
          .from('seller_profiles')
          .update({ is_featured: true, featured_until: nextEndsIso, updated_at: nowIso })
          .eq('id', camp.seller_id);
      }
    }

    revalidateAllAdminAndPublic();
    return { success: true, data: { endsAt: nextEndsIso } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to extend ad campaign.') };
  }
}

export async function reinstateAdCampaign(
  campaignId: string
): Promise<ActionResult<{ status: 'scheduled' | 'active' }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const camp = state.campaigns.find((c) => c.id === campaignId);
      if (!camp) return { success: false, error: 'Ad campaign not found.' };
      if (Date.parse(camp.ends_at) <= nowMs) {
        return {
          success: false,
          error: 'This campaign end date has already passed. Extend it instead.',
        };
      }
      const nextStatus = Date.parse(camp.starts_at) > nowMs + 60_000 ? 'scheduled' : 'active';
      camp.status = nextStatus;
      camp.reverted_at = null;
      camp.revert_reason = null;
      syncDemoAdCampaigns(nowMs);
      revalidateAllAdminAndPublic();
      return { success: true, data: { status: nextStatus } };
    }

    const adminClient = createAdminClient();
    const { data: camp, error: fetchError } = await adminClient
      .from('ad_campaigns')
      .select('id, target_type, seller_id, listing_id, starts_at, ends_at')
      .eq('id', campaignId)
      .maybeSingle();

    if (fetchError || !camp) {
      return { success: false, error: 'Ad campaign not found.' };
    }

    if (Date.parse(camp.ends_at) <= nowMs) {
      return {
        success: false,
        error: 'Campaign end date has already passed. Click Extend (+3d) to reactivate.',
      };
    }

    const nextStatus = Date.parse(camp.starts_at) > nowMs + 60_000 ? 'scheduled' : 'active';
    const { error: updateError } = await adminClient
      .from('ad_campaigns')
      .update({
        status: nextStatus,
        reverted_at: null,
        revert_reason: null,
        updated_at: nowIso,
      })
      .eq('id', campaignId);

    if (updateError) return { success: false, error: updateError.message };

    if (nextStatus === 'active') {
      if (camp.target_type === 'listing' && camp.listing_id) {
        await adminClient
          .from('listings')
          .update({ is_featured: true, featured_until: camp.ends_at, updated_at: nowIso })
          .eq('id', camp.listing_id);
      } else {
        await adminClient
          .from('seller_profiles')
          .update({ is_featured: true, featured_until: camp.ends_at, updated_at: nowIso })
          .eq('id', camp.seller_id);
      }
    }

    revalidateAllAdminAndPublic();
    return { success: true, data: { status: nextStatus } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to reinstate ad campaign.') };
  }
}

/* ============================================================================
 * Super Admin — Admin Team & Role Management Actions
 * ========================================================================== */

export interface AddAdminInput {
  email: string;
  displayName: string;
  whatsappNumber: string;
  password?: string;
  role: AdminRole;
}

export async function addAdminAccount(
  input: AddAdminInput
): Promise<
  ActionResult<{
    id: string;
    email: string;
    role: AdminRole;
    createdNewAuthUser: boolean;
  }>
> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (input.role === 'super_admin') {
      return {
        success: false,
        error:
          'Only one Super Admin is allowed. Additional administrators can only be added as Hall Admins.',
      };
    }

    const cleanEmail = input.email.trim().toLowerCase();
    const cleanName = input.displayName.trim();
    const cleanPhone = normalizeGhanaPhone(input.whatsappNumber);
    const role: AdminRole = 'admin';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'Enter a valid email address.' };
    }
    if (cleanName.length < 2 || cleanName.length > 60) {
      return { success: false, error: 'Full name must be between 2 and 60 characters.' };
    }
    if (!/^\+[1-9]\d{7,14}$/.test(cleanPhone)) {
      return {
        success: false,
        error: 'Enter a valid WhatsApp number (e.g. 0241234567 or +233241234567).',
      };
    }

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      if (state.admins.some((a) => a.email.trim().toLowerCase() === cleanEmail)) {
        return {
          success: false,
          error: `An administrator with "${cleanEmail}" already exists.`,
        };
      }
      const initialPassword = input.password ?? '';
      const demoPwCheck = validateStrongPassword(initialPassword);
      if (!demoPwCheck.valid) {
        return {
          success: false,
          error: demoPwCheck.error,
        };
      }

      const id = `admin-${crypto.randomUUID()}`;
      state.admins.push({
        id,
        email: cleanEmail,
        display_name: cleanName,
        whatsapp_number: cleanPhone,
        role,
        password: initialPassword,
        is_primary: false,
        created_at: new Date().toISOString(),
      });

      revalidateAllAdminAndPublic();
      return {
        success: true,
        data: { id, email: cleanEmail, role, createdNewAuthUser: true },
      };
    }

    const adminClient = createAdminClient();
    const nowIso = new Date().toISOString();

    let existingUser: { id: string; email?: string } | null = null;
    for (let page = 1; page <= 10; page += 1) {
      const { data, error } = await adminClient.auth.admin.listUsers({
        page,
        perPage: 200,
      });
      if (error || !data?.users?.length) break;
      const found = data.users.find(
        (u) => (u.email ?? '').trim().toLowerCase() === cleanEmail
      );
      if (found) {
        existingUser = found;
        break;
      }
      if (data.users.length < 200) break;
    }

    let userId: string;
    let createdNewAuthUser = false;

    if (existingUser) {
      if (await isProfileSuperAdmin(adminClient, existingUser.id)) {
        return {
          success: false,
          error: 'This email belongs to the Super Admin account and cannot be re-added as a Hall Admin.',
        };
      }
      userId = existingUser.id;
    } else {
      const newUserPassword = input.password ?? '';
      const adminPwCheck = validateStrongPassword(newUserPassword);
      if (!adminPwCheck.valid) {
        return {
          success: false,
          error: adminPwCheck.error,
        };
      }

      const { data: created, error: createError } =
        await adminClient.auth.admin.createUser({
          email: cleanEmail,
          password: newUserPassword,
          email_confirm: true,
          user_metadata: { display_name: cleanName },
        });

      if (createError || !created.user) {
        return {
          success: false,
          error: createError?.message ?? 'Failed to create auth account for admin.',
        };
      }

      userId = created.user.id;
      createdNewAuthUser = true;
    }

    const { error: upsertError } = await adminClient.from('profiles').upsert(
      {
        id: userId,
        display_name: cleanName,
        whatsapp_number: cleanPhone,
        is_admin: true,
        is_super_admin: false,
        is_active: true,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );

    if (upsertError) {
      if (upsertError.message.toLowerCase().includes('is_super_admin')) {
        const { error: legacyUpsertError } = await adminClient.from('profiles').upsert(
          {
            id: userId,
            display_name: cleanName,
            whatsapp_number: cleanPhone,
            is_admin: true,
            is_active: true,
            updated_at: nowIso,
          },
          { onConflict: 'id' }
        );
        if (legacyUpsertError) {
          return { success: false, error: legacyUpsertError.message };
        }
      } else {
        return { success: false, error: upsertError.message };
      }
    }

    revalidateAllAdminAndPublic();
    return {
      success: true,
      data: { id: userId, email: cleanEmail, role, createdNewAuthUser },
    };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to add administrator.') };
  }
}

export async function updateAdminRole(
  targetId: string,
  role: AdminRole
): Promise<ActionResult<{ role: AdminRole }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (role === 'super_admin') {
      return {
        success: false,
        error:
          'Only one Super Admin is allowed. Additional administrators must remain Hall Admins.',
      };
    }

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const member = state.admins.find((a) => a.id === targetId);
      if (!member) return { success: false, error: 'Administrator not found.' };
      if (member.is_primary || member.email.toLowerCase() === auth.email.toLowerCase()) {
        return {
          success: false,
          error: 'You cannot change the role of your own or primary Super Admin account.',
        };
      }
      member.role = role;
      revalidateAllAdminAndPublic();
      return { success: true, data: { role } };
    }

    if (auth.userId && auth.userId === targetId) {
      return { success: false, error: 'You cannot change your own Super Admin role.' };
    }

    const adminClient = createAdminClient();
    if (await isProfileSuperAdmin(adminClient, targetId)) {
      return { success: false, error: 'The Super Admin role cannot be changed here.' };
    }
    const { error: updateError } = await adminClient
      .from('profiles')
      .update({
        is_admin: true,
        is_super_admin: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetId);

    if (updateError) {
      return {
        success: false,
        error: updateError.message.includes('is_super_admin')
          ? 'Run Phase 5 migration (20261127000001_phase5_super_admin_roles.sql) to switch between Admin and Super Admin roles.'
          : updateError.message,
      };
    }

    revalidateAllAdminAndPublic();
    return { success: true, data: { role } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to update admin role.') };
  }
}

export async function revokeAdminAccess(
  targetId: string
): Promise<ActionResult<{ revoked: boolean }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const member = state.admins.find((a) => a.id === targetId);
      if (!member) return { success: false, error: 'Administrator not found.' };
      if (member.is_primary || member.email.toLowerCase() === auth.email.toLowerCase()) {
        return {
          success: false,
          error: 'You cannot revoke your own or primary Super Admin access.',
        };
      }
      state.admins = state.admins.filter((a) => a.id !== targetId);
      revalidateAllAdminAndPublic();
      return { success: true, data: { revoked: true } };
    }

    if (auth.userId && auth.userId === targetId) {
      return { success: false, error: 'You cannot revoke your own administrator access.' };
    }

    const adminClient = createAdminClient();
    if (await isProfileSuperAdmin(adminClient, targetId)) {
      return { success: false, error: 'Super Admin access cannot be revoked.' };
    }
    const nowIso = new Date().toISOString();
    const { error: updateError } = await adminClient
      .from('profiles')
      .update({
        is_admin: false,
        is_super_admin: false,
        updated_at: nowIso,
      })
      .eq('id', targetId);

    if (updateError) {
      if (updateError.message.includes('is_super_admin')) {
        const { error: legacyErr } = await adminClient
          .from('profiles')
          .update({ is_admin: false, updated_at: nowIso })
          .eq('id', targetId);
        if (legacyErr) return { success: false, error: legacyErr.message };
      } else {
        return { success: false, error: updateError.message };
      }
    }

    revalidateAllAdminAndPublic();
    return { success: true, data: { revoked: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to revoke admin access.') };
  }
}

/* ============================================================================
 * Super Admin — Storefront Deletion, Hall Reassignment & Listing Deletion
 * ========================================================================== */

export async function deleteSellerStorefront(
  sellerProfileId: string
): Promise<ActionResult<{ deletedStoreName: string; scheduledPurgeAt: string }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const purgeAtIso = new Date(
      nowMs + STOREFRONT_TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const target = state.sellers.find((s) => s.id === sellerProfileId);
      if (!target) return { success: false, error: 'Storefront not found.' };

      target.deleted_at = nowIso;
      target.scheduled_purge_at = purgeAtIso;
      target.is_approved = false;
      target.is_featured = false;
      target.featured_starts_at = null;
      target.featured_until = null;

      for (const l of state.listings) {
        if (l.seller_id === sellerProfileId && !l.deleted_at) {
          l.deleted_at = nowIso;
          l.is_featured = false;
          l.featured_starts_at = null;
          l.featured_until = null;
        }
      }

      for (const camp of state.campaigns) {
        if (
          camp.seller_id === sellerProfileId &&
          (camp.status === 'active' || camp.status === 'scheduled')
        ) {
          camp.status = 'reverted';
          camp.reverted_at = nowIso;
          camp.revert_reason = 'Storefront moved to 10-day trash';
        }
      }

      recordDemoActivity(
        'stores',
        'store_trashed',
        `Moved "${target.store_name}" to Deleted Storefronts (auto-purges in 10 days)`,
        auth.email
      );
      revalidateAllAdminAndPublic();
      revalidatePath(`/store/${target.storefront_slug}`);
      return {
        success: true,
        data: { deletedStoreName: target.store_name, scheduledPurgeAt: purgeAtIso },
      };
    }

    const adminClient = createAdminClient();
    const { data: seller, error: fetchError } = await adminClient
      .from('seller_profiles')
      .select('id, store_name, storefront_slug')
      .eq('id', sellerProfileId)
      .maybeSingle();

    if (fetchError || !seller) {
      return { success: false, error: 'Storefront not found.' };
    }

    // 1. Soft-delete storefront with 10-day purge timer
    const { error: softDeleteError } = await adminClient
      .from('seller_profiles')
      .update({
        deleted_at: nowIso,
        scheduled_purge_at: purgeAtIso,
        is_approved: false,
        is_featured: false,
        featured_until: null,
        updated_at: nowIso,
      })
      .eq('id', seller.id);

    if (softDeleteError) {
      return { success: false, error: softDeleteError.message };
    }

    // 2. Soft-hide live listings & pause/revert active campaigns
    await Promise.all([
      adminClient
        .from('listings')
        .update({
          deleted_at: nowIso,
          is_featured: false,
          featured_until: null,
          updated_at: nowIso,
        })
        .eq('seller_id', seller.id)
        .is('deleted_at', null),
      adminClient
        .from('ad_campaigns')
        .update({
          status: 'reverted',
          reverted_at: nowIso,
          revert_reason: 'Storefront moved to 10-day trash',
          updated_at: nowIso,
        })
        .eq('seller_id', seller.id)
        .in('status', ['active', 'scheduled']),
    ]);

    revalidateAllAdminAndPublic();
    revalidatePath(`/store/${seller.storefront_slug}`);
    return {
      success: true,
      data: { deletedStoreName: seller.store_name, scheduledPurgeAt: purgeAtIso },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to move storefront to trash.'),
    };
  }
}

export async function restoreSellerStorefront(
  sellerProfileId: string
): Promise<ActionResult<{ restoredStoreName: string }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const nowIso = new Date().toISOString();

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const target = state.sellers.find((s) => s.id === sellerProfileId);
      if (!target) return { success: false, error: 'Storefront not found.' };

      target.deleted_at = null;
      target.scheduled_purge_at = null;
      target.is_approved = true;

      for (const l of state.listings) {
        if (l.seller_id === sellerProfileId && l.availability_status !== 'REMOVED') {
          l.deleted_at = null;
        }
      }

      recordDemoActivity(
        'stores',
        'store_restored',
        `Restored storefront "${target.store_name}" from trash`,
        auth.email
      );
      revalidateAllAdminAndPublic();
      revalidatePath(`/store/${target.storefront_slug}`);
      return { success: true, data: { restoredStoreName: target.store_name } };
    }

    const adminClient = createAdminClient();
    const { data: seller, error: fetchError } = await adminClient
      .from('seller_profiles')
      .select('id, store_name, storefront_slug')
      .eq('id', sellerProfileId)
      .maybeSingle();

    if (fetchError || !seller) {
      return { success: false, error: 'Storefront not found.' };
    }

    const { error: restoreError } = await adminClient
      .from('seller_profiles')
      .update({
        deleted_at: null,
        scheduled_purge_at: null,
        is_approved: true,
        approved_at: nowIso,
        approved_by: auth.userId,
        updated_at: nowIso,
      })
      .eq('id', seller.id);

    if (restoreError) {
      return { success: false, error: restoreError.message };
    }

    // Restore storefront listings except those explicitly REMOVED by moderation
    await adminClient
      .from('listings')
      .update({ deleted_at: null, updated_at: nowIso })
      .eq('seller_id', seller.id)
      .neq('availability_status', 'REMOVED');

    revalidateAllAdminAndPublic();
    revalidatePath(`/store/${seller.storefront_slug}`);
    return { success: true, data: { restoredStoreName: seller.store_name } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to restore storefront.'),
    };
  }
}

export async function purgeSellerStorefrontNow(
  sellerProfileId: string
): Promise<ActionResult<{ purgedStoreName: string }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const target = state.sellers.find((s) => s.id === sellerProfileId);
      if (!target) return { success: false, error: 'Storefront not found.' };

      const removedListingIds = new Set(
        state.listings.filter((l) => l.seller_id === sellerProfileId).map((l) => l.id)
      );
      state.listings = state.listings.filter((l) => l.seller_id !== sellerProfileId);
      state.campaigns = state.campaigns.filter((c) => c.seller_id !== sellerProfileId);
      state.reports = state.reports.filter((r) => !removedListingIds.has(r.listing_id));
      state.sellers = state.sellers.filter((s) => s.id !== sellerProfileId);

      recordDemoActivity(
        'stores',
        'store_purged',
        `Permanently purged storefront "${target.store_name}" (${removedListingIds.size} listings removed)`,
        auth.email
      );
      revalidateAllAdminAndPublic();
      revalidatePath(`/store/${target.storefront_slug}`);
      return { success: true, data: { purgedStoreName: target.store_name } };
    }

    const adminClient = createAdminClient();
    const { data: seller, error: fetchError } = await adminClient
      .from('seller_profiles')
      .select('id, store_name, storefront_slug')
      .eq('id', sellerProfileId)
      .maybeSingle();

    if (fetchError || !seller) {
      return { success: false, error: 'Storefront not found.' };
    }

    const { error: deleteListingsError } = await adminClient
      .from('listings')
      .delete()
      .eq('seller_id', seller.id);

    if (deleteListingsError) {
      return {
        success: false,
        error: `Could not delete storefront listings: ${deleteListingsError.message}`,
      };
    }

    await adminClient.from('ad_campaigns').delete().eq('seller_id', seller.id);

    const { error: deleteSellerError } = await adminClient
      .from('seller_profiles')
      .delete()
      .eq('id', seller.id);

    if (deleteSellerError) {
      return { success: false, error: deleteSellerError.message };
    }

    revalidateAllAdminAndPublic();
    revalidatePath(`/store/${seller.storefront_slug}`);
    return { success: true, data: { purgedStoreName: seller.store_name } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to permanently purge storefront.'),
    };
  }
}

export async function reassignSellerHall(
  sellerProfileId: string,
  hallId: string
): Promise<ActionResult<{ hallName: string }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const seller = state.sellers.find((s) => s.id === sellerProfileId);
      const hall = state.halls.find((h) => h.id === hallId);
      if (!seller) return { success: false, error: 'Storefront not found.' };
      if (!hall) return { success: false, error: 'Target hall not found.' };

      seller.hall_id = hall.id;
      seller.hall_name = hall.name;
      recordDemoActivity(
        'stores',
        'hall_changed',
        `Moved "${seller.store_name}" to ${hall.name}`,
        auth.email
      );
      revalidateAllAdminAndPublic();
      return { success: true, data: { hallName: hall.name } };
    }

    const adminClient = createAdminClient();
    const { data: hall } = await adminClient
      .from('halls')
      .select('id, name')
      .eq('id', hallId)
      .maybeSingle();

    if (!hall) {
      return { success: false, error: 'Target hall not found.' };
    }

    const { error: updateError } = await adminClient
      .from('seller_profiles')
      .update({
        hall_id: hall.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', sellerProfileId);

    if (updateError) return { success: false, error: updateError.message };

    revalidateAllAdminAndPublic();
    return { success: true, data: { hallName: hall.name } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to reassign hall.') };
  }
}

export async function permanentlyDeleteListing(
  listingId: string
): Promise<ActionResult<{ deletedTitle: string }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const listing = state.listings.find((l) => l.id === listingId);
      if (!listing) return { success: false, error: 'Listing not found.' };

      state.listings = state.listings.filter((l) => l.id !== listingId);
      state.campaigns = state.campaigns.filter((c) => c.listing_id !== listingId);
      state.reports = state.reports.filter((r) => r.listing_id !== listingId);
      recordDemoActivity(
        'listings',
        'listing_deleted',
        `Permanently deleted listing "${listing.title}"`,
        auth.email
      );
      revalidateAllAdminAndPublic();
      return { success: true, data: { deletedTitle: listing.title } };
    }

    const adminClient = createAdminClient();
    const { data: listing } = await adminClient
      .from('listings')
      .select('id, title')
      .eq('id', listingId)
      .maybeSingle();

    if (!listing) return { success: false, error: 'Listing not found.' };

    const { error: deleteError } = await adminClient
      .from('listings')
      .delete()
      .eq('id', listingId);

    if (deleteError) return { success: false, error: deleteError.message };

    revalidateAllAdminAndPublic();
    return { success: true, data: { deletedTitle: listing.title } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to permanently delete listing.'),
    };
  }
}

/* ============================================================================
 * Super Admin — Categories & Expiry Timer Controls
 * ========================================================================== */

export async function createCategory(input: {
  name: string;
  slug?: string;
  icon?: string;
  sortOrder?: number;
  defaultExpiryHours?: number | null;
  defaultConfirmLeadHours?: number | null;
  isActive?: boolean;
}): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    const cleanName = input.name.trim();
    if (cleanName.length < 2) {
      return { success: false, error: 'Category name must be at least 2 characters.' };
    }

    const cleanSlug = sanitizeHallSlug(input.slug?.trim() || cleanName);
    if (cleanSlug.length < 2) {
      return { success: false, error: 'Category slug must contain at least 2 characters.' };
    }

    const expiryHours =
      input.defaultExpiryHours === null || input.defaultExpiryHours === undefined
        ? 168
        : Math.max(1, Math.round(input.defaultExpiryHours));
    const leadHours =
      input.defaultConfirmLeadHours === null || input.defaultConfirmLeadHours === undefined
        ? 24
        : Math.max(0, Math.round(input.defaultConfirmLeadHours));

    if (leadHours >= expiryHours) {
      return {
        success: false,
        error: 'Confirmation lead hours must be strictly less than default expiry hours.',
      };
    }

    const sortOrder = Number.isFinite(input.sortOrder) ? Math.round(input.sortOrder!) : 70;
    const isActive = input.isActive ?? true;

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      if (state.categories.some((c) => c.slug === cleanSlug)) {
        return { success: false, error: `Category slug "${cleanSlug}" already exists.` };
      }
      const id = `cat-${crypto.randomUUID()}`;
      state.categories.push({
        id,
        name: cleanName,
        slug: cleanSlug,
        icon: input.icon?.trim() || cleanSlug,
        sort_order: sortOrder,
        default_expiry_hours: expiryHours,
        default_confirm_lead_hours: leadHours,
        is_active: isActive,
      });
      recordDemoActivity('system', 'category_created', `Added category "${cleanName}"`, auth.email);
      revalidateAllAdminAndPublic();
      return { success: true, data: { id, slug: cleanSlug } };
    }

    const adminClient = createAdminClient();
    const { data, error } = await adminClient
      .from('categories')
      .insert({
        name: cleanName,
        slug: cleanSlug,
        icon: input.icon?.trim() || cleanSlug,
        sort_order: sortOrder,
        default_expiry_hours: expiryHours,
        default_confirm_lead_hours: leadHours,
        is_active: isActive,
      })
      .select('id, slug')
      .single();

    if (error) {
      if (error.message.toLowerCase().includes('unique')) {
        return { success: false, error: `Category slug "${cleanSlug}" already exists.` };
      }
      return { success: false, error: error.message };
    }

    revalidateAllAdminAndPublic();
    return { success: true, data: { id: data.id, slug: data.slug } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to create category.') };
  }
}

export async function updateCategory(
  categoryId: string,
  input: {
    name?: string;
    sortOrder?: number;
    defaultExpiryHours?: number;
    defaultConfirmLeadHours?: number;
    isActive?: boolean;
  }
): Promise<ActionResult<{ updated: boolean }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (
      input.defaultExpiryHours !== undefined &&
      input.defaultConfirmLeadHours !== undefined &&
      input.defaultConfirmLeadHours >= input.defaultExpiryHours
    ) {
      return {
        success: false,
        error: 'Confirmation lead hours must be less than expiry hours.',
      };
    }

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const cat = state.categories.find((c) => c.id === categoryId);
      if (!cat) return { success: false, error: 'Category not found.' };

      const nextExpiry = input.defaultExpiryHours ?? cat.default_expiry_hours ?? 168;
      const nextLead = input.defaultConfirmLeadHours ?? cat.default_confirm_lead_hours ?? 24;
      if (nextLead >= nextExpiry) {
        return {
          success: false,
          error: 'Confirmation lead hours must be less than expiry hours.',
        };
      }

      if (input.name !== undefined) cat.name = input.name.trim();
      if (input.sortOrder !== undefined) cat.sort_order = Math.round(input.sortOrder);
      cat.default_expiry_hours = nextExpiry;
      cat.default_confirm_lead_hours = nextLead;
      if (input.isActive !== undefined) cat.is_active = input.isActive;

      recordDemoActivity('system', 'category_updated', `Updated category "${cat.name}"`, auth.email);
      revalidateAllAdminAndPublic();
      return { success: true, data: { updated: true } };
    }

    const adminClient = createAdminClient();
    const updatePayload: Database['public']['Tables']['categories']['Update'] = {
      updated_at: new Date().toISOString(),
    };

    if (input.name !== undefined) updatePayload.name = input.name.trim();
    if (input.sortOrder !== undefined) updatePayload.sort_order = Math.round(input.sortOrder);
    if (input.defaultExpiryHours !== undefined) {
      updatePayload.default_expiry_hours = Math.max(1, Math.round(input.defaultExpiryHours));
    }
    if (input.defaultConfirmLeadHours !== undefined) {
      updatePayload.default_confirm_lead_hours = Math.max(
        0,
        Math.round(input.defaultConfirmLeadHours)
      );
    }
    if (input.isActive !== undefined) updatePayload.is_active = input.isActive;

    const { error } = await adminClient
      .from('categories')
      .update(updatePayload)
      .eq('id', categoryId);

    if (error) return { success: false, error: error.message };

    revalidateAllAdminAndPublic();
    return { success: true, data: { updated: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to update category.') };
  }
}

export async function deleteCategory(
  categoryId: string
): Promise<ActionResult<{ deleted: boolean }>> {
  try {
    const auth = await verifySuperAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      const state = getAdminDemoState();
      const cat = state.categories.find((c) => c.id === categoryId);
      if (!cat) return { success: false, error: 'Category not found.' };
      state.categories = state.categories.filter((c) => c.id !== categoryId);
      recordDemoActivity('system', 'category_deleted', `Deleted category "${cat.name}"`, auth.email);
      revalidateAllAdminAndPublic();
      return { success: true, data: { deleted: true } };
    }

    const adminClient = createAdminClient();
    const { count } = await adminClient
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', categoryId);

    if (count && count > 0) {
      return {
        success: false,
        error: 'Pause this category instead — it already has listings attached.',
      };
    }

    const { error } = await adminClient.from('categories').delete().eq('id', categoryId);
    if (error) return { success: false, error: error.message };

    revalidateAllAdminAndPublic();
    return { success: true, data: { deleted: true } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to delete category.') };
  }
}

export async function setPlatformAdsEnabled(
  enabled: boolean
): Promise<ActionResult<{ adsEnabled: boolean }>> {
  try {
    const auth = await verifyAdminUser();
    if (!auth.ok) return { success: false, error: auth.error };

    if (!isLiveAdminBackendReady()) {
      setDemoAdsEnabled(enabled);
      recordDemoActivity(
        'ads',
        enabled ? 'ads_enabled' : 'ads_disabled',
        enabled
          ? 'Enabled advertisements & featured promotions site-wide'
          : 'Disabled advertisements & featured promotions site-wide',
        auth.email
      );
      revalidateAllAdminAndPublic();
      revalidatePath('/', 'layout');
      revalidatePath('/stores');
      revalidatePath('/seller');
      revalidatePath('/seller/promote');
      return { success: true, data: { adsEnabled: enabled } };
    }

    const adminClient = createAdminClient();
    const { error } = await (
      adminClient as unknown as {
        from: (table: string) => {
          upsert: (
            row: {
              key: string;
              value: boolean;
              updated_at: string;
              updated_by: string | null;
            },
            opts: { onConflict: string }
          ) => Promise<{ error: { message: string } | null }>;
        };
      }
    )
      .from('platform_settings')
      .upsert(
        {
          key: 'ads_enabled',
          value: enabled,
          updated_at: new Date().toISOString(),
          updated_by: auth.userId ?? null,
        },
        { onConflict: 'key' }
      );

    if (error) {
      return { success: false, error: error.message };
    }

    revalidateAllAdminAndPublic();
    revalidatePath('/', 'layout');
    revalidatePath('/stores');
    revalidatePath('/seller');
    revalidatePath('/seller/promote');

    return { success: true, data: { adsEnabled: enabled } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to update advertisement visibility.'),
    };
  }
}
