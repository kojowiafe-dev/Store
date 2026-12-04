'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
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
import { StatusBadge } from '@/components/ui/Badge';
import { FadeImage } from '@/components/ui/FadeImage';
import { StatusFlyerModal } from '@/components/seller/StatusFlyerModal';
import { useToast } from '@/components/ui/Toast';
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
    packageTitle: 'Featured Product Boost',
    priceLabel: 'GH₵25 / 3 Days',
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

  return (
    <div className="bg-surface border border-line/80 rounded-xl p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={listing.availability_status} />
            {listing.expires_at && (
              <span className="text-[11px] text-ink-subtle inline-flex items-center gap-1 font-normal">
                <Clock className="w-3 h-3 text-ink-subtle" />
                <span>Expires {formatRelativeDate(listing.expires_at)}</span>
              </span>
            )}
          </div>

          <Link
            href={`/listings/${listing.slug}`}
            target="_blank"
            className="font-medium text-ink text-xs sm:text-sm hover:text-ug-navy dark:hover:text-sky-300 inline-flex items-center gap-1.5 group transition-colors"
          >
            <span className="truncate">{listing.title}</span>
            <ExternalLink className="w-3 h-3 text-ink-subtle opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </Link>

          <p className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 tracking-tight">
            {formatPrice(
              listing.price,
              listing.currency,
              listing.price_negotiable
            )}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-line shrink-0">
        {/* Confirm Available Button */}
        {(isNeedsConfirmation || isAvailable) && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleConfirm}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              isNeedsConfirmation
                ? 'bg-amber-600 text-white hover:bg-amber-700 shadow-2xs'
                : 'bg-emerald-50 dark:bg-emerald-400/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-400/15 border border-emerald-200/70 dark:border-emerald-400/25'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>
              {isNeedsConfirmation ? 'Confirm Stock' : 'Still Available'}
            </span>
          </button>
        )}

        {/* Sold out toggle */}
        {isAvailable && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleSoldOut}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-normal text-ink-muted hover:bg-surface-muted border border-line/80 transition-colors"
          >
            <Archive className="w-3 h-3 text-ink-subtle" />
            <span>Sold Out</span>
          </button>
        )}

        {/* Resume button */}
        {(isPaused || isSoldOut || isExpired) && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleResume}
            className="btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors shadow-2xs"
          >
            <Play className="w-3 h-3" />
            <span>Restock / Resume</span>
          </button>
        )}

        {/* Pause button */}
        {isAvailable && (
          <button
            type="button"
            disabled={isPending}
            onClick={handlePause}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-normal text-ink-muted hover:bg-surface-muted border border-line/80 transition-colors"
          >
            <Pause className="w-3 h-3 text-ink-subtle" />
            <span>Pause</span>
          </button>
        )}

        {/* WhatsApp Status 9:16 Flyer Generator */}
        {(isAvailable || isNeedsConfirmation) &&
          storeName &&
          storefrontSlug && (
            <StatusFlyerModal
              listing={listing}
              storeName={storeName}
              storefrontSlug={storefrontSlug}
              hallName={hallName}
              pickupSpot={pickupSpot}
            />
          )}

        {/* Boost Item via Admin WhatsApp */}
        {adsEnabled && (isAvailable || isNeedsConfirmation) && (
          <a
            href={boostListingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-ug-navy dark:text-sky-300 bg-ug-navy/5 dark:bg-sky-400/10 hover:bg-ug-navy/10 dark:hover:bg-sky-400/10 border border-ug-navy/15 dark:border-sky-400/30 transition-colors"
            title="Promote this listing with Admin"
          >
            <Megaphone className="w-3 h-3" />
            <span>Boost</span>
          </a>
        )}

        {/* Edit */}
        <Link
          href={`/seller/listings/${listing.id}/edit`}
          className="p-1.5 rounded-lg text-ink-subtle hover:text-ug-navy dark:hover:text-sky-300 hover:bg-surface-muted transition-colors"
          title="Edit listing"
        >
          <Pencil className="w-3.5 h-3.5" />
        </Link>

        {/* Delete */}
        {confirmingDelete ? (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={isPending}
              onClick={handleDelete}
              className="px-2 py-1 rounded-lg text-[11px] font-medium text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setConfirmingDelete(false)}
              className="px-2 py-1 rounded-lg text-[11px] font-normal text-ink-subtle hover:text-ink transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={isPending}
            onClick={() => setConfirmingDelete(true)}
            className="p-1.5 rounded-lg text-ink-subtle hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-400/10 transition-colors cursor-pointer"
            title="Delete listing"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
