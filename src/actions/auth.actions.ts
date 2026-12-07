'use server';

import { revalidatePath } from 'next/cache';
import { createClient, createServerDbClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  PILOT_HALL,
  getErrorMessage,
  isSupabaseConfigured,
  isUgStudentEmail,
} from '@/lib/constants';
import { FALLBACK_CATEGORIES } from '@/repositories/category.repository';
import {
  RATE_LIMITS,
  RATE_LIMIT_MESSAGE,
  consumeRateLimits,
  getClientIp,
} from '@/lib/rate-limit';
import { getSiteUrl } from '@/lib/site-url';
import { validateStrongPassword } from '@/lib/password-policy';
import { getProfileAdminFlags } from '@/lib/admin-role';
import { normalizeGhanaPhone } from '@/lib/utils';
import type { ActionResult } from '@/types/api.types';
import type { Database, StoreOperatingStatus } from '@/types/database.types';

const UG_UNIVERSITY_ID = '00000000-0000-0000-0000-000000000001';

export interface RegisterSellerInput {
  storeName: string;
  storefrontSlug: string;
  hallId?: string;
  whatsappNumber: string;
  email: string;
  password: string;
  storeDescription?: string;
}

export interface LoginSellerInput {
  email: string;
  password: string;
}

export interface CompleteStorefrontInput {
  storeName: string;
  storefrontSlug: string;
  hallId?: string;
  whatsappNumber: string;
  storeDescription?: string;
}

export interface ProvisionedSellerProfile {
  id: string;
  store_name: string;
  storefront_slug: string;
  is_approved: boolean;
  store_status?: StoreOperatingStatus;
  operating_hours_note?: string | null;
  primary_pickup_spot?: string | null;
  ug_student_verified?: boolean;
  deleted_at?: string | null;
  scheduled_purge_at?: string | null;
  halls: { name: string } | null;
}

type DbClient = Awaited<ReturnType<typeof createServerDbClient>>;

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

export async function ensurePilotReferenceData(
  db: DbClient
): Promise<{ error: string | null }> {
  const { error: uniError } = await db.from('universities').upsert(
    {
      id: UG_UNIVERSITY_ID,
      name: 'University of Ghana',
      slug: 'ug',
      city: 'Accra',
      country: 'GH',
      is_active: true,
    },
    // Insert only when missing: never overwrite admin edits (e.g. deactivation).
    { onConflict: 'id', ignoreDuplicates: true }
  );

  if (uniError) {
    return { error: uniError.message };
  }

  const { error: hallError } = await db.from('halls').upsert(
    {
      id: PILOT_HALL.id,
      university_id: UG_UNIVERSITY_ID,
      name: PILOT_HALL.name,
      slug: PILOT_HALL.slug,
      is_active: true,
    },
    { onConflict: 'id', ignoreDuplicates: true }
  );

  if (hallError) {
    return { error: hallError.message };
  }

  const { count } = await db
    .from('categories')
    .select('id', { count: 'exact', head: true });

  if (!count || count === 0) {
    const categoryRows = FALLBACK_CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      icon: c.icon,
      sort_order: c.sort_order,
      default_expiry_hours: c.default_expiry_hours,
      default_confirm_lead_hours: c.default_confirm_lead_hours,
      is_active: c.is_active,
    }));

    const { error: catError } = await db
      .from('categories')
      .upsert(categoryRows, { onConflict: 'slug' });

    if (catError) {
      return { error: catError.message };
    }
  }

  return { error: null };
}

async function saveProfileAndSellerStorefront(
  db: DbClient,
  params: {
    userId: string;
    email?: string;
    hallId?: string;
    storeName: string;
    storefrontSlug: string;
    whatsappNumber: string;
    storeDescription: string | null;
    allowSlugSuffixFallback?: boolean;
    /** Set only when this @st.ug.edu.gh inbox was just proven with a sign-up code. */
    ugVerifiedEmail?: string | null;
  }
): Promise<
  | { ok: true; seller: ProvisionedSellerProfile }
  | { ok: false; error: string }
