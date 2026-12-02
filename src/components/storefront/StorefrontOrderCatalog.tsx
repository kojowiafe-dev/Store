'use client';

import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Plus,
  Minus,
  ShoppingBag,
  MessageCircle,
  X,
  MapPin,
  Package,
  ChevronUp,
  ChevronDown,
  Check,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { buildMultiItemOrderWhatsAppUrl } from '@/lib/whatsapp';
import { StatusBadge } from '@/components/ui/Badge';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { BookmarkButton } from '@/components/listings/BookmarkButton';
import type { PublicListingCardDTO } from '@/types/api.types';
import { FadeImage } from '@/components/ui/FadeImage';

interface StorefrontOrderCatalogProps {
  listings: PublicListingCardDTO[];
  storeName: string;
  whatsappNumber: string | null;
  hallName: string;
  pickupSpot?: string | null;
  emptyMessage: string;
}

export function StorefrontOrderCatalog({
  listings,
  storeName,
  whatsappNumber,
  hallName,
  pickupSpot,
  emptyMessage,
}: StorefrontOrderCatalogProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  const increment = (id: string) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(8);
    }
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.min(20, (prev[id] ?? 0) + 1),
    }));
  };

  const decrement = (id: string) => {
    setQuantities((prev) => {
      const current = prev[id] ?? 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: current - 1 };
    });
  };

  const clearOrder = () => {
    setQuantities({});
    setDrawerOpen(false);
  };

  const selectedItems = useMemo(() => {
    return listings
      .filter((item) => (quantities[item.id] ?? 0) > 0)
      .map((item) => ({
        id: item.id,
        title: item.title,
        price: item.price,
        currency: item.currency,
        quantity: quantities[item.id] ?? 0,
      }));
  }, [listings, quantities]);

  const totalCount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const { knownTotal, hasUnpriced } = useMemo(() => {
    let total = 0;
    let unpriced = false;
    for (const item of selectedItems) {
      if (item.price !== null && Number.isFinite(item.price)) {
        total += item.price * item.quantity;
      } else {
        unpriced = true;
      }
    }
    return { knownTotal: total, hasUnpriced: unpriced };
  }, [selectedItems]);

  const orderWhatsAppUrl = useMemo(
    () =>
      whatsappNumber
        ? buildMultiItemOrderWhatsAppUrl({
            whatsappNumber,
            storeName,
            items: selectedItems,
            hallName,
            pickupSpot,
          })
        : null,
    [whatsappNumber, storeName, selectedItems, hallName, pickupSpot]
  );

  if (listings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-white rounded-2xl border border-neutral-200/80 shadow-2xs">
        <div className="w-11 h-11 rounded-full bg-neutral-100 text-neutral-400 flex items-center justify-center mb-3">
          <Package className="w-5 h-5" strokeWidth={1.5} />
        </div>
        <p className="text-neutral-800 font-medium text-sm mb-1">
          Nothing here yet
        </p>
        <p className="text-neutral-400 text-xs max-w-xs font-normal leading-relaxed">
          {emptyMessage}
        </p>
      </div>
    );
  }

  const shortHallName = hallName.replace(/\s+Hall$/i, '');

  return (
    <div className={totalCount > 0 ? 'pb-28 sm:pb-24' : ''}>
      {/* Helper Tip */}
      <div className="mb-4 flex items-center justify-between gap-2 text-xs text-[#57534E] bg-white/85 border border-[#E7E3DA] rounded-2xl px-4 py-2.5 shadow-2xs">
        <span className="inline-flex items-center gap-2">
          <ShoppingBag className="w-3.5 h-3.5 text-[#0F7A5A] shrink-0" />
          <span>
            {'Tap '}
            <strong className="font-semibold text-[#141413]">
              + Add to enquiry
            </strong>
            {' on multiple items to send one combined WhatsApp order.'}
          </span>
        </span>
        {totalCount > 0 && (
          <button
            type="button"
            onClick={clearOrder}
            className="text-[#8A847A] hover:text-[#141413] font-medium shrink-0 cursor-pointer"
          >
            Clear ({totalCount})
          </button>
        )}
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-8 stagger-children">
        {listings.map((listing, index) => {
          const qty = quantities[listing.id] ?? 0;

          return (
            <article key={listing.id} className="group flex flex-col">
              {/* Thumbnail */}
              <Link
                href={`/listings/${listing.slug}`}
                className={`relative block aspect-[4/5] rounded-[22px] bg-[#EAE6DD] overflow-hidden shadow-card group-hover:shadow-card-hover transition-all duration-300 ease-out ${
                  qty > 0
                    ? 'ring-[1.5px] ring-[#0F7A5A]'
                    : 'ring-1 ring-black/[0.05]'
                }`}
              >
                {listing.primary_image_path ? (
                  <>
                    <FadeImage
                      src={listing.primary_image_path}
                      alt={listing.title}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      // First row is above the fold on every breakpoint: load it immediately (LCP)
                      loading={index < 2 ? 'eager' : 'lazy'}
                      className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent opacity-60 group-hover:opacity-90 transition-opacity duration-300" />
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#8A847A] bg-[#EFECE4] p-2 text-center select-none">
                    <div className="w-10 h-10 rounded-full bg-white border border-[#E7E3DA] flex items-center justify-center mb-1 shadow-2xs">
                      <CategoryIcon
                        slug={listing.category_slug}
                        className="w-4 h-4 text-[#57534E]"
                      />
                    </div>
                    <span className="text-[11px] uppercase tracking-wider text-[#57534E] font-semibold truncate max-w-[90%]">
                      {listing.category_name}
                    </span>
                  </div>
                )}

                <div className="absolute top-2.5 left-2.5 z-10">
                  <StatusBadge status={listing.availability_status} />
                </div>
                <div className="absolute top-2.5 right-2.5 z-10">
                  <BookmarkButton listingId={listing.id} />
                </div>
                {qty > 0 && (
                  <div className="absolute bottom-2.5 left-2.5 z-10 animate-scale-in">
                    <span className="inline-flex items-center gap-1 pl-1 pr-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/95 backdrop-blur-md text-[#0F7A5A] shadow-sm tabular-nums">
                      <span className="w-4 h-4 rounded-full bg-[#0F7A5A] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                      {qty} in enquiry
                    </span>
                  </div>
                )}
              </Link>

              {/* Card Body */}
              <div className="flex-1 flex flex-col pt-3 px-0.5 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between text-[11px] text-[#8A847A] gap-1 min-w-0">
                  <span className="font-medium text-[#57534E] truncate flex-1 min-w-0">
                    {listing.category_name}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[#8A847A] shrink-0 text-[11px]">
                    <MapPin className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate max-w-[65px] sm:max-w-[85px]">
                      {shortHallName}
                    </span>
                  </span>
                </div>

                <Link href={`/listings/${listing.slug}`} className="block">
                  <h3 className="font-semibold text-[#141413] text-xs sm:text-sm line-clamp-2 leading-snug min-h-[2.1rem] sm:min-h-[2.45rem] group-hover:text-[#0F7A5A] transition-colors">
                    {listing.title}
                  </h3>
                </Link>

                <div>
                  <p className="font-display text-base sm:text-lg font-bold text-[#141413] tracking-tight tabular-nums">
                    {formatPrice(
                      listing.price,
                      listing.currency,
                      listing.price_negotiable
                    )}
                  </p>
                </div>

                {/* Multi-Item Order Builder Control */}
                <div className="mt-auto pt-1 flex items-center justify-between gap-2">
                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => increment(listing.id)}
                      className="w-full min-h-10 sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-[#141413] bg-white hover:bg-[#141413] hover:text-white active:bg-[#EFECE4] border border-[#E7E3DA] transition-all duration-200 cursor-pointer active:scale-[0.97] shadow-2xs select-none"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to enquiry</span>
                    </button>
                  ) : (
                    <div className="w-full min-h-10 sm:min-h-0 flex items-center justify-between gap-1 bg-[#0F7A5A] text-white rounded-full p-1 shadow-xs animate-scale-in select-none">
                      <button
                        type="button"
                        onClick={() => decrement(listing.id)}
                        aria-label={`Remove one ${listing.title}`}
                        className="w-8 h-8 sm:w-6 sm:h-6 rounded-full bg-white/15 hover:bg-white/25 active:bg-white/30 active:scale-90 flex items-center justify-center transition-all cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                      <span className="text-xs font-semibold tabular-nums">
                        {qty} added
                      </span>
                      <button
                        type="button"
                        onClick={() => increment(listing.id)}
                        aria-label={`Add one more ${listing.title}`}
                        className="w-8 h-8 sm:w-6 sm:h-6 rounded-full bg-white/15 hover:bg-white/25 active:bg-white/30 active:scale-90 flex items-center justify-center transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Floating WhatsApp Multi-Item Order Summary Bar.
          Portaled to <body>: the page wrapper animates with a transform, which
          would otherwise make this `fixed` bar pin to the catalog instead of the
          viewport. Only rendered after a tap, so document always exists here. */}
      {totalCount > 0 &&
        createPortal(
          <div className="fixed left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-xl bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-6 z-50">
            <div className="animate-scale-in bg-[#141413] sm:bg-[#141413]/95 sm:backdrop-blur-xl text-white rounded-3xl shadow-glass border border-white/15 overflow-hidden">
              {/* Expandable Order Line-Items */}
              {drawerOpen && (
                <div className="px-4 pt-3 pb-2 border-b border-white/10 max-h-52 overflow-y-auto space-y-2 bg-ug-navy-dark/50">
                  <div className="flex items-center justify-between text-[11px] text-neutral-300">
                    <span className="font-medium">
                      Selected Items for {storeName}
                    </span>
                    <button
                      type="button"
                      onClick={clearOrder}
                      className="inline-flex items-center gap-1 text-neutral-300 hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear all</span>
                    </button>
                  </div>
                  {selectedItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs py-1 border-t border-white/5"
                    >
                      <span className="truncate flex-1 text-neutral-100">
                        <span className="font-semibold text-emerald-300">
                          {item.quantity}x
                        </span>{' '}
                        {item.title}
                      </span>
                      <span className="text-neutral-300 shrink-0 tabular-nums">
                        {item.price !== null
                          ? `GH₵${(item.price * item.quantity).toFixed(2)}`
                          : 'Enquire'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Main Sticky Summary Row */}
              <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen((prev) => !prev)}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4 text-emerald-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[11px] text-neutral-300 whitespace-nowrap">
                      <span>
                        {totalCount} {totalCount === 1 ? 'item' : 'items'}{' '}
                        selected
                      </span>
                      {drawerOpen ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronUp className="w-3 h-3" />
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {knownTotal > 0
                        ? `GH₵${knownTotal.toFixed(2)}${hasUnpriced ? ' + enquiry' : ''}`
                        : 'Price on enquiry'}
                    </p>
                  </div>
                </button>

                {orderWhatsAppUrl && (
                  <a
                    href={orderWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#0F8A68] to-[#0B6E52] hover:from-[#0B6E52] hover:to-[#075E54] text-white transition-all shadow-xs shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="sm:hidden">Order</span>
                    <span className="hidden sm:inline">Order on WhatsApp</span>
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
