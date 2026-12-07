'use server';

import { revalidatePath } from 'next/cache';
import { createClient, createServerDbClient } from '@/lib/supabase/server';
import { ensurePilotReferenceData } from '@/actions/auth.actions';
import { getErrorMessage, isSupabaseConfigured, isUgStudentEmail } from '@/lib/constants';
import {
  ChangePasswordSchema,
  CreateSellerProfileSchema,
  UpdateSellerProfileSchema,
  UpdateStoreStatusSchema,
  type ChangePasswordInput,
  type CreateSellerProfileInput,
  type UpdateSellerProfileInput,
  type UpdateStoreStatusInput,
} from '@/schemas/seller.schema';
import { RATE_LIMITS, RATE_LIMIT_MESSAGE, consumeRateLimit } from '@/lib/rate-limit';
import { getSiteUrl } from '@/lib/site-url';
import type { ActionResult } from '@/types/api.types';
import type { Database, StoreOperatingStatus } from '@/types/database.types';
import { toUserFacingError } from '@/lib/db-errors';
import { createAdminClient } from '@/lib/supabase/admin';
import { isMailerConfigured, sendMail, ugCodeEmail } from '@/lib/mailer';
import {
  UG_CODE_MAX_ATTEMPTS,
  UG_CODE_TTL_MINUTES,
  generateUgCode,
  hashUgCode,
  normalizeUgEmail,
  pendingCodeState,
  ugCodeExpiry,
  ugCodeMatches,
} from '@/lib/ug-verification';

// Admin-deleted storefronts are frozen until restored or purged.
const STOREFRONT_REMOVED_MESSAGE =
  'This storefront has been removed by an administrator and can no longer be edited.';

export async function createSellerProfile(
  rawInput: CreateSellerProfileInput
): Promise<ActionResult<{ id: string; storefront_slug: string }>> {
  try {
    const parseResult = CreateSellerProfileSchema.safeParse(rawInput);
    if (!parseResult.success) {
      return {
        success: false,
        error: 'Validation failed.',
        fieldErrors: parseResult.error.flatten().fieldErrors,
      };
    }

    const input = parseResult.data;
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'You must be signed in to create a storefront.' };
    }

    const db = await createServerDbClient();
    await ensurePilotReferenceData(db);

    // Check if user already has a storefront
    const { data: existing } = await db
      .from('seller_profiles')
      .select('id, storefront_slug')
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing) {
      return {
        success: false,
        error: 'You already have an established storefront for this account.',
      };
    }

    // Check if slug is unique
    const { data: slugConflict } = await db
      .from('seller_profiles')
      .select('id')
      .eq('storefront_slug', input.storefront_slug)
      .maybeSingle();

    if (slugConflict) {
      return {
        success: false,
        error: 'This storefront URL is already taken. Please choose another.',
        fieldErrors: { storefront_slug: ['This handle is already registered.'] },
      };
    }

    // Upsert profiles table with display name and whatsapp number
    await db
      .from('profiles')
      .upsert(
        {
          id: user.id,
          display_name: input.store_name,
          whatsapp_number: input.whatsapp_number,
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

    // Insert seller profile
    const { data: seller, error: insertError } = await db
      .from('seller_profiles')
      .insert({
        user_id: user.id,
        hall_id: input.hall_id,
        store_name: input.store_name,
        storefront_slug: input.storefront_slug,
        store_description: input.store_description ?? null,
        storefront_image_url: input.storefront_image_url ?? null,
        ug_student_verified: false, // granted only via requestUgStudentVerification
        is_approved: true,
        approved_at: new Date().toISOString(),
      })
      .select('id, storefront_slug')
      .single();

    if (insertError || !seller) {
      return {
        success: false,
        error: toUserFacingError(
          'createSellerProfile',
          insertError,
          'Failed to initialize storefront profile.'
        ),
      };
    }

    revalidatePath('/seller');
    return {
      success: true,
      data: { id: seller.id, storefront_slug: seller.storefront_slug },
    };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'An unexpected error occurred.') };
  }
}