> {
  const refCheck = await ensurePilotReferenceData(db);
  if (refCheck.error) {
    return { ok: false, error: `Database setup error: ${refCheck.error}` };
  }

  let targetHallId: string = PILOT_HALL.id;
  let targetHallName: string = PILOT_HALL.name;
  const requestedHallId = params.hallId?.trim();
  if (requestedHallId) {
    const { data: selectedHall } = await db
      .from('halls')
      .select('id, name')
      .eq('id', requestedHallId)
      .eq('is_active', true)
      .maybeSingle();

    if (!selectedHall) {
      return { ok: false, error: 'Please select a valid active campus hall.' };
    }

    targetHallId = selectedHall.id;
    targetHallName = selectedHall.name;
  }

  let finalSlug = params.storefrontSlug;
  const { data: slugTaken } = await db
    .from('seller_profiles')
    .select('id, user_id')
    .eq('storefront_slug', finalSlug)
    .maybeSingle();

  if (slugTaken && slugTaken.user_id !== params.userId) {
    if (params.allowSlugSuffixFallback) {
      finalSlug = `${finalSlug.slice(0, 44)}-${params.userId.slice(0, 4)}`;
    } else {
      return {
        ok: false,
        error: 'This store URL handle is already taken. Please choose another.',
      };
    }
  }

  const now = new Date().toISOString();

  const { error: profileError } = await db.from('profiles').upsert(
    {
      id: params.userId,
      display_name: params.storeName,
      whatsapp_number: params.whatsappNumber,
      is_active: true,
      updated_at: now,
    },
    { onConflict: 'id' }
  );

  if (profileError) {
    return {
      ok: false,
      error: `Failed to save user profile: ${profileError.message}`,
    };
  }

  const { data: ownSeller } = await db
    .from('seller_profiles')
    .select('id')
    .eq('user_id', params.userId)
    .maybeSingle();

  // The UG badge needs a proven @st.ug.edu.gh inbox: either the sign-up code
  // went to it (ugVerifiedEmail), or later via the dashboard code
  // (requestUgEmailCode / confirmUgEmailCode). The domain alone proves nothing.
  const ugStudentVerified = Boolean(params.ugVerifiedEmail);

  // Approval and verification are only set when the storefront is first created.
  // Updating an existing storefront must never re-approve a seller an admin has
  // suspended, nor override an admin's UG-verification decision.
  const sellerPayload: Database['public']['Tables']['seller_profiles']['Insert'] = ownSeller
    ? {
        user_id: params.userId,
        hall_id: targetHallId,
        store_name: params.storeName,
        storefront_slug: finalSlug,
        store_description: params.storeDescription,
        updated_at: now,
      }
    : {
        user_id: params.userId,
        hall_id: targetHallId,
        store_name: params.storeName,
        storefront_slug: finalSlug,
        store_description: params.storeDescription,
        ug_student_verified: ugStudentVerified,
        ug_verified_email: params.ugVerifiedEmail ?? null,
        is_approved: true,
        approved_at: now,
        updated_at: now,
      };

  let { data: savedSeller, error: sellerError } = ownSeller
    ? await db
        .from('seller_profiles')
        .update(sellerPayload)
        .eq('id', ownSeller.id)
        .select('id, store_name, storefront_slug, is_approved')
        .single()
    : await db
        .from('seller_profiles')
        .insert(sellerPayload)
        .select('id, store_name, storefront_slug, is_approved')
        .single();

  if (sellerError?.message?.includes('ug_student_verified')) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { ug_student_verified: _omit, ...legacyPayload } = sellerPayload;
    const fallbackResult = ownSeller
      ? await db
          .from('seller_profiles')
          .update(legacyPayload)
          .eq('id', ownSeller.id)
          .select('id, store_name, storefront_slug, is_approved')
          .single()
      : await db
          .from('seller_profiles')
          .insert(legacyPayload)
          .select('id, store_name, storefront_slug, is_approved')
          .single();
    savedSeller = fallbackResult.data;
    sellerError = fallbackResult.error;
  }

  if (sellerError || !savedSeller) {
    return {
      ok: false,
      error: `Failed to save storefront profile: ${sellerError?.message ?? 'Unknown error'}`,
    };
  }

  return {
    ok: true,
    seller: {
      id: savedSeller.id,
      store_name: savedSeller.store_name,
      storefront_slug: savedSeller.storefront_slug,
      is_approved: savedSeller.is_approved,
      store_status: 'OPEN_NOW',
      operating_hours_note: null,
      primary_pickup_spot: null,
      ug_student_verified: ugStudentVerified,
      halls: { name: targetHallName },
    },
  };
}

