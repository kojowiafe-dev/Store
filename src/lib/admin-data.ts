import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/constants';
import { getCurrentViewer } from '@/lib/viewer';

export interface AdminShellSummary {
  pendingSellersCount: number;
  activeAdsCount: number;
  pendingReportsCount: number;
  adminTeamCount: number;
  isSuperAdmin: boolean;
  adminEmail: string | null;
}

export async function getAdminShellSummary(): Promise<AdminShellSummary> {
  const viewer = await getCurrentViewer();
  if (!viewer.isAdmin) {
    redirect('/admin/login?error=not_admin');
  }

  // Admin pages read with the service role. Fail loudly (error page) rather
  // than render an empty dashboard that looks like "no data".
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Admin portal requires SUPABASE_SERVICE_ROLE_KEY to be configured.');
  }

  try {
    const admin = createAdminClient();
    const nowIso = new Date().toISOString();

    const [pendingSellersRes, pendingReportsRes, activeAdsRes, adminCountRes] =
      await Promise.all([
        admin
          .from('seller_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('is_approved', false)
          .is('deleted_at', null),
        admin
          .from('reports')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
        admin
          .from('ad_campaigns')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'active')
          .gt('ends_at', nowIso),
        admin
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('is_admin', true),
      ]);

    return {
      pendingSellersCount: pendingSellersRes.count ?? 0,
      activeAdsCount: activeAdsRes.error ? 0 : (activeAdsRes.count ?? 0),
      pendingReportsCount: pendingReportsRes.count ?? 0,
      adminTeamCount: adminCountRes.count ?? 0,
      isSuperAdmin: viewer.isSuperAdmin,
      adminEmail: viewer.email,
    };
  } catch {
    return {
      pendingSellersCount: 0,
      activeAdsCount: 0,
      pendingReportsCount: 0,
      adminTeamCount: 0,
      isSuperAdmin: viewer.isSuperAdmin,
      adminEmail: viewer.email,
    };
  }
}
