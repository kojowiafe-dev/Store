import React, { Suspense } from 'react';
import Link from 'next/link';
import {
  Store,
  Megaphone,
  MessageCircle,
  Plus,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { getActiveCategories } from '@/repositories/category.repository';
import { getActiveHalls } from '@/repositories/hall.repository';
import { getMarketplaceListings } from '@/repositories/listing.repository';
import { getApprovedStorefronts } from '@/repositories/seller.repository';
import { getCurrentViewer } from '@/lib/viewer';
import { isAdsEnabled } from '@/lib/platform-settings';
import { buildAdminAdWhatsAppUrl } from '@/lib/whatsapp';
import { SponsoredPopupSlot } from '@/components/ads/SponsoredPopupSlot';
import { SearchBar } from '@/components/search/SearchBar';
import { AboutIntroStrip } from '@/components/home/AboutIntroStrip';
import { CategoryChips } from '@/components/search/CategoryChips';
import { HallChips } from '@/components/search/HallChips';
import {
  HeroTiles,
  HeroTilesSkeleton,
  HomeFeed,
  HomeFeedSkeleton,
  LiveItemsCount,
  StorefrontStrip,
  StorefrontStripSkeleton,
} from '@/components/home/HomeAsyncSections';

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

  // Start the slow queries now, but only block the page shell on the small
  // ones the hero/search/chips need. Listings + storefronts stream in below.
  const listingsPromise = getMarketplaceListings({
    q,
    category,
    hall,
    sort,
    page,
    limit: 24,
  });
  const storefrontsPromise = getApprovedStorefronts(10, hall);
  const [categories, halls, viewer, adsEnabled] = await Promise.all([
    getActiveCategories(),
    getActiveHalls(),
    getCurrentViewer(),
    isAdsEnabled(),
  ]);
  const feedKey = JSON.stringify({ q, category, hall, sort, page });

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const activeHallObj = halls.find((h) => h.slug === hall);
  const pageTitle = activeCategoryObj ? activeCategoryObj.name : 'Campus Finds';
  const isDefaultExplore = !q && category === 'all' && hall === 'all';

  const adminAdUrl = buildAdminAdWhatsAppUrl({
    storeName: viewer.seller?.store_name,
    storefrontSlug: viewer.seller?.storefront_slug,
  });

  return (
    <div className="space-y-7 sm:space-y-9 min-w-0">
      {/* First-time visitors (logged out, no filters): a nudge to /about */}
      {isDefaultExplore && !viewer.isAuthenticated && <AboutIntroStrip />}

      {/* Asymmetric 12-Col Bento Hero on Default Explore View */}
      {isDefaultExplore ? (
        <section
          aria-label="Campus Store Discovery Hero"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch animate-fade-up min-w-0"
        >
          {/* Left 7 Cols: Editorial Typography + Integrated Search (transparent glass card) */}
          <div className="lg:col-span-7 min-w-0 surface-glass hero-mesh-soft border border-line/70 p-5 sm:p-8 lg:p-9 flex flex-col justify-between gap-6 relative overflow-hidden">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-canvas text-ink border border-line">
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

              <h1 className="font-display text-[2.15rem] sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.04] text-ink">
                Student brands,{' '}
                <span className="font-serif italic font-normal text-gradient-green-ink">
                  curated
                </span>{' '}
                services &amp; everyday finds — right on campus.
              </h1>

              <p className="text-base sm:text-lg text-ink-muted font-semibold leading-relaxed max-w-xl">
                Discover student sellers across your hall and campus, and reach
                them directly on WhatsApp — zero middlemen.
              </p>
            </div>

            <div className="space-y-4">
              <Suspense
                fallback={
                  <div className="h-12 bg-canvas rounded-full border border-line animate-pulse" />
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
                        className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>My Dashboard</span>
                      </Link>
                      {adsEnabled && (
                        <Link
                          href="/seller/promote"
                          className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-ink transition-all duration-200"
                        >
                          <Megaphone className="w-3.5 h-3.5 text-accent" />
                          <span>Boost Sales</span>
                        </Link>
                      )}
                    </>
                  ) : (
                    <>
                      <Link
                        href="/seller/register"
                        className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>Open Storefront</span>
                      </Link>
                      {adsEnabled && (
                        <Link
                          href="/seller/promote"
                          className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-ink transition-all duration-200"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span>Advertise Here</span>
                        </Link>
                      )}
                    </>
                  )}
                </div>

                <Suspense fallback={<span className="h-3 w-24" />}>
                  <LiveItemsCount listingsPromise={listingsPromise} />
                </Suspense>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Visual Bento Grid */}
          <Suspense fallback={<HeroTilesSkeleton />}>
            <HeroTiles
              listingsPromise={listingsPromise}
              storefrontsPromise={storefrontsPromise}
              isAuthenticated={viewer.isAuthenticated}
              adsEnabled={adsEnabled}
            />
          </Suspense>
        </section>
      ) : (
        /* Streamlined Search Header when Filtering/Searching */
        <section className="surface-card p-5 sm:p-6 space-y-4 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-ink-subtle">
                {activeHallObj
                  ? activeHallObj.name
                  : 'University of Ghana · All Halls'}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink">
                {q ? `Search: "${q}"` : pageTitle}
              </h1>
            </div>
            <Link
              href="/"
              className="text-xs font-medium text-ink-muted hover:text-ink px-3 py-1.5 rounded-full bg-canvas border border-line transition-colors"
            >
              Reset filters
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="h-12 bg-canvas rounded-full border border-line animate-pulse" />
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
              <div className="h-8 bg-canvas rounded-full border border-line animate-pulse" />
            }
          >
            <HallChips halls={halls} activeHall={hall} />
          </Suspense>
        )}
        <Suspense
          fallback={
            <div className="h-9 bg-surface/70 rounded-full border border-line animate-pulse" />
          }
        >
          <CategoryChips categories={categories} activeCategory={category} />
        </Suspense>
      </div>

      {/* Horizontal Verified Hall Stores Creator Strip */}
      <Suspense key={`stores-${hall}`} fallback={<StorefrontStripSkeleton />}>
        <StorefrontStrip
          storefrontsPromise={storefrontsPromise}
          halls={halls}
          activeHallObj={activeHallObj}
          adsEnabled={adsEnabled}
        />
      </Suspense>

      {/* Main Listing Feed: keyed by filters so only the grid re-suspends */}
      <Suspense key={feedKey} fallback={<HomeFeedSkeleton />}>
        <HomeFeed
          listingsPromise={listingsPromise}
          title={pageTitle}
          q={q}
          sort={sort}
          adsEnabled={adsEnabled}
        />
      </Suspense>

      {/* Warm Editorial Bento Split Bottom Card */}
      {viewer.isAuthenticated ? (
        adsEnabled ? (
          <section
            aria-label="Grow your storefront"
            className="mt-8 bg-surface border border-line rounded-[30px] shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-w-0"
          >
            <div className="lg:col-span-7 min-w-0 p-6 sm:p-9 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-canvas text-ink border border-line">
                  <Megaphone className="w-3.5 h-3.5 text-accent" />
                  <span>Hall Growth &amp; Spotlights</span>
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-[1.12]">
                  Get more buyers for{' '}
                  <span className="font-serif italic font-normal text-accent">
                    {viewer.seller?.store_name ?? 'your storefront'}
                  </span>
                </h3>
                <p className="text-sm sm:text-[15px] text-ink-muted leading-relaxed font-normal max-w-xl">
                  Pin your products to the top of campus hall feeds or spotlight
                  your store in the Hall Storefronts bar.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/seller/promote"
                  className="btn-primary inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shadow-xs"
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>View Ad Packages</span>
                </Link>
                <a
                  href={adminAdUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-green inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Pay Admin</span>
                </a>
                <Link
                  href="/seller/listings/new"
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium text-ink transition-all duration-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Post Item</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 min-w-0 bg-surface-muted/70 border-t lg:border-t-0 lg:border-l border-line p-6 sm:p-8 flex flex-col justify-center gap-3">
              <div className="rounded-2xl bg-surface border border-line p-4 shadow-2xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Featured Product Boost</span>
                  </span>
                  <span className="text-[11px] font-semibold text-accent bg-emerald-50 dark:bg-emerald-400/10 px-2.5 py-0.5 rounded-full">
                    3 Days
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Keep your fastest-moving meals or gadgets pinned at the top of
                  hall searches.
                </p>
              </div>

              <div className="rounded-2xl bg-surface border border-line p-4 shadow-2xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Store className="w-3.5 h-3.5 text-accent" />
                    <span>Top Storefront Spotlight</span>
                  </span>
                  <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-400/15 px-2.5 py-0.5 rounded-full">
                    7 Days
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Appear first in the verified Hall Storefronts strip across UG
                  campus halls.
                </p>
              </div>
            </div>
          </section>
        ) : null
      ) : (
        <section
          aria-label="Start selling on UG Campus"
          className="mt-8 bg-surface border border-line rounded-[30px] shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-w-0"
        >
          <div className="lg:col-span-7 min-w-0 p-6 sm:p-9 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-canvas text-ink border border-line">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span>Student Sellers &middot; Free Storefront</span>
              </span>

              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-[1.12]">
                Selling on{' '}
                <span className="font-serif italic font-normal text-accent">
                  UG Campus?
                </span>
              </h3>

              <p className="text-sm sm:text-[15px] text-ink-muted leading-relaxed font-normal max-w-xl">
                Launch your clean storefront link in under two minutes, share a
                9:16 WhatsApp Status flyer, and accept direct student orders.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {['Free Store Link', '9:16 Status Flyers', '0% Commission'].map(
                  (perk) => (
                    <span
                      key={perk}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-canvas text-ink border border-line"
                    >
                      <CheckCircle2 className="w-3 h-3 text-accent" />
                      <span>{perk}</span>
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/seller/register"
                className="btn-primary group inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] shadow-xs"
              >
                <span>Open Your Storefront</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              {adsEnabled && (
                <Link
                  href="/seller/promote"
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium text-ink transition-all duration-200"
                >
                  <Megaphone className="w-3.5 h-3.5 text-accent" />
                  <span>Ad Pricing</span>
                </Link>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Warm Stone Preview Panel */}
          <div className="lg:col-span-5 min-w-0 bg-surface-muted/70 border-t lg:border-t-0 lg:border-l border-line p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="rounded-2xl bg-surface border border-line p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-ink text-on-ink flex items-center justify-center font-display font-bold text-xs shrink-0">
                    JH
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">
                      Your Hall Store
                    </p>
                    <p className="text-[11px] font-mono text-ink-subtle truncate">
                      /store/you
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-400/10 text-accent border border-emerald-200/80 dark:border-emerald-400/25 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Open Now
                </span>
              </div>

              <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-400/10 border border-emerald-200/70 dark:border-emerald-400/25 p-3 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-accent">
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="w-3 h-3" />
                    Direct Order Ping
                  </span>
                  <span className="text-ink-subtle font-normal normal-case">
                    WhatsApp
                  </span>
                </div>
                <p className="text-xs text-ink leading-snug">
                  &ldquo;Hi! Is 1x Jollof + Zobo available at Porter&apos;s
                  Lodge?&rdquo;
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface border border-line px-4 py-3 shadow-2xs">
                <p className="font-display text-lg font-bold text-ink tabular-nums">
                  &lt; 2 min
                </p>
                <p className="text-[11px] text-ink-subtle">Storefront setup</p>
              </div>
              <div className="rounded-2xl bg-surface border border-line px-4 py-3 shadow-2xs">
                <p className="font-display text-lg font-bold text-accent tabular-nums">
                  100%
                </p>
                <p className="text-[11px] text-ink-subtle">Direct WhatsApp</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Paid hall-banner ad: a dismissible corner card, only while ads are on */}
      {adsEnabled && (
        <Suspense fallback={null}>
          <SponsoredPopupSlot />
        </Suspense>
      )}
    </div>
  );
}