async function findAuthUserByEmail(
  adminClient: ReturnType<typeof createAdminClient>,
  email: string
) {
  const target = email.trim().toLowerCase();
  const perPage = 1000;

  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error || !data?.users?.length) return null;

    const found = data.users.find((u) => u.email?.toLowerCase() === target);
    if (found) return found;
    if (data.users.length < perPage) return null;
  }

  return null;
}

async function isLoginAllowed(kind: 'seller' | 'admin', email: string): Promise<boolean> {
  const ip = await getClientIp();
  return consumeRateLimits([
    { action: `${kind}-login-ip`, identifier: ip, rule: RATE_LIMITS.loginPerIp },
    { action: `${kind}-login-email`, identifier: email, rule: RATE_LIMITS.loginPerEmail },
  ]);
}

function isEmailNotConfirmedError(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'email_not_confirmed' ||
    Boolean(error.message?.toLowerCase().includes('email not confirmed'))
  );
}


/** True when the user holds an admin role. Admins run the platform, so they don't get a seller store. */
export async function isAdminUser(userId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const db = await createServerDbClient();
  const { data } = await db
    .from('profiles')
    .select('is_admin, is_super_admin')
    .eq('id', userId)
    .maybeSingle();
  return Boolean(data?.is_admin || data?.is_super_admin);
}

export async function ensureSellerProfileForAuthUser(authUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): Promise<ProvisionedSellerProfile | null> {
  if (!isSupabaseConfigured()) return null;

  const db = await createServerDbClient();
  const { data: existingSeller, error: existingErr } = await db
    .from('seller_profiles')
    .select(
      'id, store_name, storefront_slug, is_approved, store_status, operating_hours_note, primary_pickup_spot, ug_student_verified, deleted_at, scheduled_purge_at, halls(name)'
    )
    .eq('user_id', authUser.id)
    .maybeSingle();

  if (existingSeller) {
    return existingSeller as unknown as ProvisionedSellerProfile;
  }

  if (existingErr) {
    const { data: legacySeller } = await db
      .from('seller_profiles')
      .select('id, store_name, storefront_slug, is_approved, halls(name)')
      .eq('user_id', authUser.id)
      .maybeSingle();

    if (legacySeller) {
      return {
        ...(legacySeller as unknown as ProvisionedSellerProfile),
        store_status: 'OPEN_NOW',
        operating_hours_note: null,
        primary_pickup_spot: null,
        ug_student_verified: false,
      };
    }
  }

  // Never auto-create a store for an admin account: an admin-owned store would
  // pass the privileged-column guards (it could feature or approve itself).
  if (await isAdminUser(authUser.id)) {
    return null;
  }

  const meta = (authUser.user_metadata ?? {}) as {
    display_name?: unknown;
    whatsapp_number?: unknown;
    hall_id?: unknown;
  };
  const displayName =
    typeof meta.display_name === 'string' ? meta.display_name.trim() : '';

  if (displayName.length < 2) {
    return null;
  }

  const rawPhone =
    typeof meta.whatsapp_number === 'string' ? meta.whatsapp_number : '';
  const normalizedPhone = normalizeGhanaPhone(rawPhone);
  // No valid number on file: skip auto-provisioning and let the seller finish
  // storefront setup themselves, rather than publishing someone else's number.
  if (!/^\+233\d{9}$/.test(normalizedPhone)) {
    return null;
  }
  const safeWhatsapp = normalizedPhone;
  const metaHallId =
    typeof meta.hall_id === 'string' && /^[0-9a-f-]{36}$/i.test(meta.hall_id.trim())
      ? meta.hall_id.trim()
      : undefined;
  const baseSlug = sanitizeSlug(displayName) || 'campus-store';

  const result = await saveProfileAndSellerStorefront(db, {
    userId: authUser.id,
    email: authUser.email,
    hallId: metaHallId,
    storeName: displayName,
    storefrontSlug: baseSlug,
    whatsappNumber: safeWhatsapp,
    storeDescription: null,
    allowSlugSuffixFallback: true,
  });

  return result.ok ? result.seller : null;
}