export async function updateSellerProfile(
  rawInput: UpdateSellerProfileInput
): Promise<ActionResult<{ updated: boolean; storefront_slug: string }>> {
  try {
    const parseResult = UpdateSellerProfileSchema.safeParse(rawInput);
    if (!parseResult.success) {
      return {
        success: false,
        error: 'Validation failed. Please check the highlighted fields.',
        fieldErrors: parseResult.error.flatten().fieldErrors,
      };
    }

    const input = parseResult.data;

    if (!isSupabaseConfigured()) {
      return {
        success: true,
        data: {
          updated: true,
          storefront_slug: input.storefront_slug ?? 'amas-kitchen',
        },
      };
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Unauthorized.' };
    }

    const db = await createServerDbClient();

    const { data: seller, error: sellerError } = await db
      .from('seller_profiles')
      .select('id, store_name, storefront_slug, hall_id, deleted_at')
      .eq('user_id', user.id)
      .single();

    if (sellerError || !seller) {
      return { success: false, error: 'Seller profile not found.' };
    }
    if (seller.deleted_at) {
      return { success: false, error: STOREFRONT_REMOVED_MESSAGE };
    }

    const nextSlug = input.storefront_slug ?? seller.storefront_slug;

    // Validate new storefront URL slug availability
    if (input.storefront_slug !== undefined && input.storefront_slug !== seller.storefront_slug) {
      const { data: slugConflict } = await db
        .from('seller_profiles')
        .select('id')
        .eq('storefront_slug', input.storefront_slug)
        .neq('id', seller.id)
        .maybeSingle();

      if (slugConflict) {
        return {
          success: false,
          error: 'This storefront URL handle is already taken. Choose another one.',
          fieldErrors: { storefront_slug: ['This store URL handle is already taken.'] },
        };
      }
    }

    // Validate target hall is active if changed
    if (input.hall_id !== undefined && input.hall_id !== seller.hall_id) {
      const { data: targetHall } = await db
        .from('halls')
        .select('id, is_active')
        .eq('id', input.hall_id)
        .maybeSingle();

      if (!targetHall || !targetHall.is_active) {
        return {
          success: false,
          error: 'Please select an active campus hall.',
          fieldErrors: { hall_id: ['Selected campus hall is unavailable.'] },
        };
      }
    }

    const nowIso = new Date().toISOString();

    const sellerUpdatePayload: Database['public']['Tables']['seller_profiles']['Update'] = {
      updated_at: nowIso,
    };

    if (input.store_name !== undefined) {
      sellerUpdatePayload.store_name = input.store_name;
    }
    if (input.storefront_slug !== undefined) {
      sellerUpdatePayload.storefront_slug = input.storefront_slug;
    }
    if (input.hall_id !== undefined) {
      sellerUpdatePayload.hall_id = input.hall_id;
    }
    if (input.store_description !== undefined) {
      sellerUpdatePayload.store_description = input.store_description || null;
    }
    if (input.storefront_image_url !== undefined) {
      sellerUpdatePayload.storefront_image_url = input.storefront_image_url || null;
    }
    if (input.store_status !== undefined) {
      sellerUpdatePayload.store_status = input.store_status;
    }
    if (input.operating_hours_note !== undefined) {
      sellerUpdatePayload.operating_hours_note = input.operating_hours_note || null;
    }
    if (input.primary_pickup_spot !== undefined) {
      sellerUpdatePayload.primary_pickup_spot = input.primary_pickup_spot || null;
    }

    if (Object.keys(sellerUpdatePayload).length > 1) {
      const { error: updateSellerError } = await db
        .from('seller_profiles')
        .update(sellerUpdatePayload)
        .eq('id', seller.id);

      if (updateSellerError) {
        const msg = updateSellerError.message;
        if (msg.toLowerCase().includes('seller_profiles_hall_store_name_unique')) {
          return {
            success: false,
            error: 'Another storefront in this hall already uses that store name.',
            fieldErrors: { store_name: ['Store name already exists in this hall.'] },
          };
        }
        return {
          success: false,
          error: toUserFacingError('updateSellerProfile', updateSellerError, 'Failed to save storefront.'),
        };
      }
    }

    const profileUpdatePayload: Database['public']['Tables']['profiles']['Update'] = {
      updated_at: nowIso,
    };

    if (input.display_name !== undefined) {
      profileUpdatePayload.display_name = input.display_name;
    }
    if (input.whatsapp_number !== undefined) {
      profileUpdatePayload.whatsapp_number = input.whatsapp_number;
    }
    if (input.bio !== undefined) {
      profileUpdatePayload.bio = input.bio || null;
    }
    if (input.avatar_url !== undefined) {
      profileUpdatePayload.avatar_url = input.avatar_url || null;
    }

    if (Object.keys(profileUpdatePayload).length > 1) {
      const { error: updateProfileError } = await db
        .from('profiles')
        .update(profileUpdatePayload)
        .eq('id', user.id);

      if (updateProfileError) {
        return {
          success: false,
          error: toUserFacingError('updateSellerProfile', updateProfileError, 'Failed to save profile.'),
        };
      }
    }

    revalidatePath('/');
    revalidatePath('/', 'layout');
    revalidatePath(`/store/${seller.storefront_slug}`);
    if (nextSlug !== seller.storefront_slug) {
      revalidatePath(`/store/${nextSlug}`);
    }
    revalidatePath('/seller');
    revalidatePath('/seller/profile');

    return {
      success: true,
      data: { updated: true, storefront_slug: nextSlug },
    };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'An unexpected error occurred.') };
  }
}

