import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import { connection } from 'next/server';
import { isFeaturedActive } from '@/lib/constants';
import { pickSpotlightCollection } from '@/lib/spotlight-collections';
import { getStoreStatusMeta } from '@/lib/store-status';
import { formatPrice } from '@/lib/utils';
import { ListingFeed } from '@/components/listings/ListingFeed';
import { FadeImage } from '@/components/ui/FadeImage';
import {
  Bone,
  FeedHeaderSkeleton,
  ListingGridSkeleton,
} from '@/components/ui/Skeleton';
import type { getMarketplaceListings } from '@/repositories/listing.repository';
import type { getApprovedStorefronts } from '@/repositories/seller.repository';
import type { getActiveHalls } from '@/repositories/hall.repository';

/*
 * Home page sections that depend on slow queries. The page starts these
 * queries without awaiting them and passes the promises down, so the hero
 * copy, search and filter chips render immediately and each section streams
 * in behind its own skeleton. The feed's <Suspense> is keyed by the active
 * filters, so a chip tap only re-suspends the grid, not the whole page.
 */

type ListingsResult = Awaited<ReturnType<typeof getMarketplaceListings>>;
type Storefronts = Awaited<ReturnType<typeof getApprovedStorefronts>>;
type Hall = Awaited<ReturnType<typeof getActiveHalls>>[number];
type SortOption = 'recent' | 'price_asc' | 'price_desc';

