import { cache } from 'react';
import { cookies } from 'next/headers';
import { createClient, createServerDbClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/constants';
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/admin-session';

export interface ViewerContext {
  isAuthenticated: boolean;
  userId: string | null;
  email: string | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  seller: {
    id: string;
    store_name: string;
    storefront_slug: string;
    is_approved: boolean;
  } | null;
}

const GUEST_VIEWER: ViewerContext = {
  isAuthenticated: false,
  userId: null,
  email: null,
  isAdmin: false,
  isSuperAdmin: false,
  seller: null,
};

// Memoized per request: the root layout and pages both need the viewer, and
// without cache() each call repeats the Auth check and two profile queries.
export const getCurrentViewer = cache(async (): Promise<ViewerContext> => {
  try {
    const cookieStore = await cookies();
    const adminSession = await verifyAdminSessionToken(
      cookieStore.get(ADMIN_SESSION_COOKIE)?.value
    );

    if (!isSupabaseConfigured()) {
      return adminSession
        ? {
            isAuthenticated: false,
            userId: null,
            email: adminSession.email,
            isAdmin: true,
            isSuperAdmin: adminSession.role === 'super_admin',
            seller: null,
          }
        : GUEST_VIEWER;
    }

    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return adminSession
        ? {
            isAuthenticated: false,
            userId: null,
            email: adminSession.email,
            isAdmin: true,
            isSuperAdmin: adminSession.role === 'super_admin',
            seller: null,
          }
        : GUEST_VIEWER;
    }

    const db = await createServerDbClient();

    const [profileRes, sellerRes] = await Promise.all([
      db.from('profiles').select('is_admin, is_super_admin').eq('id', user.id).maybeSingle(),
      db
        .from('seller_profiles')
        .select('id, store_name, storefront_slug, is_approved')
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

    let dbIsAdmin = false;
    let dbIsSuperAdmin = false;

    if (profileRes.error) {
      const legacyProfile = await db
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .maybeSingle();
      dbIsAdmin = Boolean(legacyProfile.data?.is_admin);
    } else {
      dbIsSuperAdmin = Boolean(profileRes.data?.is_super_admin);
      dbIsAdmin = Boolean(profileRes.data?.is_admin) || dbIsSuperAdmin;
    }

    const isSuperAdmin = dbIsSuperAdmin || adminSession?.role === 'super_admin';
    const isAdmin = dbIsAdmin || isSuperAdmin || Boolean(adminSession);

    return {
      isAuthenticated: true,
      userId: user.id,
      email: user.email ?? adminSession?.email ?? null,
      isAdmin,
      isSuperAdmin,
      seller: sellerRes.data
        ? {
            id: sellerRes.data.id,
            store_name: sellerRes.data.store_name,
            storefront_slug: sellerRes.data.storefront_slug,
            is_approved: sellerRes.data.is_approved,
          }
        : null,
    };
  } catch {
    return GUEST_VIEWER;
  }
});
