import React from 'react';
import Link from 'next/link';
import { Package, Search } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary, isLiveAdminBackend } from '@/lib/admin-data';
import { getAdminDemoState, syncDemoAdCampaigns } from '@/lib/admin-demo-store';
import { formatAdminDateTime } from '@/lib/ad-lifecycle';
import { isFeaturedActive, PILOT_HALL } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  FeatureToggleButton,
  PermanentDeleteListingButton,
  RestoreListingButton,
  RunExpirySweepButton,
} from '@/components/admin/AdminActionControls';
import { TakedownButton } from '@/components/admin/TakedownButton';
import { StatusBadge } from '@/components/ui/Badge';
import type { ListingAvailabilityStatus } from '@/types/database.types';

export const dynamic = 'force-dynamic';

type StatusFilter = 'all' | 'AVAILABLE' | 'NEEDS_CONFIRMATION' | 'EXPIRED' | 'REMOVED';

interface AdminListingItem {
  id: string;
  slug: string;
  title: string;
  price: number | null;
  currency: string;
  availability_status: ListingAvailabilityStatus;
  is_featured?: boolean;
  featured_until?: string | null;
  created_at: string;
  seller_profiles: { store_name: string; storefront_slug: string } | null;
}

const VALID_FILTERS: StatusFilter[] = [
  'all',
  'AVAILABLE',
  'NEEDS_CONFIRMATION',
  'EXPIRED',
  'REMOVED',
];

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const resolved = await searchParams;
  const searchQuery = resolved.q?.trim().toLowerCase() ?? '';
  const activeFilter: StatusFilter = VALID_FILTERS.includes(resolved.status as StatusFilter)
    ? (resolved.status as StatusFilter)
    : 'all';

  const shell = await getAdminShellSummary();
  let listings: AdminListingItem[] = [];

  if (isLiveAdminBackend()) {
    try {
      const admin = createAdminClient();
      let query = admin
        .from('listings')
        .select(
          'id, slug, title, price, currency, availability_status, is_featured, featured_until, created_at, seller_profiles(store_name, storefront_slug)'
        )
        .order('created_at', { ascending: false })
        .limit(100);

      if (activeFilter !== 'all') {
        query = query.eq('availability_status', activeFilter);
      }

      const listingsRes = await query;

      if (listingsRes.error) {
        let legacyQuery = admin
          .from('listings')
          .select(
            'id, slug, title, price, currency, availability_status, created_at, seller_profiles(store_name, storefront_slug)'
          )
          .order('created_at', { ascending: false })
          .limit(100);

        if (activeFilter !== 'all') {
          legacyQuery = legacyQuery.eq('availability_status', activeFilter);
        }

        const legacyRes = await legacyQuery;
        listings = (legacyRes.data ?? []) as unknown as AdminListingItem[];
      } else {
        listings = (listingsRes.data ?? []) as unknown as AdminListingItem[];
      }
    } catch {
      listings = [];
    }
  } else {
    syncDemoAdCampaigns();
    const state = getAdminDemoState();
    listings = state.listings
      .filter((l) => activeFilter === 'all' || l.availability_status === activeFilter)
      .map((l) => ({
        id: l.id,
        slug: l.slug,
        title: l.title,
        price: l.price,
        currency: l.currency,
        availability_status: l.availability_status,
        is_featured: l.is_featured,
        featured_until: l.featured_until,
        created_at: l.created_at,
        seller_profiles: { store_name: l.store_name, storefront_slug: l.storefront_slug },
      }));
  }

  const filteredListings = searchQuery
    ? listings.filter((item) =>
        [item.title, item.seller_profiles?.store_name ?? '']
          .join(' ')
          .toLowerCase()
          .includes(searchQuery)
      )
    : listings;

  const filterChips: Array<{ key: StatusFilter; label: string }> = [
    { key: 'all', label: 'All Listings' },
    { key: 'AVAILABLE', label: 'Available' },
    { key: 'NEEDS_CONFIRMATION', label: 'Needs Confirmation' },
    { key: 'EXPIRED', label: 'Expired' },
    { key: 'REMOVED', label: 'Removed' },
  ];

  return (
    <AdminShell
      active="listings"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isLiveBackend={shell.isLiveBackend}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3.5 border-b border-[#E7E3DA]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#141413] text-white flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#141413]">
                Marketplace Listings ({filteredListings.length})
              </h1>
              <p className="text-xs text-[#8A847A] font-normal">
                {PILOT_HALL.name} &middot; Feature paid items, takedown violations, or restore removed listings
              </p>
            </div>
          </div>

          <RunExpirySweepButton />
        </div>

        {/* Search + Status Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar max-w-full">
            {filterChips.map((chip) => {
              const isActive = activeFilter === chip.key;
              const params = new URLSearchParams();
              if (chip.key !== 'all') params.set('status', chip.key);
              if (resolved.q) params.set('q', resolved.q);
              const qs = params.toString();
              const href = qs ? `/admin/listings?${qs}` : '/admin/listings';
              return (
                <Link
                  key={chip.key}
                  href={href}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-[#F6F4EF] text-[#57534E] border-[#E7E3DA] hover:text-[#141413] hover:bg-[#EFECE4]'
                  }`}
                >
                  {chip.label}
                </Link>
              );
            })}
          </div>

          <form method="GET" action="/admin/listings" className="flex items-center gap-2">
            {activeFilter !== 'all' && (
              <input type="hidden" name="status" value={activeFilter} />
            )}
            <div className="relative flex items-center">
              <Search className="absolute left-3 w-3.5 h-3.5 text-[#8A847A]" />
              <input
                type="search"
                name="q"
                defaultValue={resolved.q ?? ''}
                placeholder="Search item or store..."
                className="text-xs pl-8 pr-3 py-2 rounded-full border border-[#E2DDD3] bg-[#F6F4EF]/60 focus:bg-white focus:outline-none focus:border-[#141413] w-48 sm:w-56"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#141413] text-white cursor-pointer"
            >
              Filter
            </button>
          </form>
        </div>

        {filteredListings.length === 0 ? (
          <div className="py-10 text-center text-[#8A847A]">
            <Package className="w-8 h-8 mx-auto text-[#8A847A] mb-2" strokeWidth={1.5} />
            <p className="text-xs sm:text-sm font-medium text-[#141413]">
              No listings match this filter
            </p>
            <p className="text-xs text-[#8A847A] mt-0.5">
              Switch filters or wait for sellers to publish new items.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E7E3DA]">
            {filteredListings.map((item) => {
              const featured = isFeaturedActive(item.is_featured, item.featured_until);
              const isLive =
                item.availability_status === 'AVAILABLE' ||
                item.availability_status === 'NEEDS_CONFIRMATION';
              const isRemovedOrExpired =
                item.availability_status === 'REMOVED' ||
                item.availability_status === 'EXPIRED';

              return (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/listings/${item.slug}`}
                        target="_blank"
                        className="text-sm font-semibold text-[#141413] hover:text-[#0F7A5A] truncate"
                      >
                        {item.title}
                      </Link>
                      <StatusBadge status={item.availability_status} />
                      {featured && item.featured_until && (
                        <span className="text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full">
                          Boosted until {formatAdminDateTime(item.featured_until)}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A847A]">
                      <span className="font-semibold text-[#0F7A5A]">
                        {formatPrice(item.price, item.currency, false)}
                      </span>
                      <span>&middot;</span>
                      {item.seller_profiles ? (
                        <Link
                          href={`/store/${item.seller_profiles.storefront_slug}`}
                          target="_blank"
                          className="hover:text-[#141413] hover:underline"
                        >
                          {item.seller_profiles.store_name}
                        </Link>
                      ) : (
                        <span>Storefront</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isLive && (
                      <FeatureToggleButton
                        targetType="listing"
                        targetId={item.id}
                        isFeatured={featured}
                        durationDays={3}
                      />
                    )}
                    {isRemovedOrExpired ? (
                      <RestoreListingButton listingId={item.id} />
                    ) : (
                      <TakedownButton listingId={item.id} reason="admin_moderation" />
                    )}
                    {shell.isSuperAdmin && (
                      <PermanentDeleteListingButton
                        listingId={item.id}
                        title={item.title}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
