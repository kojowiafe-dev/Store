import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Clock,
  GraduationCap,
  MapPin,
  MessageCircle,
  Package,
  Search,
  Sparkles,
  Store,
} from 'lucide-react';
import { isFeaturedActive } from '@/lib/constants';
import { isAdsEnabled } from '@/lib/platform-settings';
import { buildDirectStoreWhatsAppUrl } from '@/lib/whatsapp';
import { getActiveHalls } from '@/repositories/hall.repository';
import { getStorefrontDirectory } from '@/repositories/seller.repository';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Student Storefronts | Campus Store',
  description:
    'Browse verified University of Ghana student storefronts, filter by hall or open status, and chat directly on WhatsApp.',
};

interface StoresPageProps {
  searchParams: Promise<{
    q?: string;
    hall?: string;
    status?: string;
  }>;
}

const STATUS_TABS = [
  { key: 'all', label: 'All Stores' },
  { key: 'open', label: 'Open Now' },
  { key: 'pre_order', label: 'Pre-Order' },
  { key: 'verified', label: 'UG Verified' },
  { key: 'featured', label: 'Featured' },
] as const;

export default async function StoresDirectoryPage({ searchParams }: StoresPageProps) {
  const resolved = await searchParams;
  const q = resolved.q?.trim() ?? '';
  const hall = resolved.hall?.trim() || 'all';
  const adsEnabled = await isAdsEnabled();
  const rawStatus = resolved.status?.trim() || 'all';
  const status = !adsEnabled && rawStatus === 'featured' ? 'all' : rawStatus;
  const visibleStatusTabs = adsEnabled
    ? STATUS_TABS
    : STATUS_TABS.filter((tab) => tab.key !== 'featured');

  const [storefronts, halls] = await Promise.all([
    getStorefrontDirectory({ q, hall, status }),
    getActiveHalls(),
  ]);

  const activeHallObj = halls.find((h) => h.slug === hall);
  const scopeLabel = activeHallObj
    ? activeHallObj.name
    : halls.length === 1
      ? halls[0].name
      : 'University of Ghana Campus';

  const buildFilterHref = (overrides: { hall?: string; status?: string; q?: string }) => {
    const nextHall = overrides.hall ?? hall;
    const nextStatus = overrides.status ?? status;
    const nextQ = overrides.q !== undefined ? overrides.q : q;

    const params = new URLSearchParams();
    if (nextQ) params.set('q', nextQ);
    if (nextHall && nextHall !== 'all') params.set('hall', nextHall);
    if (nextStatus && nextStatus !== 'all') params.set('status', nextStatus);
    const qs = params.toString();
    return qs ? `/stores?${qs}` : '/stores';
  };

  const hasFilters = Boolean(q) || hall !== 'all' || status !== 'all';

  return (
    <div className="space-y-6 sm:space-y-8 min-w-0 animate-fade-up">
      {/* Header & Search Controls */}
      <section className="surface-card p-5 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Explore</span>
          </Link>

          <Link
            href="/seller/register"
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Open Your Storefront</span>
          </Link>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium bg-canvas text-ink border border-line">
              <MapPin className="w-3 h-3 text-accent" />
              <span>{scopeLabel}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Student Storefronts{' '}
              <span className="text-ink-subtle font-normal text-lg sm:text-xl tabular-nums">
                ({storefronts.length})
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted max-w-xl leading-relaxed">
              Discover verified student brands, everyday finds, accessories, and campus services. Message any seller directly on WhatsApp.
            </p>
          </div>

          <form
            method="GET"
            action="/stores"
            className="flex items-center gap-2 w-full lg:w-auto"
          >
            {hall !== 'all' && <input type="hidden" name="hall" value={hall} />}
            {status !== 'all' && <input type="hidden" name="status" value={status} />}
            <div className="relative flex items-center flex-1 lg:w-64">
              <Search className="absolute left-3.5 w-4 h-4 text-ink-subtle pointer-events-none" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search store, pickup spot, bio..."
                className="w-full text-xs sm:text-sm pl-9 pr-3.5 py-2.5 rounded-full border border-line-strong bg-canvas/60 focus:bg-surface focus:outline-none focus:border-ink"
              />
            </div>
            <button
              type="submit"
              className="btn-primary px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>
        </div>

        {/* Status & Hall Filter Strips */}
        <div className="space-y-2.5 pt-2 border-t border-line">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar max-w-full">
            {visibleStatusTabs.map((tab) => {
              const isActive = status === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={buildFilterHref({ status: tab.key })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-ink text-on-ink border-ink'
                      : 'bg-canvas text-ink-muted border-line hover:text-ink'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
            {hasFilters && (
              <Link
                href="/stores"
                className="px-3 py-1.5 rounded-full text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-400/10 border border-rose-200 dark:border-rose-400/25 hover:bg-rose-100/70 dark:hover:bg-rose-400/15 transition-colors whitespace-nowrap shrink-0 ml-auto"
              >
                Reset filters
              </Link>
            )}
          </div>

          {halls.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar max-w-full">
              <Link
                href={buildFilterHref({ hall: 'all' })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  hall === 'all'
                    ? 'bg-[#0F7A5A] text-white border-accent'
                    : 'bg-surface text-ink-muted border-line hover:border-accent/40'
                }`}
              >
                <Building2 className="w-3 h-3" />
                <span>All UG Halls</span>
              </Link>
              {halls.map((h) => {
                const isActive = hall === h.slug;
                return (
                  <Link
                    key={h.id}
                    href={buildFilterHref({ hall: h.slug })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#0F7A5A] text-white border-accent'
                        : 'bg-surface text-ink-muted border-line hover:border-accent/40'
                    }`}
                  >
                    <Building2 className="w-3 h-3" />
                    <span>{h.name}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Storefront Grid */}
      {storefronts.length === 0 ? (
        <section className="surface-card p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-canvas border border-line flex items-center justify-center mx-auto text-ink-subtle">
            <Store className="w-6 h-6" strokeWidth={1.6} />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-ink">
              No storefronts match your filters
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
              Try clearing your search or filters, or open your own storefront in under two minutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {hasFilters && (
              <Link
                href="/stores"
                className="btn-secondary px-4 py-2 rounded-full text-xs font-semibold text-ink"
              >
                Reset filters
              </Link>
            )}
            <Link
              href="/seller/register"
              className="btn-primary px-4 py-2 rounded-full text-xs font-semibold"
            >
              Open Your Storefront
            </Link>
          </div>
        </section>
      ) : (
        <section
          aria-label="Campus storefronts directory"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
        >
          {storefronts.map((store) => {
            const featured =
              adsEnabled && isFeaturedActive(store.is_featured, store.featured_until);
            const statusDotClass =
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
            const whatsappUrl = store.whatsapp_number
              ? buildDirectStoreWhatsAppUrl({
                  whatsappNumber: store.whatsapp_number,
                  storeName: store.store_name,
                })
              : null;

            return (
              <article
                key={store.id}
                className={`rounded-3xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover shadow-card border ${
                  featured
                    ? 'bg-amber-50/35 dark:bg-amber-400/10 border-amber-300/90 dark:border-amber-400/40 ring-1 ring-amber-200/70 dark:ring-amber-400/25'
                    : 'bg-surface border-line hover:border-ink/25'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Card Top Identity */}
                  <div className="flex items-start gap-3.5">
                    <Link
                      href={`/store/${store.storefront_slug}`}
                      className="relative w-12 h-12 shrink-0"
                    >
                      <div className="relative w-12 h-12 rounded-2xl bg-ink text-on-ink flex items-center justify-center font-display font-bold text-base overflow-hidden ring-1 ring-black/5">
                        {store.storefront_image_url ? (
                          <Image
                            src={store.storefront_image_url}
                            alt={store.store_name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : (
                          store.store_name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <span
                        title={statusLabel}
                        className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-surface ${statusDotClass}`}
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/store/${store.storefront_slug}`}
                          className="font-display text-base font-bold text-ink hover:text-accent truncate transition-colors"
                        >
                          {store.store_name}
                        </Link>
                        <BadgeCheck className="w-4 h-4 text-accent shrink-0" />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-canvas text-ink border border-line">
                          <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass}`} />
                          {statusLabel}
                        </span>
                        {featured && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-400/15 px-2 py-0.5 rounded-full">
                            <Sparkles className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                            Featured
                          </span>
                        )}
                        {store.ug_student_verified && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent bg-emerald-50 dark:bg-emerald-400/10 border border-emerald-200/80 dark:border-emerald-400/25 px-2 py-0.5 rounded-full">
                            <GraduationCap className="w-3 h-3" />
                            UG Verified
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bio */}
                  {store.store_description && (
                    <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                      {store.store_description}
                    </p>
                  )}

                  {/* Metadata Details */}
                  <div className="space-y-1.5 text-xs text-ink-muted">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-accent shrink-0" />
                      <span className="truncate">
                        {store.primary_pickup_spot
                          ? `${store.primary_pickup_spot} · ${store.hall_name}`
                          : store.hall_name}
                      </span>
                    </div>
                    {store.operating_hours_note && (
                      <div className="flex items-center gap-1.5 text-ink-subtle">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{store.operating_hours_note}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 text-ink-subtle">
                      <Package className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {store.active_listings_count}{' '}
                        {store.active_listings_count === 1 ? 'live item' : 'live items'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-line flex items-center gap-2">
                  <Link
                    href={`/store/${store.storefront_slug}`}
                    className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors"
                  >
                    <span>Visit Store</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-green inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
