import React from 'react';
import { CalendarClock, Coins, Megaphone, ShieldAlert, Undo2 } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary, isLiveAdminBackend } from '@/lib/admin-data';
import { getAdminDemoState, syncDemoAdCampaigns } from '@/lib/admin-demo-store';
import { syncAdCampaignStatuses } from '@/lib/cron-expiry';
import { isAdsEnabled } from '@/lib/platform-settings';
import { computeAdProgress } from '@/lib/ad-lifecycle';
import { AdminShell } from '@/components/admin/AdminShell';
import { RunExpirySweepButton } from '@/components/admin/AdminActionControls';
import { AdminAdsToggle } from '@/components/admin/AdminAdsToggle';
import {
  AdminAdsManager,
  type AdminAdCampaignRow,
  type AdminAdListingOption,
  type AdminAdSellerOption,
} from '@/components/admin/AdminAdsManager';
import type { AdCampaignStatus, AdTargetType } from '@/types/database.types';

export const dynamic = 'force-dynamic';

export default async function AdminAdsPage({
  searchParams,
}: {
  searchParams: Promise<{ seller?: string }>;
}) {
  const resolved = await searchParams;
  await syncAdCampaignStatuses();
  const [shell, adsEnabled] = await Promise.all([
    getAdminShellSummary(),
    isAdsEnabled(),
  ]);

  let campaigns: AdminAdCampaignRow[] = [];
  let sellers: AdminAdSellerOption[] = [];
  let listings: AdminAdListingOption[] = [];
  let migrationPending = false;

  if (isLiveAdminBackend()) {
    try {
      const admin = createAdminClient();
      const [campaignsRes, sellersRes, listingsRes, hallsRes] = await Promise.all([
        admin
          .from('ad_campaigns')
          .select(
            'id, package_id, package_name, target_type, seller_id, listing_id, hall_id, amount_ghs, payment_method, payment_reference, status, starts_at, ends_at, reverted_at, revert_reason, notes'
          )
          .order('created_at', { ascending: false })
          .limit(100),
        admin
          .from('seller_profiles')
          .select('id, user_id, store_name, storefront_slug, deleted_at')
          .order('store_name', { ascending: true })
          .limit(100),
        admin
          .from('listings')
          .select('id, seller_id, title, slug')
          .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(150),
        admin.from('halls').select('id, name'),
      ]);

      const rawSellerRows = (sellersRes.data ?? []) as unknown as Array<{
        id: string;
        user_id: string;
        store_name: string;
        storefront_slug: string;
        deleted_at?: string | null;
      }>;
      const sellerUserIds = Array.from(
        new Set(rawSellerRows.map((s) => s.user_id).filter((id): id is string => Boolean(id)))
      );
      const whatsappMap = new Map<string, string>();
      if (sellerUserIds.length > 0) {
        const { data: profileRows } = await admin
          .from('profiles')
          .select('id, whatsapp_number')
          .in('id', sellerUserIds);
        for (const p of profileRows ?? []) {
          whatsappMap.set(p.id, p.whatsapp_number);
        }
      }

      const rawSellers = rawSellerRows.map((s) => ({
        id: s.id,
        store_name: s.store_name,
        storefront_slug: s.storefront_slug,
        deleted_at: s.deleted_at ?? null,
        whatsapp_number: whatsappMap.get(s.user_id) ?? '',
      }));
      const rawListings = (listingsRes.data ?? []) as unknown as AdminAdListingOption[];
      const rawHalls = (hallsRes.data ?? []) as unknown as Array<{ id: string; name: string }>;

      sellers = rawSellers
        .filter((s) => !s.deleted_at)
        .map((s) => ({
          id: s.id,
          store_name: s.store_name,
          storefront_slug: s.storefront_slug,
        }));
      listings = rawListings;

      if (campaignsRes.error) {
        migrationPending = true;
      } else {
        const sellerMap = new Map(rawSellers.map((s) => [s.id, s]));
        const listingMap = new Map(rawListings.map((l) => [l.id, l]));
        const hallMap = new Map(rawHalls.map((h) => [h.id, h.name]));

        const rawCampaigns = (campaignsRes.data ?? []) as unknown as Array<{
          id: string;
          package_id: string;
          package_name: string;
          target_type: AdTargetType;
          seller_id: string;
          listing_id: string | null;
          hall_id: string | null;
          amount_ghs: number;
          payment_method: string;
          payment_reference: string | null;
          status: AdCampaignStatus;
          starts_at: string;
          ends_at: string;
          reverted_at: string | null;
          revert_reason: string | null;
          notes: string | null;
        }>;

        campaigns = rawCampaigns.map((c) => {
          const seller = sellerMap.get(c.seller_id);
          const listing = c.listing_id ? listingMap.get(c.listing_id) : undefined;
          return {
            id: c.id,
            package_id: c.package_id,
            package_name: c.package_name,
            target_type: c.target_type,
            seller_id: c.seller_id,
            seller_name: seller?.store_name ?? 'Storefront',
            storefront_slug: seller?.storefront_slug ?? '',
            seller_whatsapp: seller?.whatsapp_number ?? '',
            listing_id: c.listing_id,
            listing_title: listing?.title ?? null,
            listing_slug: listing?.slug ?? null,
            hall_name: c.hall_id ? (hallMap.get(c.hall_id) ?? null) : null,
            amount_ghs: Number(c.amount_ghs || 0),
            payment_method: c.payment_method,
            payment_reference: c.payment_reference,
            status: c.status,
            starts_at: c.starts_at,
            ends_at: c.ends_at,
            reverted_at: c.reverted_at,
            revert_reason: c.revert_reason,
            notes: c.notes,
          };
        });
      }
    } catch {
      migrationPending = true;
    }
  } else {
    syncDemoAdCampaigns();
    const state = getAdminDemoState();
    campaigns = state.campaigns.map((c) => ({
      id: c.id,
      package_id: c.package_id,
      package_name: c.package_name,
      target_type: c.target_type,
      seller_id: c.seller_id,
      seller_name: c.seller_name,
      storefront_slug: c.storefront_slug,
      seller_whatsapp: c.seller_whatsapp,
      listing_id: c.listing_id,
      listing_title: c.listing_title,
      listing_slug: c.listing_slug,
      hall_name: c.hall_name,
      amount_ghs: c.amount_ghs,
      payment_method: c.payment_method,
      payment_reference: c.payment_reference,
      status: c.status,
      starts_at: c.starts_at,
      ends_at: c.ends_at,
      reverted_at: c.reverted_at,
      revert_reason: c.revert_reason,
      notes: c.notes,
    }));
    sellers = state.sellers.map((s) => ({
      id: s.id,
      store_name: s.store_name,
      storefront_slug: s.storefront_slug,
    }));
    listings = state.listings
      .filter(
        (l) =>
          l.availability_status === 'AVAILABLE' ||
          l.availability_status === 'NEEDS_CONFIRMATION'
      )
      .map((l) => ({
        id: l.id,
        seller_id: l.seller_id,
        title: l.title,
        slug: l.slug,
      }));
  }

  let totalRevenueGhs = 0;
  let activeCount = 0;
  let scheduledCount = 0;
  let expiringSoonCount = 0;
  let revertedCount = 0;

  for (const camp of campaigns) {
    const prog = computeAdProgress(camp.starts_at, camp.ends_at, camp.status);
    if (prog.effectiveStatus !== 'reverted') {
      totalRevenueGhs += camp.amount_ghs;
    } else {
      revertedCount += 1;
    }
    if (prog.effectiveStatus === 'active') {
      activeCount += 1;
      if (prog.isExpiringSoon) expiringSoonCount += 1;
    } else if (prog.effectiveStatus === 'scheduled') {
      scheduledCount += 1;
    }
  }

  return (
    <AdminShell
      active="ads"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={activeCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isLiveBackend={shell.isLiveBackend}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      {/* Header */}
      <div className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-ink text-on-ink flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
              Ad Payments, Automation &amp; Reverts
            </h1>
            <p className="text-xs text-ink-subtle font-normal">
              Log seller MoMo payments, monitor exact start/end countdowns, and revert boosts anytime.
            </p>
          </div>
        </div>

        <RunExpirySweepButton />
      </div>

      {/* Global Enable / Disable Ads Switch */}
      <AdminAdsToggle initialEnabled={adsEnabled} />

      {migrationPending && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
          <strong className="font-semibold">Phase 4 Migration Needed:</strong> Run{' '}
          <code className="font-mono bg-amber-100/80 dark:bg-amber-400/15 px-1 py-0.5 rounded">
            supabase/migrations/20261126000001_phase4_admin_ads_halls.sql
          </code>{' '}
          in Supabase SQL Editor to store ad payments, automated schedules, and revert reasons.
        </div>
      )}

      {/* Revenue & Lifecycle KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 min-w-0">
        <div className="surface-card p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Confirmed Ad Revenue</span>
            <Coins className="w-3.5 h-3.5 text-accent" />
          </div>
          <p className="font-display text-2xl font-bold text-accent tabular-nums">
            GH₵{totalRevenueGhs.toFixed(0)}
          </p>
          <p className="text-[11px] text-ink-muted">Excludes reverted campaigns</p>
        </div>

        <div className="surface-card p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Active / Scheduled</span>
            <CalendarClock className="w-3.5 h-3.5 text-ink" />
          </div>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            {activeCount} / {scheduledCount}
          </p>
          <p className="text-[11px] text-ink-muted">Auto-activated on start time</p>
        </div>

        <div className="surface-card p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Expiring &lt; 24h</span>
            <ShieldAlert
              className={`w-3.5 h-3.5 ${
                expiringSoonCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-ink-subtle'
              }`}
            />
          </div>
          <p
            className={`font-display text-2xl font-bold tabular-nums ${
              expiringSoonCount > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-ink'
            }`}
          >
            {expiringSoonCount}
          </p>
          <p className="text-[11px] text-ink-muted">Ready for renewal outreach</p>
        </div>

        <div className="surface-card p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Reverted Ads</span>
            <Undo2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            {revertedCount}
          </p>
          <p className="text-[11px] text-ink-muted">Reversible with 1 click</p>
        </div>
      </div>

      <AdminAdsManager
        campaigns={campaigns}
        sellers={sellers}
        listings={listings}
        initialSellerId={resolved.seller}
      />
    </AdminShell>
  );
}
