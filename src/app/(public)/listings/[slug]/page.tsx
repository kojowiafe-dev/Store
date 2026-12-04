import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  MapPin,
  Store,
  Clock,
  ShieldAlert,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import { getListingBySlug } from '@/repositories/listing.repository';
import { formatPrice, formatRelativeDate } from '@/lib/utils';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { StatusBadge } from '@/components/ui/Badge';
import {
  StoreStatusPill,
  UgVerifiedBadge,
  PickupSpotBadge,
} from '@/components/ui/StoreTrustBadges';
import { ListingImageGallery } from '@/components/listings/ListingImageGallery';
import { WhatsAppContactButton } from '@/components/listings/WhatsAppContactButton';
import { ReportModal } from '@/components/listings/ReportModal';
import { ShareButton } from '@/components/ui/ShareButton';
import { MarketplaceDisclaimer } from '@/components/ui/MarketplaceDisclaimer';

interface ListingPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ListingPageProps): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);

  if (!listing) {
    return { title: 'Listing Not Found' };
  }

  const priceLabel = formatPrice(listing.price, listing.currency, listing.price_negotiable);
  const title = `${listing.title} — ${priceLabel}`;
  const location = listing.primary_pickup_spot ?? listing.hall_name;
  const descExcerpt = listing.description ? ` · ${listing.description.slice(0, 110)}` : '';
  const description = `Sold by ${listing.seller_store_name} (${location})${descExcerpt}`;
  const images = listing.primary_image_path ? [{ url: listing.primary_image_path, alt: listing.title }] : undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(listing.primary_image_path ? { images: [listing.primary_image_path] } : {}),
    },
  };
}

export default async function ListingDetailPage({ params }: ListingPageProps) {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);

  if (!listing) {
    notFound();
  }

  const whatsappUrl = listing.whatsapp_number
    ? buildWhatsAppUrl({
        whatsappNumber: listing.whatsapp_number,
        productTitle: listing.title,
        storeName: listing.seller_store_name,
      })
    : null;

  const isNeedsConfirmation = listing.availability_status === 'NEEDS_CONFIRMATION';

  return (
    <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6 pb-20 sm:pb-0 animate-fade-up">
      {/* Top navigation row with back button and share */}
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to listings</span>
        </Link>
        <ShareButton
          title={`${listing.title} — Campus Store`}
          text={`Check out "${listing.title}" on Campus Store (${listing.hall_name}):`}
          url={`/listings/${listing.slug}`}
          label="Share"
          variant="secondary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Left 7 Columns: Large Product Showcase */}
        <div className="lg:col-span-7 relative">
          <ListingImageGallery
            images={listing.images ?? []}
            title={listing.title}
            categorySlug={listing.category_slug}
            categoryName={listing.category_name}
          />
          <div className="absolute top-4 left-4 z-10">
            <StatusBadge status={listing.availability_status} />
          </div>
        </div>

        {/* Right 5 Columns: Sticky Editorial Details Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 surface-card p-6 sm:p-7 space-y-5">
          {/* Category & Hall Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle border-b border-line pb-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink bg-canvas border border-line px-3 py-0.5 rounded-full text-[11px]">
                {listing.category_name}
              </span>
              <span className="inline-flex items-center gap-1 text-ink-muted font-normal">
                <MapPin className="w-3 h-3 text-ink-subtle" />
                {listing.hall_name}
              </span>
              {listing.primary_pickup_spot && (
                <PickupSpotBadge pickupSpot={listing.primary_pickup_spot} />
              )}
            </div>

            <div className="inline-flex items-center gap-1 text-ink-subtle text-[11px] font-normal">
              <Clock className="w-3 h-3" />
              <span>Listed {formatRelativeDate(listing.created_at)}</span>
            </div>
          </div>

          {/* Needs Confirmation Warning Alert */}
          {isNeedsConfirmation && (
            <div className="p-3.5 bg-amber-50/80 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 rounded-2xl flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 dark:text-amber-300 leading-relaxed font-normal">
                <span className="font-semibold block mb-0.5">Availability Confirmation Pending</span>
                The seller has not confirmed stock for today. Verify availability on WhatsApp before paying.
              </div>
            </div>
          )}

          {/* Title & Price */}
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink mb-2 leading-tight">
              {listing.title}
            </h1>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-3xl font-extrabold text-accent tracking-tight tabular-nums">
                {formatPrice(listing.price, listing.currency, false)}
              </span>
              {listing.price_negotiable && (
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-400/10 text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-400/25">
                  Negotiable
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {listing.description && (
            <div className="space-y-1.5 pt-1">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                About this item
              </h3>
              <p className="text-sm sm:text-[15px] text-ink-muted leading-relaxed font-normal whitespace-pre-line">
                {listing.description}
              </p>
            </div>
          )}

          {/* Primary WhatsApp Action */}
          <div className="pt-1">
            <WhatsAppContactButton
              listingId={listing.id}
              whatsappUrl={whatsappUrl}
              size="lg"
              label="Contact Seller on WhatsApp"
              className="w-full"
            />
            <p className="text-center text-[11px] text-ink-subtle mt-2 font-normal">
              Opens WhatsApp directly with product information.
            </p>
          </div>

          {/* Seller Storefront Card */}
          <div className="pt-2 border-t border-line">
            <Link
              href={`/store/${listing.storefront_slug}`}
              className="flex items-center justify-between p-3.5 bg-canvas hover:bg-surface-muted border border-line rounded-2xl transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-surface border border-line text-ink flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="font-semibold text-xs sm:text-sm text-ink group-hover:text-accent transition-colors">
                      {listing.seller_store_name}
                    </h4>
                    <UgVerifiedBadge
                      ugStudentVerified={listing.ug_student_verified}
                      hallApproved
                      compact
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-subtle font-normal">
                    <StoreStatusPill
                      status={listing.store_status}
                      note={listing.operating_hours_note}
                      compact
                    />
                    <span>&middot;</span>
                    <span className="truncate">
                      {listing.primary_pickup_spot ?? listing.hall_name}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs font-semibold text-ink-muted group-hover:text-ink transition-colors shrink-0">
                <span>Store</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          </div>

          {/* Safety & Moderation Footer */}
          <div className="pt-2 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[11px] text-ink-subtle font-normal">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>Inspect item before paying via MoMo or cash.</span>
            </div>

            <ReportModal listingId={listing.id} listingTitle={listing.title} />
          </div>

          <MarketplaceDisclaimer />
        </div>
      </div>

      {/* Sticky Mobile Floating Action Bar */}
      <div
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-canvas/95 backdrop-blur-xl border-t border-line px-4 py-2.5 flex items-center justify-between gap-3 shadow-glass"
        style={{ paddingBottom: 'max(0.6rem, env(safe-area-inset-bottom))' }}
      >
        <div className="min-w-0">
          <span className="text-[11px] text-ink-subtle block font-normal leading-tight">Price</span>
          <span className="font-display text-base font-bold text-ink tracking-tight tabular-nums truncate block">
            {formatPrice(listing.price, listing.currency, false)}
          </span>
        </div>
        <WhatsAppContactButton
          listingId={listing.id}
          whatsappUrl={whatsappUrl}
          size="sm"
          label="Chat on WhatsApp"
          className="flex-1 max-w-[200px] py-2.5"
        />
      </div>
    </div>
  );
}
