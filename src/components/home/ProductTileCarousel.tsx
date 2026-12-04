'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Sparkles } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useSlideshow } from '@/components/home/useSlideshow';

export interface HeroProduct {
  id: string;
  slug: string;
  title: string;
  price: number | null;
  currency: string;
  storeName: string;
  imageUrl: string;
}

const SLIDE_MS = 4000;
/** Half a slide out of step with the lifestyle tile, so they never change together. */
const OFFSET_MS = 2000;

/**
 * The hero's square product tile.
 * - `featured`: paid "Featured Product Boost" listings (ads on), labelled as such.
 * - `new`: the newest listings that have a photo, labelled "Just listed".
 * - With no products, an invitation to list one, so the tile is never blank.
 */
export function ProductTileCarousel({
  products,
  kind,
  listHref,
}: {
  products: readonly HeroProduct[];
  kind: 'featured' | 'new';
  listHref: string;
}) {
  const { index, isMounted, pauseHandlers } = useSlideshow({
    count: products.length,
    intervalMs: SLIDE_MS,
    offsetMs: OFFSET_MS,
  });

  if (products.length === 0) {
    return (
      <Link
        href={listHref}
        className="rounded-[24px] surface-editorial border border-line p-4 flex flex-col justify-between min-h-[155px] shadow-card hover:shadow-card-hover transition-shadow duration-300 group"
      >
        <span className="w-8 h-8 rounded-full bg-ink text-on-ink flex items-center justify-center group-hover:scale-105 transition-transform">
          <Plus className="w-4 h-4" />
        </span>
        <div>
          <p className="font-display text-sm sm:text-base font-bold leading-snug text-ink text-balance">
            New listings show up here
          </p>
          <p className="text-[11px] text-ink-muted mt-1">
            Be the first to list something today.
          </p>
        </div>
      </Link>
    );
  }

  const current = products[index];

  return (
    <Link
      href={`/listings/${current.slug}`}
      {...pauseHandlers}
      className="relative rounded-[24px] overflow-hidden min-h-[155px] bg-surface-sunken border border-line shadow-card hover:shadow-card-hover transition-shadow duration-300 group"
    >
      {products.map((p, i) =>
        isMounted(i) ? (
          <Image
            key={p.id}
            src={p.imageUrl}
            alt={i === index ? p.title : ''}
            aria-hidden={i !== index}
            fill
            sizes="(max-width: 1024px) 50vw, 20vw"
            className={`object-cover transition-opacity duration-[900ms] ease-out ${
              i === index ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : null
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

      <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink shadow-sm">
        {kind === 'featured' ? (
          <>
            <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            Featured
          </>
        ) : (
          'Just listed'
        )}
      </span>

      <div
        key={current.id}
        className="absolute bottom-2.5 left-3 right-3 z-10 text-white animate-fade-up"
      >
        <p className="text-[11px] text-white/80 truncate">
          {current.storeName}
        </p>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs font-semibold line-clamp-1 leading-snug">
            {current.title}
          </p>
          <p className="font-display text-xs font-bold tabular-nums shrink-0">
            {formatPrice(current.price, current.currency, false)}
          </p>
        </div>
      </div>
    </Link>
  );
}