export async function changeSellerPassword(
  rawInput: ChangePasswordInput
): Promise<ActionResult<{ changed: boolean }>> {
  try {
    const parseResult = ChangePasswordSchema.safeParse(rawInput);
    if (!parseResult.success) {
      return {
        success: false,
        error: 'Please check your password fields.',
        fieldErrors: parseResult.error.flatten().fieldErrors,
      };
    }

    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error: 'Connect Supabase to update your account password.',
      };
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'You must be signed in to change your password.' };
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: parseResult.data.newPassword,
    });

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    return { success: true, data: { changed: true } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to update password.'),
    };
  }
}

export async function updateStoreOperatingStatus(
  rawInput: UpdateStoreStatusInput
): Promise<
  ActionResult<{
    store_status: StoreOperatingStatus;
    operating_hours_note: string | null;
    primary_pickup_spot: string | null;
  }>
> {
  try {
    const parseResult = UpdateStoreStatusSchema.safeParse(rawInput);
    if (!parseResult.success) {
      return {
        success: false,
        error: 'Invalid store status details.',
        fieldErrors: parseResult.error.flatten().fieldErrors,
      };
    }

    const input = parseResult.data;

    if (!isSupabaseConfigured()) {
      return {
        success: true,
        data: {
          store_status: input.store_status,
          operating_hours_note: input.operating_hours_note ?? null,
          primary_pickup_spot: input.primary_pickup_spot ?? null,
        },
      };
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Unauthorized.' };
    }

    const db = await createServerDbClient();
    const { data: seller, error: sellerError } = await db
      .from('seller_profiles')
      .select('id, storefront_slug, deleted_at')
      .eq('user_id', user.id)
      .single();

    if (sellerError || !seller) {
      return { success: false, error: 'Seller profile not found.' };
    }
    if (seller.deleted_at) {
      return { success: false, error: STOREFRONT_REMOVED_MESSAGE };
    }

    const updatePayload: {
      store_status: StoreOperatingStatus;
      operating_hours_note?: string | null;
      primary_pickup_spot?: string | null;
      updated_at: string;
    } = {
      store_status: input.store_status,
      updated_at: new Date().toISOString(),
    };

    if (input.operating_hours_note !== undefined) {
      updatePayload.operating_hours_note = input.operating_hours_note || null;
    }
    if (input.primary_pickup_spot !== undefined) {
      updatePayload.primary_pickup_spot = input.primary_pickup_spot || null;
    }

    const { error: updateError } = await db
      .from('seller_profiles')
      .update(updatePayload)
      .eq('id', seller.id);

    if (updateError) {
      return {
        success: false,
        error: toUserFacingError(
          'updateStoreOperatingStatus',
          updateError,
          'Failed to update store status.'
        ),
      };
    }

    revalidatePath('/');
    revalidatePath(`/store/${seller.storefront_slug}`);
    revalidatePath('/seller');
    revalidatePath('/seller/profile');

    return {
      success: true,
      data: {
        store_status: input.store_status,
        operating_hours_note: input.operating_hours_note ?? null,
        primary_pickup_spot: input.primary_pickup_spot ?? null,
      },
    };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Failed to update store status.') };
  }
}


/**
 * Emails a one-time sign-in link to the seller's @st.ug.edu.gh address. The
 * UG Verified badge is granted only when that link comes back through
 * /seller/verify-student/callback, which proves the seller controls the inbox.
 */
