import React, { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Store,
  BadgeCheck,
  Megaphone,
  MessageCircle,
  Plus,
  Sparkles,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import { isFeaturedActive } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import { getActiveCategories } from '@/repositories/category.repository';
import { getActiveHalls } from '@/repositories/hall.repository';
import { getMarketplaceListings } from '@/repositories/listing.repository';
import { getApprovedStorefronts } from '@/repositories/seller.repository';
import { getCurrentViewer } from '@/lib/viewer';
import { buildAdminAdWhatsAppUrl } from '@/lib/whatsapp';
import { SearchBar } from '@/components/search/SearchBar';
import { CategoryChips } from '@/components/search/CategoryChips';
import { HallChips } from '@/components/search/HallChips';
import { ListingFeed } from '@/components/listings/ListingFeed';
import { FadeImage } from '@/components/ui/FadeImage';

interface HomePageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    hall?: string;
    sort?: 'recent' | 'price_asc' | 'price_desc';
    page?: string;
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const resolvedParams = await searchParams;
  const q = resolvedParams.q;
  const category = resolvedParams.category ?? 'all';
  const hall = resolvedParams.hall ?? 'all';
  const sort = resolvedParams.sort ?? 'recent';
  const page = resolvedParams.page ? parseInt(resolvedParams.page, 10) : 1;

  const [categories, halls, listingsResult, storefronts, viewer] = await Promise.all([
    getActiveCategories(),
    getActiveHalls(),
    getMarketplaceListings({
      q,
      category,
      hall,
      sort,
      page,
      limit: 24,
    }),
    getApprovedStorefronts(10, hall),
    getCurrentViewer(),
  ]);

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const activeHallObj = halls.find((h) => h.slug === hall);
  const pageTitle = activeCategoryObj ? activeCategoryObj.name : 'Campus Finds';
  const isDefaultExplore = !q && category === 'all' && hall === 'all';
  const spotlightItem = listingsResult.data[0];
  const secondaryItem = listingsResult.data[1];

  const adminAdUrl = buildAdminAdWhatsAppUrl({
    storeName: viewer.seller?.store_name,
    storefrontSlug: viewer.seller?.storefront_slug,
  });

  return (
    <div className="space-y-7 sm:space-y-9 min-w-0">
      {/* Asymmetric 12-Col Bento Hero on Default Explore View */}
      {isDefaultExplore ? (
        <section
          aria-label="Campus Store Discovery Hero"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch animate-fade-up min-w-0"
        >
          {/* Left 7 Cols: Editorial Typography + Integrated Search */}
          <div className="lg:col-span-7 min-w-0 surface-card p-5 sm:p-8 lg:p-9 flex flex-col justify-between gap-6 relative overflow-hidden">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-[#F6F4EF] text-[#141413] border border-[#E7E3DA]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span>
                  {activeHallObj
                    ? `${activeHallObj.name} · UG Legon`
                    : halls.length === 1
                      ? `${halls[0].name} · UG Legon`
                      : `${halls.length} Campus Halls · UG Legon`}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.08] text-[#141413]">
                Student brands,{' '}
                <span className="font-serif italic font-normal text-[#0F7A5A]">curated</span>{' '}
                services &amp; everyday finds — right on campus.
              </h1>

              <p className="text-sm sm:text-[15px] text-[#57534E] font-normal leading-relaxed max-w-xl">
                Discover student sellers across your hall and campus, and reach them directly on WhatsApp — zero middlemen.
              </p>
            </div>

            <div className="space-y-4">
              <Suspense
                fallback={
                  <div className="h-12 bg-[#F6F4EF] rounded-full border border-[#E7E3DA] animate-pulse" />
                }
              >
                <SearchBar />
              </Suspense>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {viewer.isAuthenticated ? (
                    <>
                      <Link
                        href="/seller"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#141413] hover:bg-[#2A2926] text-white transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>My Dashboard</span>
                      </Link>
                      <Link
                        href="/seller/promote"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#F6F4EF] hover:bg-[#EAE6DD] text-[#141413] border border-[#E7E3DA] transition-all duration-200"
                      >
                        <Megaphone className="w-3.5 h-3.5 text-[#0F7A5A]" />
                        <span>Boost Sales</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/seller/register"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#141413] hover:bg-[#2A2926] text-white transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>Open Storefront</span>
                      </Link>
                      <Link
                        href="/seller/promote"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#F6F4EF] hover:bg-[#EAE6DD] text-[#141413] border border-[#E7E3DA] transition-all duration-200"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        <span>Advertise Here</span>
                      </Link>
                    </>
                  )}
                </div>

                <span className="text-[11px] text-[#8A847A] font-medium">
                  {listingsResult.total} live items today
                </span>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Visual Bento Grid */}
          <div className="lg:col-span-5 min-w-0 grid grid-cols-2 gap-3.5">
            {/* Tall Spotlight Photo Tile */}
            {spotlightItem ? (
              <Link
                href={`/listings/${spotlightItem.slug}`}
                className="relative col-span-1 row-span-2 rounded-[28px] overflow-hidden min-h-[260px] sm:min-h-[340px] bg-[#EAE6DD] border border-[#E7E3DA] shadow-card hover:shadow-card-hover transition-all duration-300 group"
              >
                {spotlightItem.primary_image_path ? (
                  <FadeImage
                    src={spotlightItem.primary_image_path}
                    alt={spotlightItem.title}
                    fill
                    sizes="(max-width: 1024px) 50vw, 22vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    priority
                  />
                ) : (
                  <div className="w-full h-full hero-mesh" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/90 backdrop-blur-md text-[#141413] shadow-sm">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  <span>Spotlight</span>
                </div>
                <div className="absolute bottom-3 left-3 right-3 z-10 rounded-2xl bg-white/90 backdrop-blur-md p-3 border border-white/60 shadow-sm">
                  <p className="text-[11px] font-medium text-[#57534E] truncate">
                    {spotlightItem.seller_store_name}
                  </p>
                  <p className="text-xs font-semibold text-[#141413] line-clamp-1 mt-0.5">
                    {spotlightItem.title}
                  </p>
                  <p className="font-display text-sm font-bold text-[#0F7A5A] mt-0.5 tabular-nums">
                    {formatPrice(spotlightItem.price, spotlightItem.currency, false)}
                  </p>
                </div>
              </Link>
            ) : (
              <div className="col-span-1 row-span-2 rounded-[28px] hero-mesh text-white p-5 flex flex-col justify-between min-h-[260px] shadow-card">
                <span className="inline-flex self-start px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/15 backdrop-blur-md">
                  Campus Pick
                </span>
                <div>
                  <p className="font-display text-lg font-bold leading-snug">
                    Hall Discovery Made Simple
                  </p>
                  <p className="text-xs text-white/75 mt-1">
                    Verified student sellers at your doorstep.
                  </p>
                </div>
              </div>
            )}

            {/* Top-Right Photo Tile */}
            {secondaryItem ? (
              <Link
                href={`/listings/${secondaryItem.slug}`}
                className="relative rounded-[24px] overflow-hidden min-h-[155px] bg-[#EAE6DD] border border-[#E7E3DA] shadow-card hover:shadow-card-hover transition-all duration-300 group"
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
                  <div className="w-full h-full bg-[#EFECE4]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-display font-bold bg-white/90 backdrop-blur-md text-[#141413] shadow-sm tabular-nums">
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
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A847A]">
                  Zero Fees
                </span>
                <p className="font-display text-sm font-bold text-[#141413]">
                  Direct WhatsApp ordering with hall sellers.
                </p>
              </div>
            )}

            {/* Bottom-Right Dark Ink Stats & Stores Tile */}
            <Link
              href={viewer.isAuthenticated ? '/seller' : '/seller/register'}
              className="rounded-[24px] hero-mesh text-white p-4 sm:p-5 flex flex-col justify-between min-h-[155px] shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 group"
            >
              <div className="flex items-center justify-between">
                <div className="flex -space-x-2">
                  {storefronts.slice(0, 4).map((store) => (
                    <div
                      key={store.id}
                      className="relative w-7 h-7 rounded-full bg-white/15 border-2 border-[#111827] overflow-hidden flex items-center justify-center text-[11px] font-semibold"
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
                  {viewer.isAuthenticated ? 'Manage your storefront' : 'Launch your store in 2 mins'}
                </p>
              </div>
            </Link>
          </div>
        </section>
      ) : (
        /* Streamlined Search Header when Filtering/Searching */
        <section className="surface-card p-5 sm:p-6 space-y-4 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#8A847A]">
                {activeHallObj ? activeHallObj.name : 'University of Ghana · All Halls'}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#141413]">
                {q ? `Search: "${q}"` : pageTitle}
              </h1>
            </div>
            <Link
              href="/"
              className="text-xs font-medium text-[#57534E] hover:text-[#141413] px-3 py-1.5 rounded-full bg-[#F6F4EF] border border-[#E7E3DA] transition-colors"
            >
              Reset filters
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="h-12 bg-[#F6F4EF] rounded-full border border-[#E7E3DA] animate-pulse" />
            }
          >
            <SearchBar />
          </Suspense>
        </section>
      )}

      {/* Hall & Category Filter Strips */}
      <div className="animate-fade-up space-y-2">
        {halls.length > 1 && (
          <Suspense
            fallback={
              <div className="h-8 bg-[#F6F4EF] rounded-full border border-[#E7E3DA] animate-pulse" />
            }
          >
            <HallChips halls={halls} activeHall={hall} />
          </Suspense>
        )}
        <Suspense
          fallback={
            <div className="h-9 bg-white/70 rounded-full border border-[#E7E3DA] animate-pulse" />
          }
        >
          <CategoryChips categories={categories} activeCategory={category} />
        </Suspense>
      </div>

      {/* Horizontal Verified Hall Stores Creator Strip */}
      {storefronts.length > 0 && (
        <section aria-label="Verified hall stores" className="space-y-3 animate-fade-up min-w-0 max-w-full">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#141413] truncate">
                Hall Storefronts
              </h2>
              <span className="text-xs text-[#8A847A] shrink-0">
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
                className="text-xs text-[#57534E] hover:text-[#141413] font-medium inline-flex items-center gap-1 transition-colors"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
              <Link
                href="/seller/promote"
                className="hidden sm:inline-flex text-xs text-[#141413] hover:text-[#0F7A5A] font-medium items-center gap-1 transition-colors"
              >
                <Megaphone className="w-3.5 h-3.5 text-[#0F7A5A]" />
                <span>Feature your store</span>
              </Link>
            </div>
          </div>

          <div className="flex items-stretch gap-3 w-full max-w-full overflow-x-auto pb-2 no-scrollbar stagger-children">
            {storefronts.map((store) => {
              const featured = isFeaturedActive(store.is_featured, store.featured_until);
              const statusDotColor =
                store.store_status === 'CLOSED'
                  ? 'bg-neutral-400'
                  : store.store_status === 'PRE_ORDER'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';
              const statusLabel =
                store.store_status === 'CLOSED'
                  ? 'Closed'
                  : store.store_status === 'PRE_ORDER'
                    ? 'Pre-Order'
                    : 'Open Now';

              return (
                <Link
                  key={store.id}
                  href={`/store/${store.storefront_slug}`}
                  className={`w-40 sm:w-44 shrink-0 rounded-2xl p-3.5 flex flex-col justify-between gap-2.5 transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover shadow-card border ${
                    featured
                      ? 'bg-amber-50/45 border-amber-300/90 ring-1 ring-amber-200/70'
                      : 'bg-white border-[#E7E3DA] hover:border-[#141413]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="relative w-11 h-11 shrink-0">
                      <div className="relative w-11 h-11 rounded-2xl bg-[#141413] text-white flex items-center justify-center text-sm font-display font-bold overflow-hidden ring-1 ring-black/5">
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
                        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${statusDotColor}`}
                      />
                    </div>

                    {featured ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900 bg-amber-100/90 px-2 py-0.5 rounded-full">
                        <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                        Featured
                      </span>
                    ) : (
                      <BadgeCheck className="w-4 h-4 text-[#0F7A5A] shrink-0" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-[#141413] truncate">
                      {store.store_name}
                    </p>
                    <p className="text-[11px] text-[#8A847A] font-medium mt-0.5 truncate">
                      {statusLabel}
                      {store.hall_name ? ` · ${store.hall_name.replace(/\s+Hall$/i, '')}` : ''}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Listing Feed (Grid / List Toggle + Sort) */}
      <ListingFeed
        listings={listingsResult.data}
        title={pageTitle}
        total={listingsResult.total}
        searchQuery={q}
        currentSort={sort}
        emptyMessage={
          q
            ? `No items found matching "${q}". Try another search term.`
            : 'No items currently available in this category. Check back soon.'
        }
      />

      {/* Warm Editorial Bento Split Bottom Card */}
      {viewer.isAuthenticated ? (
        <section
          aria-label="Grow your storefront"
          className="mt-8 bg-white border border-[#E7E3DA] rounded-[30px] shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-w-0"
        >
          <div className="lg:col-span-7 min-w-0 p-6 sm:p-9 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-[#F6F4EF] text-[#141413] border border-[#E7E3DA]">
                <Megaphone className="w-3.5 h-3.5 text-[#0F7A5A]" />
                <span>Hall Growth &amp; Spotlights</span>
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141413] leading-[1.12]">
                Get more buyers for{' '}
                <span className="font-serif italic font-normal text-[#0F7A5A]">
                  {viewer.seller?.store_name ?? 'your storefront'}
                </span>
              </h3>
              <p className="text-sm sm:text-[15px] text-[#57534E] leading-relaxed font-normal max-w-xl">
                Pin your products to the top of campus hall feeds or spotlight your store in the Hall Storefronts bar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/seller/promote"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#141413] hover:bg-[#2A2926] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shadow-xs"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>View Ad Packages</span>
              </Link>
              <a
                href={adminAdUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-[#0F8A68] to-[#0B6E52] hover:from-[#0B6E52] hover:to-[#075E54] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Pay Admin</span>
              </a>
              <Link
                href="/seller/listings/new"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium text-[#141413] bg-[#F6F4EF] hover:bg-[#EFECE4] border border-[#E7E3DA] transition-all duration-200"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Post Item</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 min-w-0 bg-[#EFECE4]/70 border-t lg:border-t-0 lg:border-l border-[#E7E3DA] p-6 sm:p-8 flex flex-col justify-center gap-3">
            <div className="rounded-2xl bg-white border border-[#E7E3DA] p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Featured Product Boost</span>
                </span>
                <span className="text-[11px] font-semibold text-[#0F7A5A] bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  3 Days
                </span>
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Keep your fastest-moving meals or gadgets pinned at the top of hall searches.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#E7E3DA] p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                  <Store className="w-3.5 h-3.5 text-[#0F7A5A]" />
                  <span>Top Storefront Spotlight</span>
                </span>
                <span className="text-[11px] font-semibold text-amber-900 bg-amber-100/80 px-2.5 py-0.5 rounded-full">
                  7 Days
                </span>
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Appear first in the verified Hall Storefronts strip across UG campus halls.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-label="Start selling on UG Campus"
          className="mt-8 bg-white border border-[#E7E3DA] rounded-[30px] shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-w-0"
        >
          <div className="lg:col-span-7 min-w-0 p-6 sm:p-9 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-[#F6F4EF] text-[#141413] border border-[#E7E3DA]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span>Student Sellers &middot; Free Storefront</span>
              </span>

              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141413] leading-[1.12]">
                Selling on{' '}
                <span className="font-serif italic font-normal text-[#0F7A5A]">
                  UG Campus?
                </span>
              </h3>

              <p className="text-sm sm:text-[15px] text-[#57534E] leading-relaxed font-normal max-w-xl">
                Launch your clean storefront link in under two minutes, share a 9:16 WhatsApp Status flyer, and accept direct student orders.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {['Free Store Link', '9:16 Status Flyers', '0% Commission'].map((perk) => (
                  <span
                    key={perk}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-[#F6F4EF] text-[#141413] border border-[#E7E3DA]"
                  >
                    <CheckCircle2 className="w-3 h-3 text-[#0F7A5A]" />
                    <span>{perk}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/seller/register"
                className="group inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#141413] hover:bg-[#2A2926] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shadow-xs"
              >
                <span>Open Your Storefront</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/seller/promote"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium text-[#141413] bg-[#F6F4EF] hover:bg-[#EFECE4] border border-[#E7E3DA] transition-all duration-200"
              >
                <Megaphone className="w-3.5 h-3.5 text-[#0F7A5A]" />
                <span>Ad Pricing</span>
              </Link>
            </div>
          </div>

          {/* Right 5 Cols: Warm Stone Preview Panel */}
          <div className="lg:col-span-5 min-w-0 bg-[#EFECE4]/70 border-t lg:border-t-0 lg:border-l border-[#E7E3DA] p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="rounded-2xl bg-white border border-[#E7E3DA] p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#141413] text-white flex items-center justify-center font-display font-bold text-xs shrink-0">
                    JH
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#141413] truncate">
                      Your Hall Store
                    </p>
                    <p className="text-[11px] font-mono text-[#8A847A] truncate">
                      /store/you
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#0F7A5A] border border-emerald-200/80 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Open Now
                </span>
              </div>

              <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/70 p-3 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#0F7A5A]">
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="w-3 h-3" />
                    Direct Order Ping
                  </span>
                  <span className="text-[#8A847A] font-normal normal-case">WhatsApp</span>
                </div>
                <p className="text-xs text-[#141413] leading-snug">
                  &ldquo;Hi! Is 1x Jollof + Zobo available at Porter&apos;s Lodge?&rdquo;
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white border border-[#E7E3DA] px-4 py-3 shadow-2xs">
                <p className="font-display text-lg font-bold text-[#141413] tabular-nums">
                  &lt; 2 min
                </p>
                <p className="text-[11px] text-[#8A847A]">Storefront setup</p>
              </div>
              <div className="rounded-2xl bg-white border border-[#E7E3DA] px-4 py-3 shadow-2xs">
                <p className="font-display text-lg font-bold text-[#0F7A5A] tabular-nums">
                  100%
                </p>
                <p className="text-[11px] text-[#8A847A]">Direct WhatsApp</p>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
