import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Clock } from 'lucide-react';
import { getCategoryBySlug, getActiveCategories } from '@/repositories/category.repository';
import { getMarketplaceListings } from '@/repositories/listing.repository';
import { CategoryChips } from '@/components/search/CategoryChips';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { ListingFeed } from '@/components/listings/ListingFeed';

type SortOption = 'recent' | 'price_asc' | 'price_desc';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}

function parseSort(value: string | undefined): SortOption {
  return value === 'price_asc' || value === 'price_desc' ? value : 'recent';
}

function formatFreshness(hours: number | null): string | null {
  if (hours === null) return null;
  if (hours < 48) return `${hours} hours`;
  const days = Math.round(hours / 24);
  return `${days} days`;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return { title: 'Category Not Found' };
  }

  const title = `${category.name} on UG Campus`;
  const description = `Browse ${category.name.toLowerCase()} sold by verified students across University of Ghana halls. Contact sellers directly on WhatsApp.`;

  return {
    title,
    description,
    alternates: { canonical: `/categories/${category.slug}` },
    openGraph: {
      title,
      description,
      type: 'website',
    },
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const { sort: rawSort, page: rawPage } = await searchParams;
  const sort = parseSort(rawSort);
  const page = rawPage ? parseInt(rawPage, 10) : 1;

  const [category, categories, listingsResult] = await Promise.all([
    getCategoryBySlug(slug),
    getActiveCategories(),
    getMarketplaceListings({ category: slug, sort, page, limit: 24 }),
  ]);

  if (!category) {
    notFound();
  }

  const freshness = formatFreshness(category.default_expiry_hours ?? null);

  return (
    <div className="space-y-6 sm:space-y-8 min-w-0 animate-fade-up">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to all finds</span>
      </Link>

      {/* Category header */}
      <section className="surface-card p-5 sm:p-7 relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 w-56 h-56 rounded-full bg-emerald-100/60 dark:bg-emerald-400/15 blur-3xl"
        />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-night flex items-center justify-center shrink-0 shadow-xs">
            <CategoryIcon slug={category.slug} className="w-6 h-6 text-emerald-300" />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-ink-subtle">
              Category &middot; UG Campus
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              {category.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
              <span className="tabular-nums">
                {listingsResult.total} {listingsResult.total === 1 ? 'live item' : 'live items'}
              </span>
              {freshness && (
                <span className="inline-flex items-center gap-1 text-ink-subtle">
                  <Clock className="w-3 h-3" />
                  Listings stay up for {freshness}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="h-9 bg-surface/70 rounded-full border border-line animate-pulse" />
        }
      >
        <CategoryChips categories={categories} activeCategory={category.slug} />
      </Suspense>

      <ListingFeed
        listings={listingsResult.data}
        title={category.name}
        total={listingsResult.total}
        currentSort={sort}
        emptyMessage={`No ${category.name.toLowerCase()} listed right now. Check back soon — new items are posted daily.`}
      />
    </div>
  );
}