// ---------------------------------------------------------------------------
// Seller sign-up, in two steps, so every new account proves its email:
//   1. startSellerRegistration: validate the form, then Supabase emails an
//      8-digit sign-up code (the "Confirm signup" template). No store yet.
//   2. completeSellerRegistration: the code confirms the account and signs the
//      seller in, then the store is created. If the email is @st.ug.edu.gh,
//      the code just proved that inbox, so the store is UG Student Verified.
// The form keeps its values between the steps and sends them again in step 2.
// ---------------------------------------------------------------------------

type CheckedRegistration = {
  storeName: string;
  storefrontSlug: string;
  whatsappNumber: string;
  email: string;
  password: string;
  storeDescription: string | null;
  hallId: string;
};

function checkRegistration(raw: RegisterSellerInput): { ok: true; v: CheckedRegistration } | { ok: false; error: string } {
  const storeName = raw.storeName.trim();
  const storefrontSlug = sanitizeSlug(raw.storefrontSlug);
  const whatsappNumber = normalizeGhanaPhone(raw.whatsappNumber);
  const email = raw.email.trim().toLowerCase();
  if (storeName.length < 2) return { ok: false, error: 'Store name must be at least 2 characters.' };
  if (storefrontSlug.length < 2) {
    return { ok: false, error: 'Store URL handle must contain at least 2 letters or numbers.' };
  }
  if (!/^\+233\d{9}$/.test(whatsappNumber)) {
    return { ok: false, error: 'Enter a valid Ghana WhatsApp number (e.g. +233501234567 or 0501234567).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
  const pwCheck = validateStrongPassword(raw.password);
  if (!pwCheck.valid) return { ok: false, error: pwCheck.error ?? 'Choose a stronger password.' };
  return {
    ok: true,
    v: {
      storeName,
      storefrontSlug,
      whatsappNumber,
      email,
      password: raw.password,
      storeDescription: raw.storeDescription?.trim() || null,
      hallId: raw.hallId?.trim() || PILOT_HALL.id,
    },
  };
}

/** Step 1: check the form and email an 8-digit sign-up code. */
export async function startSellerRegistration(
  rawInput: RegisterSellerInput
): Promise<ActionResult<{ sentTo: string; ugEmail: boolean }>> {
  try {
    if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return { success: false, error: 'Sign-up is not configured on this server.' };
    }
    const checked = checkRegistration(rawInput);
    if (!checked.ok) return { success: false, error: checked.error };
    const v = checked.v;

    const allowed = await consumeRateLimits([
      { action: 'register-ip', identifier: await getClientIp(), rule: RATE_LIMITS.registerPerIp },
      { action: 'signup-code-email', identifier: v.email, rule: RATE_LIMITS.signupCodePerEmail },
    ]);
    if (!allowed) return { success: false, error: RATE_LIMIT_MESSAGE };

    const admin = createAdminClient();
    const refCheck = await ensurePilotReferenceData(admin);
    if (refCheck.error) return { success: false, error: `Database setup error: ${refCheck.error}` };

    // Check the store link now, so it can't fail after the seller enters the code.
    const { data: slugTaken } = await admin
      .from('seller_profiles')
      .select('id')
      .eq('storefront_slug', v.storefrontSlug)
      .maybeSingle();
    if (slugTaken) return { success: false, error: 'That store link is taken. Try another one.' };

    const metadata = { display_name: v.storeName, whatsapp_number: v.whatsappNumber, hall_id: v.hallId };
    const supabase = await createClient();
    const existing = await findAuthUserByEmail(admin, v.email);

    if (existing?.email_confirmed_at) {
      // Never touch a confirmed account from the public form (account takeover).
      return { success: false, error: 'An account with this email already exists. Please sign in instead.' };
    }

    if (existing) {
      // An earlier sign-up that never entered its code: nobody has proven this
      // inbox yet, so take the new details and send a fresh code.
      await admin.auth.admin.updateUserById(existing.id, { password: v.password, user_metadata: metadata });
      const { error } = await supabase.auth.resend({ type: 'signup', email: v.email });
      if (error) return { success: false, error: getErrorMessage(error, 'Could not send the code right now.') };
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: v.email,
        password: v.password,
        options: { data: metadata },
      });
      if (error || !data.user) {
        return { success: false, error: getErrorMessage(error, 'Could not start sign-up right now.') };
      }
      if (data.session) {
        // Email confirmation is switched off in Supabase: refuse rather than
        // create unverified accounts (see supabase/config.toml).
        await supabase.auth.signOut();
        return { success: false, error: 'Sign-up email confirmation is switched off on the server.' };
      }
    }

    return { success: true, data: { sentTo: v.email, ugEmail: isUgStudentEmail(v.email) } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Could not start sign-up right now.') };
  }
}

