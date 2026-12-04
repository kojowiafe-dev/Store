import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/constants';
import { getCurrentViewer } from '@/lib/viewer';
import { getAdminDemoState, syncDemoAdCampaigns } from '@/lib/admin-demo-store';
import { computeAdProgress } from '@/lib/ad-lifecycle';

export interface AdminShellSummary {
  pendingSellersCount: number;
  activeAdsCount: number;
  pendingReportsCount: number;
  adminTeamCount: number;
  isLiveBackend: boolean;
  isSuperAdmin: boolean;
  adminEmail: string | null;
}

export function isLiveAdminBackend(): boolean {
  return isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function getAdminShellSummary(): Promise<AdminShellSummary> {
  const viewer = await getCurrentViewer();
  if (!viewer.isAdmin) {
    redirect('/admin/login?error=not_admin');
  }
  const isLiveBackend = isLiveAdminBackend();

  if (!isLiveBackend) {
    syncDemoAdCampaigns();
    const state = getAdminDemoState();
    const pendingSellersCount = state.sellers.filter(
      (s) => !s.is_approved && !s.deleted_at
    ).length;
    const pendingReportsCount = state.reports.filter((r) => r.status === 'pending').length;
    const activeAdsCount = state.campaigns.filter((c) => {
      const prog = computeAdProgress(c.starts_at, c.ends_at, c.status);
      return prog.effectiveStatus === 'active';
    }).length;

    return {
      pendingSellersCount,
      activeAdsCount,
      pendingReportsCount,
      adminTeamCount: state.admins.length,
      isLiveBackend: false,
      isSuperAdmin: viewer.isSuperAdmin,
      adminEmail: viewer.email,
    };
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
      isLiveBackend: true,
      isSuperAdmin: viewer.isSuperAdmin,
      adminEmail: viewer.email,
    };
  } catch {
    return {
      pendingSellersCount: 0,
      activeAdsCount: 0,
      pendingReportsCount: 0,
      adminTeamCount: 0,
      isLiveBackend: true,
      isSuperAdmin: viewer.isSuperAdmin,
      adminEmail: viewer.email,
    };
  }
}
