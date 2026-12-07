'use client';

import React, { useState, useTransition } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  Trash2,
  ExternalLink,
  Clock,
  Archive,
  Pencil,
  Megaphone,
  ImageOff,
} from 'lucide-react';
import {
  confirmAvailability,
  markSoldOut,
  pauseListing,
  resumeListing,
  deleteListing,
} from '@/actions/listing.actions';
import { formatPrice, formatRelativeDate } from '@/lib/utils';
import { buildAdminAdWhatsAppUrl } from '@/lib/whatsapp';
import { getAdPackage } from '@/lib/constants';

const BOOST = getAdPackage('product-boost');
import { StatusBadge } from '@/components/ui/Badge';
import { FadeImage } from '@/components/ui/FadeImage';
import { StatusFlyerModal } from '@/components/seller/StatusFlyerModal';
import { useToast } from '@/components/ui/Toast';
import { ActionMenu, type ActionMenuItem } from '@/components/ui/ActionMenu';
import type { ListingAvailabilityStatus } from '@/types/database.types';

interface SellerListingItemProps {
  listing: {
    id: string;
    slug: string;
    title: string;
    price: number | null;
    currency: string;
    price_negotiable: boolean;
    availability_status: ListingAvailabilityStatus;
    confirm_before: string | null;
    expires_at: string | null;
    created_at: string;
    primary_image_path?: string | null;
  };
  storeName?: string;
  storefrontSlug?: string;
  hallName?: string;
  pickupSpot?: string | null;
  adsEnabled?: boolean;
}

export function SellerListingItem({
  listing,
  storeName,
  storefrontSlug,
  hallName,
  pickupSpot,
  adsEnabled = false,
}: SellerListingItemProps) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const boostListingUrl = buildAdminAdWhatsAppUrl({
    packageTitle: BOOST.name,
    priceLabel: `GH₵${BOOST.priceGhs} / ${BOOST.durationLabel}`,
    storeName,
    storefrontSlug,
    listingTitle: listing.title,
  });

  const handleConfirm = () => {
    startTransition(async () => {
      const res = await confirmAvailability(listing.id);
      if (res.success) toast.success('Stock confirmed and timer refreshed.');
      else toast.error(res.error);
    });
  };

  const handleSoldOut = () => {
    startTransition(async () => {
      const res = await markSoldOut(listing.id);
      if (res.success) toast.info('Listing marked as sold out.');
      else toast.error(res.error);
    });
  };

  const handlePause = () => {
    startTransition(async () => {
      const res = await pauseListing(listing.id);
      if (res.success) toast.info('Listing paused.');
      else toast.error(res.error);
    });
  };

  const handleResume = () => {
    startTransition(async () => {
      const res = await resumeListing(listing.id);
      if (res.success) toast.success('Listing is live again.');
      else toast.error(res.error);
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteListing(listing.id);
      if (res.success) {
        toast.info('Listing deleted.');
        setConfirmingDelete(false);
      } else {
        toast.error(res.error);
      }
    });
  };

  const isNeedsConfirmation =
    listing.availability_status === 'NEEDS_CONFIRMATION';
  const isAvailable = listing.availability_status === 'AVAILABLE';
  const isPaused = listing.availability_status === 'PAUSED';
  const isSoldOut = listing.availability_status === 'SOLD_OUT';
  const isExpired = listing.availability_status === 'EXPIRED';
  const isLive = isAvailable || isNeedsConfirmation;

  // What the seller most needs to know about time, in plain words.
  const timing = (() => {
    if (!listing.expires_at) return null;
    const rel = formatRelativeDate(listing.expires_at);
    if (isNeedsConfirmation)
      return { text: `Hidden ${rel} unless confirmed`, urgent: true };
    if (isAvailable) return { text: `Expires ${rel}`, urgent: false };
    if (isExpired) return { text: `Expired ${rel}`, urgent: false };
    return null;
  })();

  const relistLabel = isSoldOut ? 'Restock' : isPaused ? 'Resume' : 'Relist';

  const menuItems: ActionMenuItem[] = [
    {
      label: 'Edit listing',
      icon: Pencil,
      href: `/seller/listings/${listing.id}/edit`,
    },
    {
      label: 'View public page',
      icon: ExternalLink,
      href: `/listings/${listing.slug}`,
      external: true,
    },
    ...(isLive
      ? [
          {
            label: 'Mark sold out',
            icon: Archive,
            onSelect: handleSoldOut,
            disabled: isPending,
          },
          {
            label: 'Pause listing',
            icon: Pause,
            onSelect: handlePause,
            disabled: isPending,
          },
        ]
      : []),
    ...(adsEnabled && isLive
      ? [
          {
            label: 'Boost with an ad',
            icon: Megaphone,
            href: boostListingUrl,
            external: true,
          },
        ]
      : []),
    {
      label: 'Delete listing',
      icon: Trash2,
      tone: 'danger' as const,
      onSelect: () => setConfirmingDelete(true),
      disabled: isPending,
    },
  ];

  return (
    <div
      className={`bg-surface border rounded-xl p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isNeedsConfirmation
          ? 'border-amber-300/80 dark:border-amber-400/30'
          : 'border-line/80'
      }`}
    >
      <div className="flex items-start gap-3 flex-1 min-w-0">
        {/* Product thumbnail: primary_image_path is already a full public URL */}
        <div className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-lg overflow-hidden bg-surface-sunken border border-line/80">
          {listing.primary_image_path ? (
            <FadeImage
              src={listing.primary_image_path}
              alt={listing.title}
              fill
              sizes="64px"
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-ink-subtle">
              <ImageOff className="w-4 h-4" aria-label="No photo" />
            </div>
          )}
        </div>

        <div className="space-y-1 flex-1 min-w-0">
          <p className="font-medium text-ink text-sm truncate">
            {listing.title}
          </p>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 tracking-tight">
            {formatPrice(
              listing.price,
              listing.currency,
              listing.price_negotiable
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={listing.availability_status} />
            {timing && (
              <span
                className={`text-xs inline-flex items-center gap-1 ${
                  timing.urgent
                    ? 'text-amber-700 dark:text-amber-300 font-medium'
                    : 'text-ink-subtle'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{timing.text}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Actions: one primary action, the flyer, then everything else in the menu */}
      {confirmingDelete ? (
        <div
          role="alertdialog"
          aria-label={`Delete ${listing.title}?`}
          className="flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-line shrink-0"
        >
          <span className="text-xs text-ink-muted">Delete this listing?</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() => setConfirmingDelete(false)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-ink-muted hover:text-ink border border-line/80 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleDelete}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isPending ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-end gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-line shrink-0">
          {isNeedsConfirmation && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 shadow-2xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm stock</span>
            </button>
          )}
          {isAvailable && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleConfirm}
              title="Restart this listing's timer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-400/10 hover:bg-emerald-100/80 dark:hover:bg-emerald-400/15 border border-emerald-200/70 dark:border-emerald-400/25 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Still available</span>
            </button>
          )}
          {(isPaused || isSoldOut || isExpired) && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleResume}
              className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{relistLabel}</span>
            </button>
          )}

          {isLive && storeName && storefrontSlug && (
            <StatusFlyerModal
              listing={listing}
              storeName={storeName}
              storefrontSlug={storefrontSlug}
              hallName={hallName}
              pickupSpot={pickupSpot}
            />
          )}

          <ActionMenu
            items={menuItems}
            label={`More actions for ${listing.title}`}
          />
        </div>
      )}
    </div>
  );
}
