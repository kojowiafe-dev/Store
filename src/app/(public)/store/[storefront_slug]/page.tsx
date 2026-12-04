import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Store,
  MapPin,
  MessageCircle,
  Package,
} from 'lucide-react';
import { getStorefrontBySlug } from '@/repositories/seller.repository';
import { getListingsByStorefrontSlug } from '@/repositories/listing.repository';
import { buildDirectStoreWhatsAppUrl } from '@/lib/whatsapp';
import { StorefrontOrderCatalog } from '@/components/storefront/StorefrontOrderCatalog';
import {
  StoreStatusPill,
  UgVerifiedBadge,
  PickupSpotBadge,
} from '@/components/ui/StoreTrustBadges';
import { ShareButton } from '@/components/ui/ShareButton';
import { MarketplaceDisclaimer } from '@/components/ui/MarketplaceDisclaimer';

interface StorefrontPageProps {
  params: Promise<{ storefront_slug: string }>;
}

export async function generateMetadata({ params }: StorefrontPageProps): Promise<Metadata> {
  const { storefront_slug } = await params;
  const storefront = await getStorefrontBySlug(storefront_slug);

  if (!storefront) {
    return { title: 'Storefront Not Found' };
  }

  const title = `${storefront.store_name} (${storefront.hall_name})`;
  const parts = [
    storefront.primary_pickup_spot ? `Pickup: ${storefront.primary_pickup_spot}` : storefront.hall_name,
    storefront.operating_hours_note,
    storefront.store_description,
  ].filter(Boolean);
  const description = parts.join(' · ').slice(0, 160);
  const images = storefront.storefront_image_url
    ? [{ url: storefront.storefront_image_url, alt: storefront.store_name }]
    : undefined;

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
      ...(storefront.storefront_image_url ? { images: [storefront.storefront_image_url] } : {}),
    },
  };
}

export default async function StorefrontPage({ params }: StorefrontPageProps) {
  const { storefront_slug } = await params;
  const storefront = await getStorefrontBySlug(storefront_slug);

  if (!storefront) {
    notFound();
  }

  const listings = await getListingsByStorefrontSlug(storefront_slug);

  const directWhatsAppUrl = storefront.whatsapp_number
    ? buildDirectStoreWhatsAppUrl({
        whatsappNumber: storefront.whatsapp_number,
        storeName: storefront.store_name,
      })
    : null;

  return (
    <div className="space-y-7 animate-fade-up">
      {/* Back button */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to marketplace</span>
      </Link>

      {/* Editorial Cover Storefront Hero */}
      <div className="surface-card overflow-hidden">
        <div className="h-24 sm:h-32 hero-mesh relative overflow-hidden">
          <div className="animate-float-slow absolute -right-10 -top-10 w-44 h-44 bg-emerald-400/15 rounded-full blur-2xl pointer-events-none" />
        </div>
        <div className="px-5 pb-6 sm:px-8 sm:pb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="-mt-10 sm:-mt-12 relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-ink text-on-ink flex items-center justify-center shrink-0 overflow-hidden shadow-card ring-4 ring-surface">
              {storefront.storefront_image_url ? (
                <Image
                  src={storefront.storefront_image_url}
                  alt={storefront.store_name}
                  fill
                  sizes="96px"
                  loading="eager"
                  className="object-cover"
                />
              ) : (
                <Store className="w-8 h-8 text-white" strokeWidth={1.5} />
              )}
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                  {storefront.store_name}
                </h1>
                <UgVerifiedBadge
                  ugStudentVerified={storefront.ug_student_verified}
                  hallApproved={storefront.is_approved}
                />
                <StoreStatusPill
                  status={storefront.store_status}
                  note={storefront.operating_hours_note}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle font-normal">
                <span className="inline-flex items-center gap-1 text-ink-muted">
                  <MapPin className="w-3 h-3 text-ink-subtle" />
                  {storefront.hall_name}
                </span>
                <span>&middot;</span>
                <span>{storefront.seller_display_name}</span>
                {storefront.primary_pickup_spot && (
                  <>
                    <span>&middot;</span>
                    <PickupSpotBadge pickupSpot={storefront.primary_pickup_spot} />
                  </>
                )}
              </div>

              {storefront.store_description && (
                <p className="text-xs sm:text-sm text-ink-muted max-w-2xl pt-0.5 leading-relaxed font-normal">
                  {storefront.store_description}
                </p>
              )}
            </div>
          </div>

          {/* Store Actions */}
          <div className="w-full sm:w-auto flex items-center gap-2 shrink-0">
            <ShareButton
              title={`${storefront.store_name} on Campus Store`}
              text={`Check out ${storefront.store_name} on Campus Store (${storefront.hall_name}):`}
              url={`/store/${storefront.storefront_slug}`}
              label="Share"
              variant="secondary"
              className="flex-1 sm:flex-initial"
            />
            {directWhatsAppUrl && (
              <a
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-green flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] shadow-xs"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.85} />
                <span>Message Store</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Catalog Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line pb-3">
          <div className="flex items-center gap-2 shrink-0">
            <Package className="w-4 h-4 text-ink-subtle" strokeWidth={1.75} />
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink whitespace-nowrap">
              Storefront Catalog
            </h2>
            <span className="text-xs font-medium text-ink-subtle bg-surface border border-line px-2 py-0.5 rounded-full">
              {listings.length}
            </span>
          </div>

          <span className="text-xs text-ink-muted font-medium truncate max-w-full">
            Pickup: {storefront.primary_pickup_spot ?? storefront.hall_name}
          </span>
        </div>

        <StorefrontOrderCatalog
          listings={listings}
          storeName={storefront.store_name}
          whatsappNumber={storefront.whatsapp_number}
          hallName={storefront.hall_name}
          pickupSpot={storefront.primary_pickup_spot}
          emptyMessage={`This storefront does not have active items right now. Message ${storefront.store_name} on WhatsApp for restock updates.`}
        />
      </div>

      <MarketplaceDisclaimer className="border-t border-line pt-4" />
    </div>
  );
}