/** Step 2: the code confirms the email; then the store is created. */
export async function completeSellerRegistration(
  rawInput: RegisterSellerInput,
  rawCode: string
): Promise<ActionResult<{ storefrontSlug: string; ugVerified: boolean }>> {
  try {
    if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return { success: false, error: 'Sign-up is not configured on this server.' };
    }
    const checked = checkRegistration(rawInput);
    if (!checked.ok) return { success: false, error: checked.error };
    const v = checked.v;
    const code = rawCode.replace(/\D/g, '');
    if (code.length < 6) return { success: false, error: 'Enter the code from the email.' };

    const allowed = await consumeRateLimits([
      { action: 'signup-verify-ip', identifier: await getClientIp(), rule: RATE_LIMITS.signupVerifyPerIp },
      { action: 'signup-verify-email', identifier: v.email, rule: RATE_LIMITS.signupVerifyPerEmail },
    ]);
    if (!allowed) return { success: false, error: RATE_LIMIT_MESSAGE };

    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ email: v.email, token: code, type: 'signup' });
    if (error || !data.user) {
      return { success: false, error: 'That code isn’t right or has expired. Check the latest email, or send a new code.' };
    }

    const admin = createAdminClient();
    // The code proved this inbox. A UG address gets the badge now, unless that
    // student email already verifies another store (one email, one store).
    let ugVerifiedEmail: string | null = null;
    if (isUgStudentEmail(v.email)) {
      const { data: taken } = await admin
        .from('seller_profiles')
        .select('id')
        .ilike('ug_verified_email', v.email)
        .maybeSingle();
      if (!taken) ugVerifiedEmail = v.email;
    }

    const saved = await saveProfileAndSellerStorefront(admin, {
      userId: data.user.id,
      email: v.email,
      hallId: v.hallId,
      storeName: v.storeName,
      storefrontSlug: v.storefrontSlug,
      whatsappNumber: v.whatsappNumber,
      storeDescription: v.storeDescription,
      allowSlugSuffixFallback: true,
      ugVerifiedEmail,
    });
    if (!saved.ok) return { success: false, error: saved.error };

    revalidatePath('/');
    revalidatePath('/seller');
    revalidatePath('/stores');
    revalidatePath('/admin/sellers');
    return { success: true, data: { storefrontSlug: saved.seller.storefront_slug, ugVerified: Boolean(ugVerifiedEmail) } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Could not finish sign-up right now.') };
  }
}

/** "Send a new code" on the sign-up code step. */
export async function resendSignupCode(rawEmail: string): Promise<ActionResult<{ sentTo: string }>> {
  try {
    const email = rawEmail.trim().toLowerCase();
    const allowed = await consumeRateLimits([
      { action: 'register-ip', identifier: await getClientIp(), rule: RATE_LIMITS.registerPerIp },
      { action: 'signup-code-email', identifier: email, rule: RATE_LIMITS.signupCodePerEmail },
    ]);
    if (!allowed) return { success: false, error: RATE_LIMIT_MESSAGE };
    const supabase = await createClient();
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    if (error) return { success: false, error: getErrorMessage(error, 'Could not send a new code right now.') };
    return { success: true, data: { sentTo: email } };
  } catch (err: unknown) {
    return { success: false, error: getErrorMessage(err, 'Could not send a new code right now.') };
  }
}

