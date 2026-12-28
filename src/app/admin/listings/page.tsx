import React from 'react';
import Link from 'next/link';
import { Megaphone, Package, Search } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary } from '@/lib/admin-data';
import { isFeaturedActive } from '@/lib/constants';
import { resolveStorageImageUrl } from '@/lib/storage-url';
import { formatPrice, formatRelativeDate } from '@/lib/utils';
import {
  canAdminRestore,
  getEffectiveAvailabilityStatus,
} from '@/lib/listing-availability';
import { isAdsEnabled } from '@/lib/platform-settings';
import { AdminPageHeader, AdminShell } from '@/components/admin/AdminShell';
import {
  RemoveFeatureButton,
  PermanentDeleteListingButton,
  RestoreListingButton,
} from '@/components/admin/AdminActionControls';
import { TakedownButton } from '@/components/admin/TakedownButton';
import { StatusBadge } from '@/components/ui/Badge';
import type { ListingAvailabilityStatus } from '@/types/database.types';

export const dynamic = 'force-dynamic';

type StatusFilter =
  | 'all'
  | 'AVAILABLE'
  | 'NEEDS_CONFIRMATION'
  | 'EXPIRED'
  | 'SOLD_OUT'
  | 'REMOVED';

interface AdminListingItem {
  id: string;
  slug: string;
  title: string;
  price: number | null;
  currency: string;
  availability_status: ListingAvailabilityStatus;
  confirm_before: string | null;
  expires_at: string | null;
  is_featured?: boolean;
  featured_until?: string | null;
  created_at: string;
  seller_profiles: { store_name: string; storefront_slug: string } | null;
  listing_images?: Array<{ storage_path: string; is_primary: boolean }> | null;
}

const VALID_FILTERS: StatusFilter[] = [
  'all',
  'AVAILABLE',
  'NEEDS_CONFIRMATION',
  'EXPIRED',
  'SOLD_OUT',
  'REMOVED',
];