export async function HeroTiles({
  listingsPromise,
  storefrontsPromise,
  isAuthenticated,
  adsEnabled = false,
}: {
  listingsPromise: Promise<ListingsResult>;
  storefrontsPromise: Promise<Storefronts>;
  isAuthenticated: boolean;
  adsEnabled?: boolean;
}) {
  const [listingsResult, storefronts] = await Promise.all([
    listingsPromise,
    storefrontsPromise,
  ]);
  // The tall tile is either a paid Spotlight (an active featured listing while
  // ads are on) or a curated photo that links into a category. A free listing
  // never takes the Spotlight label.
  const paidSpotlight = adsEnabled
    ? listingsResult.data.find((l) =>
        isFeaturedActive(l.is_featured, l.featured_until)
      )
    : undefined;
  const secondaryItem = listingsResult.data.find(
    (l) => l.id !== paidSpotlight?.id
  );

  // connection() marks the rest as request-time work, so Math.random() picks a
  // new photo per visit instead of being frozen into a prerendered page.
  await connection();
  const collection = paidSpotlight ? null : pickSpotlightCollection();

  return (
    <div className="lg:col-span-5 min-w-0 grid grid-cols-2 gap-3.5">
      {/* Tall tile: paid Spotlight or curated collection */}
      {paidSpotlight ? (
        <Link
          href={`/listings/${paidSpotlight.slug}`}
          className="relative col-span-1 row-span-2 rounded-[28px] overflow-hidden min-h-[260px] sm:min-h-[340px] bg-surface-sunken border border-line shadow-card hover:shadow-card-hover transition-all duration-300 group"
        >
          {paidSpotlight.primary_image_path ? (
            <FadeImage
              src={paidSpotlight.primary_image_path}
              alt={paidSpotlight.title}
              fill
              sizes="(max-width: 1024px) 50vw, 22vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              priority
            />
          ) : (
            <div className="w-full h-full hero-mesh" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink shadow-sm">
            <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            <span>Spotlight</span>
          </div>
          <div className="absolute bottom-3 left-3 right-3 z-10 rounded-2xl bg-surface/90 backdrop-blur-md p-3 border border-surface/60 shadow-sm">
            <p className="text-[11px] font-medium text-ink-muted truncate">
              {paidSpotlight.seller_store_name}
            </p>
            <p className="text-xs font-semibold text-ink line-clamp-1 mt-0.5">
              {paidSpotlight.title}
            </p>
            <p className="font-display text-sm font-bold text-accent mt-0.5 tabular-nums">
              {formatPrice(paidSpotlight.price, paidSpotlight.currency, false)}
            </p>
          </div>
        </Link>
      ) : collection ? (
        <Link
          href={`/?category=${collection.category}`}
          className="relative col-span-1 row-span-2 rounded-[28px] overflow-hidden min-h-[260px] sm:min-h-[340px] bg-surface-sunken border border-line shadow-card hover:shadow-card-hover transition-shadow duration-300 group"
        >
          <FadeImage
            src={collection.imageUrl}
            alt={collection.alt}
            fill
            sizes="(max-width: 1024px) 50vw, 22vw"
            className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink shadow-sm">
            {collection.categoryLabel}
          </span>
          <div className="absolute bottom-4 left-4 right-4 z-10 text-white">
            <p className="font-display text-lg sm:text-xl font-bold leading-[1.15] tracking-tight text-balance">
              {collection.caption}
            </p>
            <p className="mt-2 text-xs text-white/80 inline-flex items-center gap-1 group-hover:text-white transition-colors">
              <span>Browse {collection.categoryLabel.toLowerCase()}</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </p>
          </div>
        </Link>
      ) : null}

      {/* Top-Right Photo Tile */}
      {secondaryItem ? (
        <Link
          href={`/listings/${secondaryItem.slug}`}
          className="relative rounded-[24px] overflow-hidden min-h-[155px] bg-surface-sunken border border-line shadow-card hover:shadow-card-hover transition-all duration-300 group"
        >
          {secondaryItem.primary_image_path ? (
            <FadeImage
              src={secondaryItem.primary_image_path}
              alt={secondaryItem.title}
              fill
              sizes="(max-width: 1024px) 50vw, 20vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            />
          ) : (
            <div className="w-full h-full bg-surface-muted" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-display font-bold bg-surface/90 backdrop-blur-md text-ink shadow-sm tabular-nums">
            {formatPrice(secondaryItem.price, secondaryItem.currency, false)}
          </div>
          <div className="absolute bottom-2.5 left-3 right-3 text-white">
            <p className="text-[11px] text-white/80 truncate">
              {secondaryItem.seller_store_name}
            </p>
            <p className="text-xs font-semibold line-clamp-1 leading-snug">
              {secondaryItem.title}
            </p>
          </div>
        </Link>
      ) : (
        <div className="rounded-[24px] surface-editorial p-4 flex flex-col justify-between min-h-[155px]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Zero Fees
          </span>
          <p className="font-display text-sm font-bold text-ink">
            Direct WhatsApp ordering with hall sellers.
          </p>
        </div>
      )}

      {/* Bottom-Right Dark Ink Stats & Stores Tile */}
      <Link
        href={isAuthenticated ? '/seller' : '/seller/register'}
        className="rounded-[24px] hero-mesh text-white p-4 sm:p-5 flex flex-col justify-between min-h-[155px] shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 group"
      >
        <div className="flex items-center justify-between">
          <div className="flex -space-x-2">
            {storefronts.slice(0, 4).map((store) => (
              <div
                key={store.id}
                className="relative w-7 h-7 rounded-full bg-white/15 border-2 border-[#06281e] overflow-hidden flex items-center justify-center text-[11px] font-semibold"
              >
                {store.storefront_image_url ? (
                  <Image
                    src={store.storefront_image_url}
                    alt={store.store_name}
                    fill
                    sizes="28px"
                    className="object-cover"
                  />
                ) : (
                  store.store_name.charAt(0).toUpperCase()
                )}
              </div>
            ))}
          </div>
          <span className="w-7 h-7 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center transition-colors">
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-300" />
          </span>
        </div>

        <div className="space-y-0.5">
          <p className="font-display text-lg font-bold tracking-tight tabular-nums">
            {storefronts.length}+ Hall Stores
          </p>
          <p className="text-[11px] text-white/75 font-normal">
            {isAuthenticated
              ? 'Manage your storefront'
              : 'Launch your store in 2 mins'}
          </p>
        </div>
      </Link>
    </div>
  );
}

export function HeroTilesSkeleton() {
  return (
    <div aria-hidden className="lg:col-span-5 min-w-0 grid grid-cols-2 gap-3.5">
      <Bone className="row-span-2 rounded-[28px] min-h-[260px] sm:min-h-[340px]" />
      <Bone className="rounded-[24px] min-h-[155px]" />
      <Bone className="rounded-[24px] min-h-[155px]" />
    </div>
  );
}

export async function LiveItemsCount({
  listingsPromise,
}: {
  listingsPromise: Promise<ListingsResult>;
}) {
  const { total } = await listingsPromise;
  return (
    <span className="text-[11px] text-ink-subtle font-medium animate-fade-in">
      {total} live items today
    </span>
  );
}

export async function StorefrontStrip({
  storefrontsPromise,
  halls,
  activeHallObj,
  adsEnabled = false,
}: {
  storefrontsPromise: Promise<Storefronts>;
  halls: Hall[];
  activeHallObj?: Hall;
  adsEnabled?: boolean;
}) {
  const storefronts = await storefrontsPromise;
  if (storefronts.length === 0) return null;

  return (
    <section
      aria-label="Verified hall stores"
      className="space-y-3 animate-fade-up min-w-0 max-w-full"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-ink truncate">
            Hall Storefronts
          </h2>
          <span className="text-xs text-ink-subtle shrink-0">
            {activeHallObj
              ? activeHallObj.name
              : halls.length === 1
                ? halls[0].name
                : 'UG Campus'}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/stores"
            className="text-xs text-ink-muted hover:text-ink font-medium inline-flex items-center gap-1 transition-colors"
          >
            <span>View all</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
          {adsEnabled && (
            <Link
              href="/seller/promote"
              className="hidden sm:inline-flex text-xs text-ink hover:text-accent font-medium items-center gap-1 transition-colors"
            >
              <Megaphone className="w-3.5 h-3.5 text-accent" />
              <span>Feature your store</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-stretch gap-3 w-full max-w-full overflow-x-auto pb-2 no-scrollbar stagger-children">
        {storefronts.map((store) => {
          const featured =
            adsEnabled &&
            isFeaturedActive(store.is_featured, store.featured_until);
          const { dotClass: statusDotColor, label: statusLabel } =
            getStoreStatusMeta(store.store_status);

          return (
            <Link
              key={store.id}
              href={`/store/${store.storefront_slug}`}
              className={`w-40 sm:w-44 shrink-0 rounded-2xl p-3.5 flex flex-col justify-between gap-2.5 transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover shadow-card border ${
                featured
                  ? 'bg-amber-50/45 dark:bg-amber-400/10 border-amber-300/90 dark:border-amber-400/40 ring-1 ring-amber-200/70 dark:ring-amber-400/25'
                  : 'bg-surface border-line hover:border-ink/30'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="relative w-11 h-11 shrink-0">
                  <div className="relative w-11 h-11 rounded-2xl bg-ink text-on-ink flex items-center justify-center text-sm font-display font-bold overflow-hidden ring-1 ring-black/5">
                    {store.storefront_image_url ? (
                      <Image
                        src={store.storefront_image_url}
                        alt={store.store_name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    ) : (
                      store.store_name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span
                    title={statusLabel}
                    className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface ${statusDotColor}`}
                  />
                </div>

                {featured ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-400/15 px-2 py-0.5 rounded-full">
                    <Sparkles className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                    Featured
                  </span>
                ) : (
                  <BadgeCheck className="w-4 h-4 text-accent shrink-0" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                  {store.store_name}
                </p>
                <p className="text-[11px] text-ink-subtle font-medium mt-0.5 truncate">
                  {statusLabel}
                  {store.hall_name
                    ? ` · ${store.hall_name.replace(/\s+Hall$/i, '')}`
                    : ''}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function StorefrontStripSkeleton() {
  return (
    <section aria-hidden className="space-y-3">
      <Bone className="h-5 w-40" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <Bone
            key={i}
            className="w-40 sm:w-44 h-[118px] shrink-0 rounded-2xl"
          />
        ))}
      </div>
    </section>
  );
}

export async function HomeFeed({
  listingsPromise,
  title,
  q,
  sort,
  adsEnabled = false,
}: {
  listingsPromise: Promise<ListingsResult>;
  title: string;
  q?: string;
  sort: SortOption;
  adsEnabled?: boolean;
}) {
  const listingsResult = await listingsPromise;
  return (
    <ListingFeed
      listings={listingsResult.data}
      title={title}
      total={listingsResult.total}
      searchQuery={q}
      currentSort={sort}
      adsEnabled={adsEnabled}
      emptyMessage={
        q
          ? `No items found matching "${q}". Try another search term.`
          : 'No items currently available in this category. Check back soon.'
      }
    />
  );
}

export function HomeFeedSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-5">
      <span className="sr-only">Loading listings…</span>
      <FeedHeaderSkeleton />
      <ListingGridSkeleton count={8} />
    </div>
  );
}
