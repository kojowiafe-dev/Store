import React from 'react';
import Link from 'next/link';
import {
  Building2,
  Clock,
  Flag,
  GraduationCap,
  Megaphone,
  MessageCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  UserCog,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary, isLiveAdminBackend } from '@/lib/admin-data';
import { getAdminDemoState, syncDemoAdCampaigns } from '@/lib/admin-demo-store';
import {
  purgeExpiredDeletedStorefronts,
  syncAdCampaignStatuses,
} from '@/lib/cron-expiry';
import { computeAdProgress, formatAdminDateTime } from '@/lib/ad-lifecycle';
import { isFeaturedActive, PILOT_HALL } from '@/lib/constants';
import { isAdsEnabled } from '@/lib/platform-settings';
import { formatPrice } from '@/lib/utils';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminAdsToggle } from '@/components/admin/AdminAdsToggle';
import {
  FeatureToggleButton,
  RunExpirySweepButton,
} from '@/components/admin/AdminActionControls';
import { StatusBadge } from '@/components/ui/Badge';
import type { AdCampaignStatus, ListingAvailabilityStatus } from '@/types/database.types';

export const dynamic = 'force-dynamic';

interface AdminStoreRow {
  id: string;
  store_name: string;
  storefront_slug: string;
  is_approved: boolean;
  ug_student_verified?: boolean;
  is_featured?: boolean;
  featured_until?: string | null;
}

interface AdminListingRow {
  id: string;
  slug: string;
  title: string;
  price: number | null;
  currency: string;
  availability_status: ListingAvailabilityStatus;
  is_featured?: boolean;
  featured_until?: string | null;
  seller_profiles: { store_name: string } | null;
}

