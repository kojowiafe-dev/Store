'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { X } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import type { SponsoredBanner } from '@/repositories/ad.repository';

/** How long after the page settles before the card slides in. */
const SHOW_AFTER_MS = 3500;

const dismissKey = (campaignId: string) => `sponsored-dismissed:${campaignId}`;

/**
 * The paid "Homepage Pop-up Spotlight" (hall_banner campaigns), shown as a small card in the corner
 * (above the bottom nav on phones). Deliberately not a full-screen modal:
 * it never blocks the page, takes focus, or dims the background, and once
 * closed it stays closed for the rest of the visit (sessionStorage).
 */
export function SponsoredPopup({ banner }: { banner: SponsoredBanner }) {
  // Server render and first client render are both "closed", so there is no
  // hydration mismatch; the card only exists after the timer fires.
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(dismissKey(banner.campaignId))) return;
    } catch {
      // Storage blocked (private mode): still show it, just don't remember.
    }
    const timer = window.setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [banner.campaignId]);

  // Mount first, then flip `visible` on the next frame so the slide-in transition runs.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const close = useCallback(() => {
    setVisible(false);
    try {
      sessionStorage.setItem(dismissKey(banner.campaignId), '1');
    } catch {
      // ignore
    }
    window.setTimeout(() => setOpen(false), 250);
  }, [banner.campaignId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!open) return null;

  const { product } = banner;
  const imageUrl = product?.imageUrl ?? banner.storeImageUrl;
  const href = product
    ? `/listings/${product.slug}`
    : `/store/${banner.storefrontSlug}`;
  const titleId = `sponsored-${banner.campaignId}`;

  return (
    <aside
      aria-labelledby={titleId}
      className={`fixed z-50 left-3 right-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] sm:left-auto sm:right-6 sm:bottom-6 sm:w-[380px] transition-all duration-300 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <div className="relative flex gap-3.5 p-3 pr-11 rounded-[24px] bg-surface border border-line shadow-card-hover">
        <Link
          href={href}
          onClick={close}
          className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-[18px] overflow-hidden bg-surface-sunken"
          tabIndex={-1}
          aria-hidden
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt=""
              fill
              sizes="112px"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full hero-mesh flex items-center justify-center font-display text-2xl font-bold text-white">
              {banner.storeName.charAt(0).toUpperCase()}
            </div>
          )}
        </Link>

        <div className="min-w-0 flex flex-col justify-between py-0.5">
          <div className="min-w-0">
            <p className="text-[11px] text-ink-subtle">
              Sponsored by {banner.storeName}
            </p>
            <p
              id={titleId}
              className="font-display text-[15px] font-bold leading-snug text-ink line-clamp-2 mt-0.5"
            >
              {product ? product.title : banner.storeName}
            </p>
            {product ? (
              <p className="font-display text-sm font-bold text-accent tabular-nums mt-0.5">
                {formatPrice(
                  product.price,
                  product.currency,
                  product.priceNegotiable
                )}
              </p>
            ) : banner.storeDescription ? (
              <p className="text-xs text-ink-muted line-clamp-2 mt-0.5">
                {banner.storeDescription}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-3 mt-2">
            <Link
              href={href}
              onClick={close}
              className="btn-primary px-3 py-1.5 rounded-full text-xs font-semibold"
            >
              {product ? 'View item' : 'Visit store'}
            </Link>
            {product && (
              <Link
                href={`/store/${banner.storefrontSlug}`}
                onClick={close}
                className="text-xs font-medium text-ink-muted hover:text-ink transition-colors"
              >
                Visit store
              </Link>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Close ad"
          className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