export async function requestUgStudentVerification(): Promise<ActionResult<{ sentTo: string }>> {
  try {
    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error: 'Student verification requires a configured Supabase connection.',
      };
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user?.email) {
      return { success: false, error: 'You must be signed in to verify your student email.' };
    }

    if (!isUgStudentEmail(user.email)) {
      return {
        success: false,
        error: 'Only accounts registered with an @st.ug.edu.gh student email can be verified.',
      };
    }

    const db = await createServerDbClient();
    const { data: seller } = await db
      .from('seller_profiles')
      .select('id, ug_student_verified')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!seller) {
      return { success: false, error: 'Set up your storefront before verifying your email.' };
    }
    if (seller.ug_student_verified) {
      return { success: false, error: 'Your storefront is already UG verified.' };
    }

    const allowed = await consumeRateLimit(
      'ug-verification-user',
      user.id,
      RATE_LIMITS.ugVerificationPerUser
    );
    if (!allowed) {
      return { success: false, error: RATE_LIMIT_MESSAGE };
    }

    const siteUrl = await getSiteUrl();
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: user.email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${siteUrl}/seller/verify-student/callback`,
      },
    });

    if (otpError) {
      return {
        success: false,
        error: getErrorMessage(otpError, 'Could not send the verification email right now.'),
      };
    }

    return { success: true, data: { sentTo: user.email } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Could not send the verification email right now.'),
    };
  }
}

// ---------------------------------------------------------------------------
// UG Student Verified by emailed code (for sellers whose login email is not a
// @st.ug.edu.gh address). See src/lib/ug-verification.ts and migration phase 15.
// ---------------------------------------------------------------------------

type UgSellerContext =
  | { ok: false; error: string }
  | {
      ok: true;
      user: { id: string };
      seller: { id: string; store_name: string; storefront_slug: string };
      admin: ReturnType<typeof createAdminClient>;
    };

async function currentSellerForUg(): Promise<UgSellerContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'You must be signed in to verify your student email.' };
  const admin = createAdminClient();
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id, store_name, storefront_slug, ug_student_verified')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!seller) return { ok: false, error: 'Set up your storefront before verifying your email.' };
  if (seller.ug_student_verified) return { ok: false, error: 'Your storefront is already UG verified.' };
  return { ok: true, user, seller, admin };
}

/** Step 1: email a 6-digit code to the student address the seller typed. */
export async function requestUgEmailCode(
  rawEmail: string
): Promise<ActionResult<{ sentTo: string }>> {
  try {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'UG verification is unavailable in demo mode.' };
    }
    const email = normalizeUgEmail(rawEmail);
    if (!email) {
      return { success: false, error: 'Enter your student email, ending in @st.ug.edu.gh.' };
    }
    if (!isMailerConfigured()) {
      return { success: false, error: 'Verification emails aren’t set up yet. Please try again later.' };
    }
    const ctx = await currentSellerForUg();
    if (!ctx.ok) return { success: false, error: ctx.error };
    const { user, seller, admin } = ctx;

    // One student email can verify one store.
    const { data: taken } = await admin
      .from('seller_profiles')
      .select('id')
      .ilike('ug_verified_email', email)
      .neq('id', seller.id)
      .maybeSingle();
    if (taken) {
      return { success: false, error: 'That student email already verifies another store.' };
    }

    const allowed = await consumeRateLimit('ug-verification-user', user.id, RATE_LIMITS.ugVerificationPerUser);
    if (!allowed) return { success: false, error: RATE_LIMIT_MESSAGE };

    const code = generateUgCode();
    const { error: saveError } = await admin.from('ug_email_verifications').upsert({
      seller_id: seller.id,
      email,
      code_hash: hashUgCode(code, seller.id),
      expires_at: ugCodeExpiry(),
      attempts: 0,
      created_at: new Date().toISOString(),
    });
    if (saveError) {
      return { success: false, error: toUserFacingError('requestUgEmailCode', saveError, 'Could not send the code right now.') };
    }

    await sendMail({ to: email, ...ugCodeEmail(code, seller.store_name, UG_CODE_TTL_MINUTES) });
    return { success: true, data: { sentTo: email } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Could not send the code right now.') };
  }
}

/** Step 2: check the code; on success the store gets the UG badge. */
export async function confirmUgEmailCode(
  rawCode: string
): Promise<ActionResult<{ email: string }>> {
  try {
    const ctx = await currentSellerForUg();
    if (!ctx.ok) return { success: false, error: ctx.error };
    const { seller, admin } = ctx;

    const { data: pending } = await admin
      .from('ug_email_verifications')
      .select('email, code_hash, expires_at, attempts')
      .eq('seller_id', seller.id)
      .maybeSingle();
    if (!pending) return { success: false, error: 'Request a code first.' };

    const state = pendingCodeState(pending);
    if (state === 'expired') return { success: false, error: 'That code has expired. Send a new one.' };
    if (state === 'locked') return { success: false, error: 'Too many wrong tries. Send a new code.' };

    if (!ugCodeMatches(rawCode, seller.id, pending.code_hash)) {
      await admin
        .from('ug_email_verifications')
        .update({ attempts: pending.attempts + 1 })
        .eq('seller_id', seller.id);
      const left = UG_CODE_MAX_ATTEMPTS - pending.attempts - 1;
      return {
        success: false,
        error: left > 0 ? `That code isn’t right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong tries. Send a new code.',
      };
    }

    const { error: verifyError } = await admin
      .from('seller_profiles')
      .update({
        ug_student_verified: true,
        ug_verified_email: pending.email,
        updated_at: new Date().toISOString(),
      })
      .eq('id', seller.id);
    if (verifyError) {
      // Unique index: someone verified this inbox for another store meanwhile.
      return { success: false, error: 'That student email already verifies another store.' };
    }
    await admin.from('ug_email_verifications').delete().eq('seller_id', seller.id);

    revalidatePath('/seller');
    revalidatePath(`/store/${seller.storefront_slug}`);
    revalidatePath('/stores');
    return { success: true, data: { email: pending.email } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Could not verify the code right now.') };
  }
}
