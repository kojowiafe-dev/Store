import React from 'react';
import Link from 'next/link';
import { MapPin, Sparkles } from 'lucide-react';
import { isFeaturedActive } from '@/lib/constants';
import { formatPrice } from '@/lib/utils';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { StatusBadge } from '@/components/ui/Badge';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { BookmarkButton } from './BookmarkButton';
import { WhatsAppContactButton } from './WhatsAppContactButton';
import type { PublicListingCardDTO } from '@/types/api.types';
import { FadeImage } from '@/components/ui/FadeImage';

interface ListingCardProps {
  listing: PublicListingCardDTO;
  whatsappNumber?: string;
  adsEnabled?: boolean;
}

export function ListingCard({
  listing,
  whatsappNumber,
  adsEnabled = false,
}: ListingCardProps) {
  const resolvedWhatsapp = whatsappNumber ?? listing.whatsapp_number;
  const whatsappUrl = resolvedWhatsapp
    ? buildWhatsAppUrl({
        whatsappNumber: resolvedWhatsapp,
        productTitle: listing.title,
        storeName: listing.seller_store_name,
      })
    : null;

  const locationLabel = listing.primary_pickup_spot
    ? listing.primary_pickup_spot.replace(/^Jean Nelson\s+/i, '')
    : listing.hall_name.replace(/\s+Hall$/i, '');
  const featured =
    adsEnabled && isFeaturedActive(listing.is_featured, listing.featured_until);
  const storeDotClass =
    listing.store_status === 'CLOSED'
      ? 'bg-neutral-400'
      : listing.store_status === 'PRE_ORDER'
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  return (
    <article className="group flex flex-col">
      {/* Photography-First Container */}
      <Link
        href={`/listings/${listing.slug}`}
        className={`relative block aspect-[4/5] rounded-[22px] bg-surface-sunken overflow-hidden shadow-card group-hover:shadow-card-hover transition-all duration-300 ease-out ring-1 ${
          featured ? 'ring-amber-300/80' : 'ring-black/[0.05]'
        }`}
      >
        {listing.primary_image_path ? (
          <>
            <FadeImage
              src={listing.primary_image_path}
              alt={listing.title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 via-black/10 to-transparent opacity-70 group-hover:opacity-90 transition-opacity duration-300" />
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-ink-subtle bg-surface-muted p-3 text-center select-none">
            <div className="w-10 h-10 rounded-full bg-surface border border-line flex items-center justify-center mb-1.5 shadow-2xs">
              <CategoryIcon slug={listing.category_slug} className="w-4 h-4 text-ink-muted" />
            </div>
            <span className="text-[11px] uppercase tracking-wider text-ink-muted font-semibold truncate max-w-[90%]">
              {listing.category_name}
            </span>
          </div>
        )}

        {/* Top Floating Status & Bookmark */}
        <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1.5">
          <StatusBadge status={listing.availability_status} />
          {featured && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-950 dark:text-amber-300 bg-amber-100/95 dark:bg-amber-400/15 backdrop-blur-md border border-amber-200/80 dark:border-amber-400/25 px-2 py-0.5 rounded-full shadow-sm">
              <Sparkles className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
              <span>Featured</span>
            </span>
          )}
        </div>
        <div className="absolute top-2.5 right-2.5 z-10">
          <BookmarkButton listingId={listing.id} />
        </div>

        {/* Bottom Location Pill */}
        <div className="absolute bottom-2.5 left-2.5 z-10 max-w-[85%]">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface/90 backdrop-blur-md text-ink shadow-sm">
            <MapPin className="w-2.5 h-2.5 text-accent shrink-0" />
            <span className="truncate">{locationLabel}</span>
          </span>
        </div>
      </Link>

      {/* Airy Editorial Info Stack */}
      <div className="pt-3 px-0.5 flex-1 flex flex-col space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-subtle min-w-0">
          <Link
            href={`/store/${listing.storefront_slug}`}
            className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-ink truncate min-w-0 transition-colors"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${storeDotClass}`}
              title={
                listing.store_status === 'CLOSED'
                  ? 'Store closed'
                  : listing.store_status === 'PRE_ORDER'
                    ? 'Pre-order'
                    : 'Open now'
              }
            />
            <span className="truncate">{listing.seller_store_name}</span>
          </Link>
          <span className="text-[11px] uppercase tracking-wider font-medium text-ink-subtle shrink-0 hidden sm:inline">
            {listing.category_name.split('&')[0].trim()}
          </span>
        </div>

        <Link href={`/listings/${listing.slug}`} className="block">
          <h3 className="font-semibold text-ink text-[13px] sm:text-sm line-clamp-2 leading-snug min-h-[2.2rem] sm:min-h-[2.45rem] group-hover:text-accent transition-colors">
            {listing.title}
          </h3>
        </Link>

        <div className="mt-auto pt-1 flex items-center justify-between gap-2">
          <p className="font-display text-base sm:text-lg font-bold text-ink tracking-tight tabular-nums truncate">
            {formatPrice(listing.price, listing.currency, listing.price_negotiable)}
          </p>

          <WhatsAppContactButton
            listingId={listing.id}
            whatsappUrl={whatsappUrl}
            size="sm"
            label="Chat"
            className="shrink-0"
          />
        </div>
      </div>
    </article>
  );
}
