import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Store,
  MessageCircle,
  Flag,
  Clock,
  Sparkles,
  GraduationCap,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { isFeaturedActive, isSupabaseConfigured, PILOT_HALL } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import { AdminNav } from '@/components/admin/AdminNav';
import {
  FeatureToggleButton,
  RunExpirySweepButton,
} from '@/components/admin/AdminActionControls';
import { StatusBadge } from '@/components/ui/Badge';
import type { ListingAvailabilityStatus } from '@/types/database.types';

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

export default async function AdminOverviewPage() {
  let availableCount = 0;
  let needsConfirmCount = 0;
  let expiredCount = 0;
  let contactTapsCount = 0;
  let approvedSellersCount = 0;
  let pendingSellersCount = 0;
  let ugVerifiedCount = 0;
  let pendingReportsCount = 0;
  let storefronts: AdminStoreRow[] = [];
  let recentListings: AdminListingRow[] = [];
  let boostMigrationPending = false;

  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();

      const [
        availableRes,
        confirmRes,
        expiredRes,
        tapsRes,
        approvedSellersRes,
        pendingSellersRes,
        reportsRes,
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
          .eq('is_approved', true),
        admin
          .from('seller_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('is_approved', false),
        admin
          .from('reports')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
      ]);

      availableCount = availableRes.count ?? 0;
      needsConfirmCount = confirmRes.count ?? 0;
      expiredCount = expiredRes.count ?? 0;
      contactTapsCount = tapsRes.count ?? 0;
      approvedSellersCount = approvedSellersRes.count ?? 0;
      pendingSellersCount = pendingSellersRes.count ?? 0;
      pendingReportsCount = reportsRes.count ?? 0;

      const storeQuery = await admin
        .from('seller_profiles')
        .select(
          'id, store_name, storefront_slug, is_approved, ug_student_verified, is_featured, featured_until'
        )
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(12);

      if (storeQuery.error) {
        boostMigrationPending = true;
        const legacyStores = await admin
          .from('seller_profiles')
          .select('id, store_name, storefront_slug, is_approved')
          .eq('is_approved', true)
          .order('created_at', { ascending: false })
          .limit(12);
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
        .limit(15);

      if (listingQuery.error) {
        boostMigrationPending = true;
        const legacyListings = await admin
          .from('listings')
          .select(
            'id, slug, title, price, currency, availability_status, seller_profiles(store_name)'
          )
          .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .limit(15);
        recentListings = (legacyListings.data ?? []) as unknown as AdminListingRow[];
      } else {
        recentListings = (listingQuery.data ?? []) as unknown as AdminListingRow[];
      }
    } catch {
      // Fallback safely to zeroed preview state
    }
  } else {
    // Offline / preview demo data
    availableCount = 6;
    needsConfirmCount = 1;
    expiredCount = 0;
    contactTapsCount = 24;
    approvedSellersCount = 4;
    pendingSellersCount = 0;
    ugVerifiedCount = 3;
    pendingReportsCount = 0;
    storefronts = [
      {
        id: 'bbbbbbbb-0000-0000-0000-000000000001',
        store_name: "Ama's Kitchen",
        storefront_slug: 'amas-kitchen',
        is_approved: true,
        ug_student_verified: true,
        is_featured: true,
      },
      {
        id: 'bbbbbbbb-0000-0000-0000-000000000002',
        store_name: 'Vandals Chow',
        storefront_slug: 'vandals-chow',
        is_approved: true,
        ug_student_verified: true,
        is_featured: false,
      },
    ];
    recentListings = [
      {
        id: 'cccccccc-0000-0000-0000-000000000001',
        slug: 'hot-jollof-chicken-shito-8f1',
        title: 'Hot Jollof Rice with Grilled Chicken & Shito',
        price: 35,
        currency: 'GHS',
        availability_status: 'AVAILABLE',
        is_featured: true,
        seller_profiles: { store_name: "Ama's Kitchen" },
      },
      {
        id: 'cccccccc-0000-0000-0000-000000000005',
        slug: 'usb-c-fast-charger-65w-f3d',
        title: 'Baseus 65W GaN Fast Charger (Type-C + USB)',
        price: 180,
        currency: 'GHS',
        availability_status: 'AVAILABLE',
        is_featured: false,
        seller_profiles: { store_name: 'Legon Tech Hub' },
      },
    ];
  }

  const totalMonitoredListings = availableCount + needsConfirmCount + expiredCount;
  const currencyPercent =
    totalMonitoredListings > 0
      ? Math.round((availableCount / totalMonitoredListings) * 100)
      : 100;
  const liveCount = availableCount + needsConfirmCount;
  const avgTapsPerLive =
    liveCount > 0 ? (contactTapsCount / liveCount).toFixed(1) : '0.0';

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fade-up">
      <AdminNav active="overview" />

      {/* Header */}
      <div className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#141413] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#141413]">
              Pilot Operations &amp; Metrics Console
            </h1>
            <p className="text-xs text-neutral-400 font-normal">
              {PILOT_HALL.name} &middot; Marketplace health, expiry lifecycle &amp; sponsored boosts
            </p>
          </div>
        </div>

        <RunExpirySweepButton />
      </div>

      {boostMigrationPending && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 leading-relaxed">
          <strong className="font-semibold">Database Migration Pending:</strong> Run{' '}
          <code className="font-mono bg-amber-100/80 px-1 py-0.5 rounded">
            supabase/migrations/20261125000001_phase3_featured_boosts.sql
          </code>{' '}
          in Supabase SQL Editor to persist Featured Product Boosts and Top Storefront Spotlights.
        </div>
      )}

      {/* Milestone 6 Pilot KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="surface-card p-4 space-y-1 hover:-translate-y-0.5 transition-transform duration-200">
          <div className="flex items-center justify-between text-[11px] text-neutral-400">
            <span>Listing Currency</span>
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="font-display text-2xl font-bold text-neutral-900 tabular-nums">{currencyPercent}%</p>
          <p className="text-[11px] text-neutral-500">
            {availableCount} live &middot; {needsConfirmCount} confirm &middot; {expiredCount} expired
          </p>
        </div>

        <div className="surface-card p-4 space-y-1 hover:-translate-y-0.5 transition-transform duration-200">
          <div className="flex items-center justify-between text-[11px] text-neutral-400">
            <span>WhatsApp Taps</span>
            <MessageCircle className="w-3.5 h-3.5 text-[#128C7E]" />
          </div>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums">{contactTapsCount}</p>
          <p className="text-[11px] text-neutral-500">
            Avg {avgTapsPerLive} taps per live item
          </p>
        </div>

        <div className="surface-card p-4 space-y-1 hover:-translate-y-0.5 transition-transform duration-200">
          <div className="flex items-center justify-between text-[11px] text-neutral-400">
            <span>Hall Storefronts</span>
            <Store className="w-3.5 h-3.5 text-ug-navy" />
          </div>
          <p className="font-display text-2xl font-bold text-neutral-900 tabular-nums">{approvedSellersCount}</p>
          <p className="text-[11px] text-neutral-500">
            {pendingSellersCount} pending &middot; {ugVerifiedCount} UG verified
          </p>
        </div>

        <Link
          href="/admin/reports"
          className="surface-card hover:border-neutral-300 hover:-translate-y-0.5 p-4 space-y-1 transition-all duration-200"
        >
          <div className="flex items-center justify-between text-[11px] text-neutral-400">
            <span>Open Reports</span>
            <Flag
              className={`w-3.5 h-3.5 ${
                pendingReportsCount > 0 ? 'text-rose-600' : 'text-neutral-400'
              }`}
            />
          </div>
          <p
            className={`font-display text-2xl font-bold tabular-nums ${
              pendingReportsCount > 0 ? 'text-rose-600' : 'text-neutral-900'
            }`}
          >
            {pendingReportsCount}
          </p>
          <p className="text-[11px] text-neutral-500">
            {pendingReportsCount > 0 ? 'Review flagged items →' : 'Moderation queue clean'}
          </p>
        </Link>
      </div>

      {/* Sponsored Boost Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Storefront Spotlight Controls */}
        <div className="surface-card p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <div>
                <h2 className="font-display text-sm font-bold text-neutral-900">
                  Top Storefront Spotlights
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Pin paid stores first in the homepage Hall Stores bar (7 days)
                </p>
              </div>
            </div>
          </div>

          {storefronts.length === 0 ? (
            <p className="text-xs text-neutral-400 py-6 text-center">
              No approved storefronts found yet.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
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
                          className="text-xs font-medium text-neutral-900 hover:text-ug-navy truncate"
                        >
                          {store.store_name}
                        </Link>
                        {store.ug_student_verified && (
                          <GraduationCap className="w-3 h-3 text-ug-navy shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-400 font-mono truncate">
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

        {/* Featured Product Boost Controls */}
        <div className="surface-card p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-ug-navy" />
              <div>
                <h2 className="font-display text-sm font-bold text-neutral-900">
                  Featured Product Boosts
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Pin boosted items to the top of the marketplace feed (3 days)
                </p>
              </div>
            </div>
          </div>

          {recentListings.length === 0 ? (
            <p className="text-xs text-neutral-400 py-6 text-center">
              No active listings available to boost.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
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
                        className="text-xs font-medium text-neutral-900 hover:text-ug-navy truncate block"
                      >
                        {item.title}
                      </Link>
                      <div className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                        <span className="font-medium text-emerald-700">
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
    </div>
  );
}