export async function loginSellerAccount(
  rawInput: LoginSellerInput
): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error:
          'Supabase is not configured. Check .env.local and restart the dev server.',
      };
    }

    const email = rawInput.email.trim().toLowerCase();
    const password = rawInput.password;

    if (!email || !password) {
      return { success: false, error: 'Please enter both your email and password.' };
    }

    if (!(await isLoginAllowed('seller', email))) {
      return { success: false, error: RATE_LIMIT_MESSAGE };
    }

    const supabase = await createClient();
    const { data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });


    if (signInError || !signInData.user) {
      if (isEmailNotConfirmedError(signInError)) {
        return {
          success: false,
          error:
            'Finish signing up first: on Start Selling, enter the code we emailed you (check your Junk folder too).',
        };
      }
      // Same message whether or not the email exists, so the form can't be used
      // to discover which emails are registered.
      return {
        success: false,
        error: 'Incorrect email or password. Please try again.',
      };
    }

    await ensureSellerProfileForAuthUser(signInData.user);

    revalidatePath('/seller');
    return { success: true, data: { redirectTo: '/seller' } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'An unexpected error occurred during sign in.'),
    };
  }
}

export async function loginAdminAccount(
  rawInput: LoginSellerInput
): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const email = rawInput.email.trim().toLowerCase();
    const password = rawInput.password;

    if (!email || !password) {
      return { success: false, error: 'Please enter both your admin email and password.' };
    }

    if (!(await isLoginAllowed('admin', email))) {
      return { success: false, error: RATE_LIMIT_MESSAGE };
    }

    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error: 'Admin authentication is unavailable because Supabase is not configured.',
      };
    }

    const supabase = await createClient();
    const { data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });


    if (signInError || !signInData.user) {
      return {
        success: false,
        error: 'Invalid email or password. Please verify your credentials.',
      };
    }

    const db = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createAdminClient()
      : await createServerDbClient();

    const { isAdmin: hasAdminAccess } = await getProfileAdminFlags(db, signInData.user.id);

    if (!hasAdminAccess) {
      return {
        success: false,
        error:
          'This account does not have administrator privileges yet. Ask a Super Admin to grant access.',
      };
    }

    revalidatePath('/admin');
    revalidatePath('/', 'layout');
    return { success: true, data: { redirectTo: '/admin' } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'An unexpected error occurred during admin sign in.'),
    };
  }
}

export async function logoutAdminAccount(): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      await supabase.auth.signOut().catch(() => {});
    }

    revalidatePath('/admin');
    revalidatePath('/', 'layout');
    return { success: true, data: { redirectTo: '/admin/login' } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to sign out of Admin Console.'),
    };
  }
}

export async function completeStorefrontSetup(
  rawInput: CompleteStorefrontInput
): Promise<ActionResult<{ storefrontSlug: string }>> {
  try {
    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error:
          'Supabase is not configured. Check .env.local and restart the dev server.',
      };
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'You must be signed in to complete setup.' };
    }

    const storeName = rawInput.storeName.trim();
    const storefrontSlug = sanitizeSlug(rawInput.storefrontSlug);
    const normalizedWhatsapp = normalizeGhanaPhone(rawInput.whatsappNumber);
    const storeDescription = rawInput.storeDescription?.trim() || null;

    if (storeName.length < 2) {
      return { success: false, error: 'Store name must be at least 2 characters.' };
    }

    if (storefrontSlug.length < 2) {
      return {
        success: false,
        error: 'Store URL handle must contain at least 2 letters or numbers.',
      };
    }

    if (!/^\+233\d{9}$/.test(normalizedWhatsapp)) {
      return {
        success: false,
        error:
          'Enter a valid Ghana WhatsApp number (e.g. +233501234567 or 0501234567).',
      };
    }

    const db = await createServerDbClient();
    const saved = await saveProfileAndSellerStorefront(db, {
      userId: user.id,
      email: user.email,
      hallId: rawInput.hallId,
      storeName,
      storefrontSlug,
      whatsappNumber: normalizedWhatsapp,
      storeDescription,
    });

    if (!saved.ok) {
      return { success: false, error: saved.error };
    }

    revalidatePath('/seller');
    revalidatePath('/');
    return {
      success: true,
      data: { storefrontSlug: saved.seller.storefront_slug },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to save storefront details.'),
    };
  }
}