/** Latest listings with their status derived from the timestamps. */
async function loadAdminListings(): Promise<{
  listings: AdminListingItem[];
  loadFailed: boolean;
}> {
  try {
    const admin = createAdminClient();
    // Status is derived from the timestamps (see listing-availability.ts), so
    // filter after loading. 300 rows covers the pilot comfortably.
    const { data, error } = await admin
      .from('listings')
      .select(
        'id, slug, title, price, currency, availability_status, confirm_before, expires_at, is_featured, featured_until, created_at, seller_profiles(store_name, storefront_slug), listing_images(storage_path, is_primary)'
      )
      .order('created_at', { ascending: false })
      .limit(300);
    if (error) console.error('[admin-listings] query failed', error);
    const nowMs = Date.now();
    const listings = ((data ?? []) as unknown as AdminListingItem[]).map(
      (item) => ({
        ...item,
        availability_status: getEffectiveAvailabilityStatus(
          item.availability_status,
          item.confirm_before,
          item.expires_at,
          nowMs
        ),
      })
    );
    return { listings, loadFailed: Boolean(error) };
  } catch (err) {
    console.error('[admin-listings] failed to load', err);
    return { listings: [], loadFailed: true };
  }
}

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const resolved = await searchParams;
  const searchQuery = resolved.q?.trim().toLowerCase() ?? '';
  const activeFilter: StatusFilter = VALID_FILTERS.includes(
    resolved.status as StatusFilter
  )
    ? (resolved.status as StatusFilter)
    : 'all';

  const [shell, adsEnabled] = await Promise.all([
    getAdminShellSummary(),
    isAdsEnabled(),
  ]);
  const { listings, loadFailed } = await loadAdminListings();

  const counts = new Map<StatusFilter, number>([['all', listings.length]]);
  for (const item of listings) {
    const key = item.availability_status as StatusFilter;
    if (VALID_FILTERS.includes(key))
      counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const filteredListings = listings.filter(
    (item) =>
      (activeFilter === 'all' || item.availability_status === activeFilter) &&
      (!searchQuery ||
        [item.title, item.seller_profiles?.store_name ?? '']
          .join(' ')
          .toLowerCase()
          .includes(searchQuery))
  );

  const filterChips: Array<{ key: StatusFilter; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'AVAILABLE', label: 'Available' },
    { key: 'NEEDS_CONFIRMATION', label: 'Needs confirming' },
    { key: 'EXPIRED', label: 'Expired' },
    { key: 'SOLD_OUT', label: 'Sold out' },
    { key: 'REMOVED', label: 'Removed' },
  ];

  return (
    <AdminShell
      active="listings"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      <AdminPageHeader
        title="Listings"
        description="Every item sellers have posted. Take down anything that breaks the rules, or restore expired and removed items."
      />

      {loadFailed && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200 dark:border-rose-400/25 text-sm text-rose-800 dark:text-rose-300">
          Listings could not be loaded. Check the server logs for{' '}
          <code className="font-mono">[admin-listings]</code>.
        </div>
      )}

      <section className="surface-card overflow-hidden">
        {/* Toolbar: status tabs + search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-line">
          <nav
            aria-label="Filter by status"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {filterChips.map((chip) => {
              const isActive = activeFilter === chip.key;
              const params = new URLSearchParams();
              if (chip.key !== 'all') params.set('status', chip.key);
              if (resolved.q) params.set('q', resolved.q);
              const qs = params.toString();
              return (
                <Link
                  key={chip.key}
                  href={qs ? `/admin/listings?${qs}` : '/admin/listings'}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-ink text-on-ink font-semibold'
                      : 'text-ink-muted hover:text-ink hover:bg-surface-muted font-medium'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`text-xs tabular-nums ${isActive ? 'text-on-ink/70' : 'text-ink-subtle'}`}
                  >
                    {counts.get(chip.key) ?? 0}
                  </span>
                </Link>
              );
            })}
          </nav>

          <form
            method="GET"
            action="/admin/listings"
            role="search"
            className="relative flex items-center"
          >
            {activeFilter !== 'all' && (
              <input type="hidden" name="status" value={activeFilter} />
            )}
            <Search className="absolute left-3 w-4 h-4 text-ink-subtle pointer-events-none" />
            <input
              type="search"
              name="q"
              aria-label="Search listings or stores"
              defaultValue={resolved.q ?? ''}
              placeholder="Search listings or stores"
              className="text-sm pl-9 pr-3 py-2 rounded-lg border border-line-strong bg-canvas/60 focus:bg-surface focus:outline-none focus:border-ink w-full lg:w-64"
            />
          </form>
        </div>

        {filteredListings.length === 0 ? (
          <div className="py-12 text-center">
            <Package
              className="w-8 h-8 mx-auto text-ink-subtle mb-2"
              strokeWidth={1.5}
            />
            <p className="text-sm font-medium text-ink">No listings match</p>
            <p className="text-sm text-ink-muted">
              Try another status or search term.
            </p>
          </div>
        ) : (
          <table className="block md:table w-full text-left">
            <thead className="hidden md:table-header-group border-b border-line text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <tr>
                <th scope="col" className="px-5 py-2.5 font-semibold">
                  Listing
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  Store
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  Expires
                </th>
                <th scope="col" className="px-5 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="block md:table-row-group divide-y divide-line">
              {filteredListings.map((item) => {
                const featured = isFeaturedActive(
                  item.is_featured,
                  item.featured_until
                );
                const isLive =
                  item.availability_status === 'AVAILABLE' ||
                  item.availability_status === 'NEEDS_CONFIRMATION';
                const isRemoved = item.availability_status === 'REMOVED';
                const rawThumb =
                  item.listing_images?.find((img) => img.is_primary)
                    ?.storage_path ??
                  item.listing_images?.[0]?.storage_path ??
                  null;
                const thumbUrl = resolveStorageImageUrl(rawThumb);

                return (
                  <tr
                    key={item.id}
                    className="block md:table-row px-4 py-3 md:p-0 space-y-2 md:space-y-0"
                  >
                    <td className="block md:table-cell md:px-5 md:py-3 md:max-w-0 md:w-full">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-line bg-surface-muted shrink-0 flex items-center justify-center text-ink-subtle">
                          {thumbUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumbUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/listings/${item.slug}`}
                            target="_blank"
                            className="text-sm font-medium text-ink hover:underline truncate block"
                          >
                            {item.title}
                          </Link>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {formatPrice(item.price, item.currency, false)}
                            {featured && (
                              <span className="ml-2 text-amber-700 dark:text-amber-300 font-medium">
                                Boosted
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="block md:table-cell md:px-3 md:py-3 text-sm text-ink-muted whitespace-nowrap">
                      {item.seller_profiles ? (
                        <Link
                          href={`/store/${item.seller_profiles.storefront_slug}`}
                          target="_blank"
                          className="hover:text-ink hover:underline"
                        >
                          {item.seller_profiles.store_name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>

                    <td className="inline-block md:table-cell md:px-3 md:py-3 whitespace-nowrap">
                      <StatusBadge status={item.availability_status} />
                    </td>

                    <td className="inline-block md:table-cell md:px-3 md:py-3 pl-3 text-xs text-ink-subtle whitespace-nowrap">
                      {isLive && item.expires_at ? (
                        <>
                          <span className="md:hidden">Expires </span>
                          {formatRelativeDate(item.expires_at)}
                        </>
                      ) : (
                        <span className="hidden md:inline">—</span>
                      )}
                    </td>

                    <td className="block md:table-cell md:px-5 md:py-3">
                      <div className="flex items-center gap-2 md:justify-end">
                        {featured ? (
                          <RemoveFeatureButton targetType="listing" targetId={item.id} />
                        ) : (
                          adsEnabled &&
                          isLive && (
                            <Link
                              href={`/admin/ads?listing=${item.id}#record-ad`}
                              className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-ink transition-colors shrink-0"
                            >
                              <Megaphone className="w-3 h-3 text-accent" />
                              <span>Record ad</span>
                            </Link>
                          )
                        )}
                        {canAdminRestore(item.availability_status) && (
                          <RestoreListingButton listingId={item.id} />
                        )}
                        {!isRemoved && (
                          <TakedownButton
                            listingId={item.id}
                            title={item.title}
                            reason="admin_moderation"
                          />
                        )}
                        {shell.isSuperAdmin && (
                          <PermanentDeleteListingButton
                            listingId={item.id}
                            title={item.title}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </AdminShell>
  );
}