interface OverviewCampaignRow {
  id: string;
  package_name: string;
  seller_name: string;
  storefront_slug: string;
  amount_ghs: number;
  status: AdCampaignStatus;
  starts_at: string;
  ends_at: string;
}

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const resolvedSearch = await searchParams;
  await Promise.all([syncAdCampaignStatuses(), purgeExpiredDeletedStorefronts()]);
  const [shell, adsEnabled] = await Promise.all([
    getAdminShellSummary(),
    isAdsEnabled(),
  ]);

  let availableCount = 0;
  let needsConfirmCount = 0;
  let expiredCount = 0;
  let contactTapsCount = 0;
  let approvedSellersCount = 0;
  let pendingSellersCount = shell.pendingSellersCount;
  let ugVerifiedCount = 0;
  let activeHallsCount = 1;
  let totalHallsCount = 1;
  let adRevenueGhs = 0;
  let scheduledAdsCount = 0;
  let storefronts: AdminStoreRow[] = [];
  let recentListings: AdminListingRow[] = [];
  let recentCampaigns: OverviewCampaignRow[] = [];
  let phase4MigrationPending = false;

  if (isLiveAdminBackend()) {
    try {
      const admin = createAdminClient();

      const [
        availableRes,
        confirmRes,
        expiredRes,
        tapsRes,
        approvedSellersRes,
        activeHallsRes,
        totalHallsRes,
        campaignsRes,
      ] = await Promise.all([
        admin
          .from('listings')
          .select('id', { count: 'exact', head: true })
          .eq('availability_status', 'AVAILABLE')
          .is('deleted_at', null),
        admin
          .from('listings')
          .select('id', { count: 'exact', head: true })
          .eq('availability_status', 'NEEDS_CONFIRMATION')
          .is('deleted_at', null),
        admin
          .from('listings')
          .select('id', { count: 'exact', head: true })
          .eq('availability_status', 'EXPIRED')
          .is('deleted_at', null),
        admin
          .from('listing_events')
          .select('id', { count: 'exact', head: true })
          .eq('event_type', 'contact_tapped'),
        admin
          .from('seller_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('is_approved', true)
          .is('deleted_at', null),
        admin
          .from('halls')
          .select('id', { count: 'exact', head: true })
          .eq('is_active', true),
        admin.from('halls').select('id', { count: 'exact', head: true }),
        admin
          .from('ad_campaigns')
          .select(
            'id, package_name, seller_id, amount_ghs, status, starts_at, ends_at, seller_profiles(store_name, storefront_slug)'
          )
          .order('created_at', { ascending: false })
          .limit(12),
      ]);

      availableCount = availableRes.count ?? 0;
      needsConfirmCount = confirmRes.count ?? 0;
      expiredCount = expiredRes.count ?? 0;
      contactTapsCount = tapsRes.count ?? 0;
      approvedSellersCount = approvedSellersRes.count ?? 0;
      activeHallsCount = activeHallsRes.count ?? 1;
      totalHallsCount = totalHallsRes.count ?? 1;

      if (campaignsRes.error) {
        phase4MigrationPending = true;
      } else {
        const rows = (campaignsRes.data ?? []) as unknown as Array<{
          id: string;
          package_name: string;
          amount_ghs: number;
          status: AdCampaignStatus;
          starts_at: string;
          ends_at: string;
          seller_profiles: { store_name: string; storefront_slug: string } | null;
        }>;
        adRevenueGhs = rows
          .filter((r) => r.status !== 'reverted')
          .reduce((sum, r) => sum + Number(r.amount_ghs || 0), 0);
        scheduledAdsCount = rows.filter((r) => r.status === 'scheduled').length;
        recentCampaigns = rows.slice(0, 5).map((r) => ({
          id: r.id,
          package_name: r.package_name,
          seller_name: r.seller_profiles?.store_name ?? 'Storefront',
          storefront_slug: r.seller_profiles?.storefront_slug ?? '',
          amount_ghs: Number(r.amount_ghs || 0),
          status: r.status,
          starts_at: r.starts_at,
          ends_at: r.ends_at,
        }));
      }

      const storeQuery = await admin
        .from('seller_profiles')
        .select(
          'id, store_name, storefront_slug, is_approved, ug_student_verified, is_featured, featured_until'
        )
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(10);

      if (storeQuery.error) {
        const legacyStores = await admin
          .from('seller_profiles')
          .select('id, store_name, storefront_slug, is_approved')
          .eq('is_approved', true)
          .order('created_at', { ascending: false })
          .limit(10);
        storefronts = (legacyStores.data ?? []) as unknown as AdminStoreRow[];
      } else {
        storefronts = (storeQuery.data ?? []) as unknown as AdminStoreRow[];
      }

      ugVerifiedCount = storefronts.filter((s) => Boolean(s.ug_student_verified)).length;

      const listingQuery = await admin
        .from('listings')
        .select(
          'id, slug, title, price, currency, availability_status, is_featured, featured_until, seller_profiles(store_name)'
        )
        .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(10);

      if (listingQuery.error) {
        const legacyListings = await admin
          .from('listings')
          .select(
            'id, slug, title, price, currency, availability_status, seller_profiles(store_name)'
          )
          .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(10);
        recentListings = (legacyListings.data ?? []) as unknown as AdminListingRow[];
      } else {
        recentListings = (listingQuery.data ?? []) as unknown as AdminListingRow[];
      }
    } catch {
      // Fallback safely to zeroed state
    }
  } else {
    syncDemoAdCampaigns();
    const state = getAdminDemoState();
    availableCount = state.listings.filter(
      (l) => !l.deleted_at && l.availability_status === 'AVAILABLE'
    ).length;
    needsConfirmCount = state.listings.filter(
      (l) => !l.deleted_at && l.availability_status === 'NEEDS_CONFIRMATION'
    ).length;
    expiredCount = state.listings.filter(
      (l) => !l.deleted_at && l.availability_status === 'EXPIRED'
    ).length;
    contactTapsCount = state.whatsappTaps;
    approvedSellersCount = state.sellers.filter((s) => !s.deleted_at && s.is_approved).length;
    pendingSellersCount = state.sellers.filter((s) => !s.deleted_at && !s.is_approved).length;
    ugVerifiedCount = state.sellers.filter((s) => !s.deleted_at && s.ug_student_verified).length;
    activeHallsCount = state.halls.filter((h) => h.is_active).length;
    totalHallsCount = state.halls.length;

    adRevenueGhs = state.campaigns
      .filter((c) => c.status !== 'reverted')
      .reduce((sum, c) => sum + c.amount_ghs, 0);
    scheduledAdsCount = state.campaigns.filter((c) => c.status === 'scheduled').length;

    storefronts = state.sellers
      .filter((s) => !s.deleted_at && s.is_approved)
      .map((s) => ({
        id: s.id,
        store_name: s.store_name,
        storefront_slug: s.storefront_slug,
        is_approved: s.is_approved,
        ug_student_verified: s.ug_student_verified,
        is_featured: s.is_featured,
        featured_until: s.featured_until,
      }));

    recentListings = state.listings
      .filter(
        (l) =>
          !l.deleted_at &&
          (l.availability_status === 'AVAILABLE' ||
            l.availability_status === 'NEEDS_CONFIRMATION')
      )
      .map((l) => ({
        id: l.id,
        slug: l.slug,
        title: l.title,
        price: l.price,
        currency: l.currency,
        availability_status: l.availability_status,
        is_featured: l.is_featured,
        featured_until: l.featured_until,
        seller_profiles: { store_name: l.store_name },
      }));

    recentCampaigns = state.campaigns.slice(0, 5).map((c) => ({
      id: c.id,
      package_name: c.package_name,
      seller_name: c.seller_name,
      storefront_slug: c.storefront_slug,
      amount_ghs: c.amount_ghs,
      status: c.status,
      starts_at: c.starts_at,
      ends_at: c.ends_at,
    }));
  }

  const totalMonitoredListings = availableCount + needsConfirmCount + expiredCount;
  const currencyPercent =
    totalMonitoredListings > 0
      ? Math.round((availableCount / totalMonitoredListings) * 100)
      : 100;
  const liveCount = availableCount + needsConfirmCount;
  const avgTapsPerLive = liveCount > 0 ? (contactTapsCount / liveCount).toFixed(1) : '0.0';

  return (
    <AdminShell
      active="overview"
      pendingSellersCount={pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isLiveBackend={shell.isLiveBackend}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      {resolvedSearch.error === 'super_admin_required' && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
          <strong className="font-semibold">Super Admin Access Required:</strong> Managing admin team accounts is restricted to Super Admins.
        </div>
      )}
      {/* Executive Header */}
      <div className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-ink text-on-ink flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
              Operations &amp; Revenue Overview
            </h1>
            <p className="text-xs text-ink-subtle font-normal truncate">
              {PILOT_HALL.name} &middot; {activeHallsCount}/{totalHallsCount} halls active &middot;{' '}
              {contactTapsCount} WhatsApp taps ({avgTapsPerLive}/live item)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/admin/ads"
            className="btn-green inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Ad</span>
          </Link>
          <Link
            href="/admin/halls"
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-ink transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 text-accent" />
            <span>Add Hall</span>
          </Link>
          {shell.isSuperAdmin && (
            <Link
              href="/admin/team"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-400/10 hover:bg-amber-100 dark:hover:bg-amber-400/15 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-400/25 transition-colors"
            >
              <UserCog className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
              <span>Add Admin</span>
            </Link>
          )}
          <RunExpirySweepButton />
        </div>
      </div>

      {/* Global Site-Wide Ads Switch */}
      <AdminAdsToggle initialEnabled={adsEnabled} />

      {phase4MigrationPending && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
          <strong className="font-semibold">Database Migration Pending:</strong> Run{' '}
          <code className="font-mono bg-amber-100/80 dark:bg-amber-400/15 px-1 py-0.5 rounded">
            supabase/migrations/20261126000001_phase4_admin_ads_halls.sql
          </code>{' '}
          in Supabase SQL Editor to enable tracked ad campaign billing, start/end automation, and reversion logs.
        </div>
      )}

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 min-w-0">
        <Link
          href="/admin/ads"
          className="surface-card p-4 space-y-1 hover:border-ink/30 hover:-translate-y-0.5 transition-all duration-200 min-w-0"
        >
          <div className="flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Ad Revenue</span>
            <Megaphone className="w-3.5 h-3.5 text-accent" />
          </div>
          <p className="font-display text-2xl font-bold text-accent tabular-nums">
            GH₵{adRevenueGhs.toFixed(0)}
          </p>
          <p className="text-[11px] text-ink-muted">
            {shell.activeAdsCount} active &middot; {scheduledAdsCount} scheduled
          </p>
        </Link>

        <Link
          href="/admin/sellers"
          className="surface-card p-4 space-y-1 hover:border-ink/30 hover:-translate-y-0.5 transition-all duration-200 min-w-0"
        >
          <div className="flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Hall Storefronts</span>
            <Store className="w-3.5 h-3.5 text-ink" />
          </div>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            {approvedSellersCount}
          </p>
          <p className="text-[11px] text-ink-muted">
            {pendingSellersCount} pending &middot; {ugVerifiedCount} UG verified
          </p>
        </Link>

        <Link
          href="/admin/listings"
          className="surface-card p-4 space-y-1 hover:border-ink/30 hover:-translate-y-0.5 transition-all duration-200 min-w-0"
        >
          <div className="flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Listing Currency</span>
            <Clock className="w-3.5 h-3.5 text-accent" />
          </div>
          <p className="font-display text-2xl font-bold text-ink tabular-nums">
            {currencyPercent}%
          </p>
          <p className="text-[11px] text-ink-muted">
            {availableCount} live &middot; {needsConfirmCount} confirm &middot; {expiredCount} exp
          </p>
        </Link>

        <Link
          href="/admin/reports"
          className="surface-card hover:border-ink/30 hover:-translate-y-0.5 p-4 space-y-1 transition-all duration-200 min-w-0"
        >
          <div className="flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Open Reports</span>
            <Flag
              className={`w-3.5 h-3.5 ${
                shell.pendingReportsCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-ink-subtle'
              }`}
            />
          </div>
          <p
            className={`font-display text-2xl font-bold tabular-nums ${
              shell.pendingReportsCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-ink'
            }`}
          >
            {shell.pendingReportsCount}
          </p>
          <p className="text-[11px] text-ink-muted">
            {shell.pendingReportsCount > 0 ? 'Review flagged items →' : 'Queue clean'}
          </p>
        </Link>
      </div>

      {/* Live & Scheduled Ad Campaigns Summary */}
      <section className="surface-card p-5 space-y-3.5">
        <div className="flex items-center justify-between border-b border-line pb-3 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="w-4 h-4 text-accent shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-ink">
                Paid Ad Campaigns &amp; Expiry Schedule
              </h2>
              <p className="text-[11px] text-ink-subtle">
                Automated start &amp; end tracking with instant admin revert
              </p>
            </div>
          </div>
          <Link
            href="/admin/ads"
            className="text-xs font-semibold text-accent hover:underline shrink-0"
          >
            Open Ads Console &rarr;
          </Link>
        </div>

        {recentCampaigns.length === 0 ? (
          <p className="text-xs text-ink-subtle py-5 text-center">
            No paid campaigns logged yet. Record your first seller ad payment in Ads &amp; Revenue.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {recentCampaigns.map((camp) => {
              const prog = computeAdProgress(camp.starts_at, camp.ends_at, camp.status);
              return (
                <div
                  key={camp.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {camp.seller_name}
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        &middot; {camp.package_name}
                      </span>
                      <span className="text-[11px] font-semibold text-accent bg-emerald-50 dark:bg-emerald-400/10 px-2 py-0.5 rounded-full tabular-nums">
                        GH₵{camp.amount_ghs.toFixed(0)}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-subtle">
                      {formatAdminDateTime(camp.starts_at)} &rarr;{' '}
                      {formatAdminDateTime(camp.ends_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full ${
                        prog.effectiveStatus === 'active'
                          ? prog.isExpiringSoon
                            ? 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-400/10 text-accent'
                          : prog.effectiveStatus === 'scheduled'
                            ? 'bg-blue-50 dark:bg-blue-400/10 text-blue-800 dark:text-blue-300'
                            : prog.effectiveStatus === 'reverted'
                              ? 'bg-rose-50 dark:bg-rose-400/10 text-rose-700 dark:text-rose-300'
                              : 'bg-canvas text-ink-muted'
                      }`}
                    >
                      {prog.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Featured Boost Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 min-w-0">
        <div className="surface-card p-5 space-y-3.5 min-w-0">
          <div className="flex items-center justify-between border-b border-line pb-3 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-ink">
                  Quick Storefront Spotlights
                </h2>
                <p className="text-[11px] text-ink-subtle">
                  1-click 7-day boost toggle (or track payment in Ads)
                </p>
              </div>
            </div>
            <Link
              href="/admin/sellers"
              className="text-[11px] font-semibold text-accent hover:underline shrink-0"
            >
              Sellers &rarr;
            </Link>
          </div>

          {storefronts.length === 0 ? (
            <p className="text-xs text-ink-subtle py-6 text-center">
              No approved storefronts found yet.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {storefronts.map((store) => {
                const featured = isFeaturedActive(store.is_featured, store.featured_until);
                return (
                  <div
                    key={store.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/store/${store.storefront_slug}`}
                          target="_blank"
                          className="text-xs font-medium text-ink hover:text-accent truncate"
                        >
                          {store.store_name}
                        </Link>
                        {store.ug_student_verified && (
                          <GraduationCap className="w-3.5 h-3.5 text-accent shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-ink-subtle font-mono truncate">
                        /store/{store.storefront_slug}
                      </p>
                    </div>

                    <FeatureToggleButton
                      targetType="storefront"
                      targetId={store.id}
                      isFeatured={featured}
                      durationDays={7}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="surface-card p-5 space-y-3.5 min-w-0">
          <div className="flex items-center justify-between border-b border-line pb-3 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MessageCircle className="w-4 h-4 text-accent shrink-0" />
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-ink">
                  Quick Product Boosts
                </h2>
                <p className="text-[11px] text-ink-subtle">
                  Pin active items to the top of discovery (3 days)
                </p>
              </div>
            </div>
            <Link
              href="/admin/listings"
              className="text-[11px] font-semibold text-accent hover:underline shrink-0"
            >
              Listings &rarr;
            </Link>
          </div>

          {recentListings.length === 0 ? (
            <p className="text-xs text-ink-subtle py-6 text-center">
              No active listings available to boost.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {recentListings.map((item) => {
                const featured = isFeaturedActive(item.is_featured, item.featured_until);
                return (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <Link
                        href={`/listings/${item.slug}`}
                        target="_blank"
                        className="text-xs font-medium text-ink hover:text-accent truncate block"
                      >
                        {item.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-subtle">
                        <span className="font-medium text-accent">
                          {formatPrice(item.price, item.currency, false)}
                        </span>
                        <span>&middot;</span>
                        <span className="truncate">
                          {item.seller_profiles?.store_name ?? 'Store'}
                        </span>
                        <StatusBadge status={item.availability_status} />
                      </div>
                    </div>

                    <FeatureToggleButton
                      targetType="listing"
                      targetId={item.id}
                      isFeatured={featured}
                      durationDays={3}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
