import React from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary } from '@/lib/admin-data';
import { AdminPageHeader, AdminShell } from '@/components/admin/AdminShell';
import { AdminHallsManager, type AdminHallRow } from '@/components/admin/AdminHallsManager';

export const dynamic = 'force-dynamic';

export default async function AdminHallsPage() {
  const shell = await getAdminShellSummary();
  let halls: AdminHallRow[] = [];

  try {
    const admin = createAdminClient();
    const [hallsRes, sellersRes, listingsRes] = await Promise.all([
      admin
        .from('halls')
        .select('id, name, slug, is_active, created_at, universities(name)')
        .order('created_at', { ascending: true }),
      admin.from('seller_profiles').select('id, hall_id'),
      admin
        .from('listings')
        .select('id, seller_id')
        .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
        .is('deleted_at', null),
    ]);

    const rawHalls = (hallsRes.data ?? []) as unknown as Array<{
      id: string;
      name: string;
      slug: string;
      is_active: boolean;
      universities: { name: string } | null;
    }>;
    const rawSellers = (sellersRes.data ?? []) as unknown as Array<{
      id: string;
      hall_id: string;
    }>;
    const rawListings = (listingsRes.data ?? []) as unknown as Array<{
      id: string;
      seller_id: string;
    }>;

    const sellerHallMap = new Map(rawSellers.map((s) => [s.id, s.hall_id]));
    const storefrontCounts = new Map<string, number>();
    const listingCounts = new Map<string, number>();

    for (const seller of rawSellers) {
      storefrontCounts.set(seller.hall_id, (storefrontCounts.get(seller.hall_id) ?? 0) + 1);
    }
    for (const listing of rawListings) {
      const hallId = sellerHallMap.get(listing.seller_id);
      if (hallId) {
        listingCounts.set(hallId, (listingCounts.get(hallId) ?? 0) + 1);
      }
    }

    halls = rawHalls.map((h) => ({
      id: h.id,
      name: h.name,
      slug: h.slug,
      university_name: h.universities?.name ?? 'University of Ghana',
      is_active: h.is_active,
      storefrontsCount: storefrontCounts.get(h.id) ?? 0,
      listingsCount: listingCounts.get(h.id) ?? 0,
    }));
  } catch {
    halls = [];
  }

  return (
    <AdminShell
      active="halls"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      <AdminPageHeader
        title="Halls"
        description="Halls where students can open a store."
      />

      <AdminHallsManager halls={halls} />
    </AdminShell>
  );
}
