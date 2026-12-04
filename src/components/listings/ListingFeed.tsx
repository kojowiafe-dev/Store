'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { LayoutGrid, List, PackageSearch, Bookmark, Sparkles } from 'lucide-react';
import { isFeaturedActive } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { useSavedListings } from '@/hooks/useSavedListings';
import { StatusBadge } from '@/components/ui/Badge';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { SortSelect, type SortOption } from '@/components/search/SortSelect';
import { BookmarkButton } from './BookmarkButton';
import { ListingCard } from './ListingCard';
import { WhatsAppContactButton } from './WhatsAppContactButton';
import type { PublicListingCardDTO } from '@/types/api.types';
import { FadeImage } from '@/components/ui/FadeImage';

interface ListingFeedProps {
  listings: PublicListingCardDTO[];
  title: string;
  total: number;
  searchQuery?: string;
  emptyMessage?: string;
  currentSort?: SortOption;
  adsEnabled?: boolean;
}

export function ListingFeed({
  listings,
  title,
  total,
  searchQuery,
  emptyMessage = 'No items currently available matching your criteria.',
  currentSort = 'recent',
  adsEnabled = false,
}: ListingFeedProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [savedOnly, setSavedOnly] = useState(false);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const { savedIds, savedCount } = useSavedListings();

  const displayedListings = listings.filter((item) => {
    if (savedOnly && !savedIds.includes(item.id)) return false;
    if (openNowOnly && (item.store_status ?? 'OPEN_NOW') !== 'OPEN_NOW') return false;
    return true;
  });
  const isFiltered = savedOnly || openNowOnly;
  const displayedTotal = isFiltered ? displayedListings.length : total;
  const feedTitle = savedOnly ? 'Saved Finds' : openNowOnly ? 'Open Now' : title;

  return (
    <div className="space-y-5">
      {/* Feed Header with View Toggle & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2 truncate">
            <span className="truncate">{feedTitle}</span>
            <span className="text-xs font-sans font-medium text-ink-subtle bg-surface border border-line px-2 py-0.5 rounded-full shrink-0">
              {displayedTotal}
            </span>
          </h2>
          {searchQuery && !savedOnly && (
            <p className="text-xs text-ink-muted mt-0.5 font-normal truncate">
              Showing results for &ldquo;<span className="text-ink font-medium">{searchQuery}</span>&rdquo;
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOpenNowOnly((prev) => !prev)}
            aria-pressed={openNowOnly}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 active:scale-[0.97] cursor-pointer shadow-2xs ${
              openNowOnly
                ? 'bg-[#0F7A5A] text-white border-accent shadow-sm'
                : 'bg-surface text-ink-muted border-line hover:border-ink/30'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                openNowOnly ? 'bg-surface' : 'bg-emerald-500'
              }`}
            />
            <span>Open Now</span>
          </button>

          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            aria-pressed={savedOnly}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 active:scale-[0.97] cursor-pointer shadow-2xs ${
              savedOnly
                ? 'bg-ink text-on-ink border-ink shadow-sm'
                : 'bg-surface text-ink-muted border-line hover:border-ink/30'
            }`}
          >
            <Bookmark className="w-3 h-3" fill={savedOnly ? 'currentColor' : 'none'} />
            <span>Saved{savedCount > 0 ? ` (${savedCount})` : ''}</span>
          </button>

          <Suspense fallback={<div className="h-8 w-28 bg-surface/80 rounded-full animate-pulse" />}>
            <SortSelect currentSort={currentSort} />
          </Suspense>

          {/* Grid / List View Switcher */}
          <div
            role="group"
            aria-label="Layout view"
            className="inline-flex items-center bg-surface border border-line rounded-full p-1 shadow-2xs"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`p-1.5 rounded-full transition-all duration-200 active:scale-95 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-ink text-on-ink shadow-2xs'
                  : 'text-ink-subtle hover:text-ink'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Compact list view"
              aria-pressed={viewMode === 'list'}
              className={`p-1.5 rounded-full transition-all duration-200 active:scale-95 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-ink text-on-ink shadow-2xs'
                  : 'text-ink-subtle hover:text-ink'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {displayedListings.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="w-12 h-12 rounded-full bg-canvas border border-line flex items-center justify-center text-ink-subtle mb-3.5">
            <PackageSearch className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <h3 className="font-display text-base font-bold text-ink mb-1">
            {savedOnly
              ? 'No Saved Items Yet'
              : openNowOnly
                ? 'No Open Stores Matching Filter'
                : 'No Listings Found'}
          </h3>
          <p className="text-xs sm:text-sm text-ink-muted max-w-xs mb-5 font-normal leading-relaxed">
            {savedOnly
              ? 'Tap the bookmark icon on any product photo to save it here for quick access.'
              : openNowOnly
                ? 'No sellers marked as Open Now matched your current view. Check all listings for pre-order items.'
                : emptyMessage}
          </p>
          {isFiltered ? (
            <button
              type="button"
              onClick={() => {
                setSavedOnly(false);
                setOpenNowOnly(false);
              }}
              className="btn-primary inline-flex items-center justify-center px-5 py-2 text-xs font-semibold rounded-full transition-colors cursor-pointer"
            >
              Show All Listings
            </button>
          ) : (
            <Link
              href="/"
              className="btn-primary inline-flex items-center justify-center px-5 py-2 text-xs font-semibold rounded-full transition-colors"
            >
              View All Listings
            </Link>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-8 stagger-children">
          {displayedListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} adsEnabled={adsEnabled} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3 stagger-children">
          {displayedListings.map((listing) => {
            const whatsappUrl = listing.whatsapp_number
              ? buildWhatsAppUrl({
                  whatsappNumber: listing.whatsapp_number,
                  productTitle: listing.title,
                  storeName: listing.seller_store_name,
                })
              : null;
            const featured =
              adsEnabled && isFeaturedActive(listing.is_featured, listing.featured_until);
            const storeDotClass =
              listing.store_status === 'CLOSED'
                ? 'bg-neutral-400'
                : listing.store_status === 'PRE_ORDER'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';

            return (
              <div
                key={listing.id}
                className={`group flex items-center gap-3.5 bg-surface border rounded-3xl p-3 sm:p-3.5 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 ${
                  featured
                    ? 'border-amber-300/90 dark:border-amber-400/40 ring-1 ring-amber-200/70 dark:ring-amber-400/25'
                    : 'border-line hover:border-ink/25'
                }`}
              >
                <Link
                  href={`/listings/${listing.slug}`}
                  className="relative w-20 h-24 sm:w-24 sm:h-28 rounded-2xl overflow-hidden bg-surface-sunken shrink-0"
                >
                  {listing.primary_image_path ? (
                    <FadeImage
                      src={listing.primary_image_path}
                      alt={listing.title}
                      fill
                      sizes="96px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-ink-subtle">
                      <CategoryIcon slug={listing.category_slug} className="w-5 h-5" />
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-medium text-ink-subtle truncate">
                        {listing.category_name}
                      </span>
                      <StatusBadge status={listing.availability_status} />
                      {featured && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/25 px-2 py-0.5 rounded-full shrink-0">
                          <Sparkles className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                          <span>Featured</span>
                        </span>
                      )}
                    </div>
                    <BookmarkButton listingId={listing.id} className="shrink-0" />
                  </div>

                  <Link href={`/listings/${listing.slug}`} className="block">
                    <h3 className="font-semibold text-ink text-sm sm:text-base line-clamp-1 group-hover:text-accent transition-colors">
                      {listing.title}
                    </h3>
                  </Link>

                  <div className="flex items-center justify-between gap-2 mt-2">
                    <div className="min-w-0">
                      <p className="font-display text-base sm:text-lg font-bold text-ink leading-none tabular-nums">
                        {formatPrice(listing.price, listing.currency, listing.price_negotiable)}
                      </p>
                      <Link
                        href={`/store/${listing.storefront_slug}`}
                        className="text-[11px] text-ink-muted hover:text-ink inline-flex items-center gap-1.5 mt-1.5 max-w-full"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${storeDotClass}`} />
                        <span className="truncate">{listing.seller_store_name}</span>
                      </Link>
                    </div>

                    <WhatsAppContactButton
                      listingId={listing.id}
                      whatsappUrl={whatsappUrl}
                      size="sm"
                      label="Chat"
                      className="shrink-0"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
