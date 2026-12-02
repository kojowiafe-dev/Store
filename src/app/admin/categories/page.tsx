import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary, isLiveAdminBackend } from '@/lib/admin-data';
import { getAdminDemoState } from '@/lib/admin-demo-store';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  AdminCategoriesManager,
  type AdminCategoryRow,
} from '@/components/admin/AdminCategoriesManager';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  const shell = await getAdminShellSummary();

  if (!shell.isSuperAdmin) {
    return (
      <AdminShell
        active="categories"
        pendingSellersCount={shell.pendingSellersCount}
        activeAdsCount={shell.activeAdsCount}
        pendingReportsCount={shell.pendingReportsCount}
        adminTeamCount={shell.adminTeamCount}
        isLiveBackend={shell.isLiveBackend}
        isSuperAdmin={false}
        adminEmail={shell.adminEmail}
      >
        <div className="surface-card p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto" />
          <h1 className="font-display text-lg font-bold text-ink">
            Super Admin Access Required
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
            Only Super Admins can create, delete, or adjust category expiry timers.
          </p>
          <Link
            href="/admin"
            className="btn-primary inline-flex items-center justify-center px-5 py-2.5 rounded-full text-xs font-semibold"
          >
            Back to Overview
          </Link>
        </div>
      </AdminShell>
    );
  }

  let categories: AdminCategoryRow[] = [];

  if (isLiveAdminBackend()) {
    try {
      const admin = createAdminClient();
      const [catsRes, listingsRes] = await Promise.all([
        admin
          .from('categories')
          .select(
            'id, name, slug, icon, sort_order, default_expiry_hours, default_confirm_lead_hours, is_active'
          )
          .order('sort_order', { ascending: true }),
        admin.from('listings').select('id, category_id').is('deleted_at', null),
      ]);

      const countMap = new Map<string, number>();
      for (const row of listingsRes.data ?? []) {
        countMap.set(row.category_id, (countMap.get(row.category_id) ?? 0) + 1);
      }

      categories = (catsRes.data ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        icon: c.icon,
        sort_order: c.sort_order,
        default_expiry_hours: c.default_expiry_hours,
        default_confirm_lead_hours: c.default_confirm_lead_hours,
        is_active: c.is_active,
        listingsCount: countMap.get(c.id) ?? 0,
      }));
    } catch {
      categories = [];
    }
  } else {
    const state = getAdminDemoState();
    categories = [...state.categories]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        icon: c.icon,
        sort_order: c.sort_order,
        default_expiry_hours: c.default_expiry_hours,
        default_confirm_lead_hours: c.default_confirm_lead_hours,
        is_active: c.is_active,
        listingsCount: 0,
      }));
  }

  return (
    <AdminShell
      active="categories"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isLiveBackend={shell.isLiveBackend}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      <AdminCategoriesManager categories={categories} />
    </AdminShell>
  );
}
