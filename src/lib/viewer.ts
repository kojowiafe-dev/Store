import { cache } from 'react';
import { createClient, createServerDbClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/constants';
import { getProfileAdminFlags } from '@/lib/admin-role';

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
    if (!isSupabaseConfigured()) {
      return GUEST_VIEWER;
    }

    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return GUEST_VIEWER;
    }

    const db = await createServerDbClient();

    const [adminFlags, sellerRes] = await Promise.all([
      getProfileAdminFlags(db, user.id),
      db
        .from('seller_profiles')
        .select('id, store_name, storefront_slug, is_approved')
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

    const isSuperAdmin = adminFlags.isSuperAdmin;
    const isAdmin = adminFlags.isAdmin || isSuperAdmin;

    return {
      isAuthenticated: true,
      userId: user.id,
      email: user.email ?? null,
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