/**
 * Finish a password reset with the one-time code from the "Reset Password"
 * email (Supabase `{{ .Token }}`). Works for sellers and admins alike.
 *
 * 1. verifyOtp(type 'recovery') proves the person controls the inbox and
 *    opens a short-lived recovery session.
 * 2. updateUser sets the new password inside that session.
 * 3. signOut('global') ends every other session, so anyone holding the old
 *    password (or an old cookie) is logged out too.
 */
export async function resetPasswordWithCode(input: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const email = input.email.trim().toLowerCase();
    const code = input.code.replace(/\s+/g, '');
    const newPassword = input.newPassword;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: 'Enter a valid email address.' };
    }
    if (!/^\d{6,10}$/.test(code)) {
      return { success: false, error: 'Enter the code from your email (numbers only).' };
    }
    const resetPwCheck = validateStrongPassword(newPassword);
    if (!resetPwCheck.valid) {
      return { success: false, error: resetPwCheck.error };
    }

    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error: 'Password reset requires a configured Supabase connection.',
      };
    }

    const allowed = await consumeRateLimits([
      {
        action: 'password-reset-verify-ip',
        identifier: await getClientIp(),
        rule: RATE_LIMITS.passwordResetVerifyPerIp,
      },
      {
        action: 'password-reset-verify-email',
        identifier: email,
        rule: RATE_LIMITS.passwordResetVerifyPerEmail,
      },
    ]);
    if (!allowed) {
      return { success: false, error: RATE_LIMIT_MESSAGE };
    }

    const supabase = await createClient();
    const { data: verified, error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'recovery',
    });

    if (verifyError || !verified.user) {
      // One message for wrong, expired and unknown-email cases, so the form
      // can't be used to discover which emails are registered.
      return {
        success: false,
        error: 'That code is invalid or has expired. Request a new code and try again.',
      };
    }

    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) {
      await supabase.auth.signOut();
      return {
        success: false,
        error: getErrorMessage(updateError, 'Unable to update your password. Request a new code.'),
      };
    }

    const isAdmin = await isAdminUser(verified.user.id);
    await supabase.auth.signOut({ scope: 'global' });

    return {
      success: true,
      data: { redirectTo: isAdmin ? '/admin/login' : '/seller/login' },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to reset password.'),
    };
  }
}

export async function requestPasswordReset(
  email: string
): Promise<ActionResult<{ sent: boolean }>> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'Enter a valid email address.' };
    }

    if (!isSupabaseConfigured()) {
      return {
        success: false,
        error: 'Password reset emails require a configured Supabase connection.',
      };
    }

    const resetAllowed = await consumeRateLimits([
      {
        action: 'password-reset-ip',
        identifier: await getClientIp(),
        rule: RATE_LIMITS.passwordResetPerIp,
      },
      {
        action: 'password-reset-email',
        identifier: cleanEmail,
        rule: RATE_LIMITS.passwordResetPerEmail,
      },
    ]);
    if (!resetAllowed) {
      return { success: false, error: RATE_LIMIT_MESSAGE };
    }

    const siteUrl = await getSiteUrl();

    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${siteUrl}/seller/reset-password`,
    });

    if (error) {
      return {
        success: false,
        error: getErrorMessage(error, 'Unable to send password reset email right now.'),
      };
    }

    return { success: true, data: { sent: true } };
  } catch (err: unknown) {
    return {
      success: false,
      error: getErrorMessage(err, 'Failed to send password reset link.'),
    };
  }
}
