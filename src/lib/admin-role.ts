import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

export interface ProfileAdminFlags {
  isAdmin: boolean;
  isSuperAdmin: boolean;
}

/**
 * Resolves `is_admin` / `is_super_admin` for a given user from `public.profiles`.
 * Keeps the legacy `is_admin`-only fallback in a single place so middleware,
 * viewer hydration, and server actions never drift out of sync.
 */
export async function getProfileAdminFlags(
  db: SupabaseClient<Database>,
  userId: string
): Promise<ProfileAdminFlags> {
  const { data: profile, error } = await db
    .from('profiles')
    .select('is_admin, is_super_admin')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    const legacy = await db
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .maybeSingle();
    return {
      isAdmin: Boolean(legacy.data?.is_admin),
      isSuperAdmin: false,
    };
  }

  const isSuperAdmin = Boolean(profile?.is_super_admin);
  return {
    isAdmin: Boolean(profile?.is_admin) || isSuperAdmin,
    isSuperAdmin,
  };
}
