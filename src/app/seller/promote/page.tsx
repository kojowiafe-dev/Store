import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Megaphone,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { AD_PACKAGES, PILOT_HALL } from '@/lib/constants';
import { isAdsEnabled } from '@/lib/platform-settings';
import { buildAdminAdWhatsAppUrl } from '@/lib/whatsapp';
import { getCurrentViewer } from '@/lib/viewer';

export const dynamic = 'force-dynamic';

export default async function PromoteStorePage() {
  const [viewer, adsEnabled] = await Promise.all([
    getCurrentViewer(),
    isAdsEnabled(),
  ]);
  const storeName = viewer.seller?.store_name;
  const storefrontSlug = viewer.seller?.storefront_slug;

  if (!adsEnabled) {
    return (
      <div className="max-w-xl mx-auto py-8 sm:py-14 space-y-5 animate-fade-up">
        <Link
          href={viewer.isAuthenticated ? '/seller' : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{viewer.isAuthenticated ? 'Back to Seller Dashboard' : 'Back to Marketplace'}</span>
        </Link>

        <div className="surface-card p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-surface-muted border border-line text-ink-muted flex items-center justify-center mx-auto">
            <Megaphone className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink">
              Promotions are currently paused
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed max-w-md mx-auto">
              Campus Store is currently running organic student discovery with no paid ads active. Check back soon when storefront promotions open.
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href={viewer.isAuthenticated ? '/seller' : '/'}
              className="btn-primary inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold"
            >
              <span>{viewer.isAuthenticated ? 'Go to Seller Dashboard' : 'Explore Marketplace'}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const generalAdminUrl = buildAdminAdWhatsAppUrl({
    storeName,
    storefrontSlug,
  });

  return (
    <div className="max-w-5xl mx-auto space-y-7 animate-fade-up">
      <div className="flex items-center justify-between">
        <Link
          href={viewer.isAuthenticated ? '/seller' : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{viewer.isAuthenticated ? 'Back to Seller Dashboard' : 'Back to Marketplace'}</span>
        </Link>

        {viewer.seller && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink bg-surface border border-line px-3.5 py-1 rounded-full shadow-2xs">
            <Store className="w-3.5 h-3.5" />
            <span>{viewer.seller.store_name}</span>
          </span>
        )}
      </div>

      {/* Hero Header */}
      <div className="hero-mesh text-white rounded-[28px] p-6 sm:p-8 lg:p-9 relative overflow-hidden shadow-card">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-white/10 text-white/95 border border-white/15 backdrop-blur-md">
              <Megaphone className="w-3 h-3 text-emerald-300" />
              <span>{PILOT_HALL.name} Promotions</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
              Get <span className="font-serif italic font-normal text-gradient-green">3x more</span> WhatsApp orders with Featured Ads
            </h1>
            <p className="text-xs sm:text-sm text-white/80 font-normal leading-relaxed">
              Pin your best-selling meals, thrift drops, or services to the top of Campus Store and reach hundreds of student buyers directly on their phones.
            </p>
          </div>

          <a
            href={generalAdminUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-green inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 shrink-0 shadow-sm"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Message Admin for Ads</span>
          </a>
        </div>

        <div className="animate-float-slow absolute -right-10 -top-10 w-44 h-44 bg-emerald-400/15 rounded-full blur-2xl pointer-events-none hidden" />
      </div>

      {/* Ad Packages Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
            Select an Advertising Package
          </h2>
          <span className="text-xs text-ink-muted font-medium">
            Pay via Mobile Money &middot; Instant Activation
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {AD_PACKAGES.map((pkg) => {
            const priceLabel = `GH₵${pkg.priceGhs} / ${pkg.durationLabel}`;
            const bookingUrl = buildAdminAdWhatsAppUrl({
              packageTitle: pkg.name,
              priceLabel,
              storeName,
              storefrontSlug,
            });

            return (
              <div
                key={pkg.id}
                className={`flex flex-col justify-between bg-surface rounded-3xl p-6 transition-all duration-200 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 ${
                  pkg.popular
                    ? 'border-2 border-ink ring-4 ring-ink/5'
                    : 'border border-line'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        pkg.popular
                          ? 'bg-ink text-on-ink'
                          : 'bg-canvas text-ink-muted border border-line'
                      }`}
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      {pkg.badge}
                    </span>
                    <span className="text-[11px] text-ink-subtle font-medium">
                      {pkg.durationLabel}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">{pkg.name}</h3>
                    <div className="mt-1.5 flex items-baseline gap-1">
                      <span className="font-display text-3xl font-extrabold text-accent tabular-nums">
                        GH₵{pkg.priceGhs}
                      </span>
                      <span className="text-xs text-ink-subtle font-normal">
                        / {pkg.durationLabel}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-ink-muted font-normal leading-relaxed">
                    {pkg.summary}
                  </p>

                  <ul className="space-y-2 pt-3 border-t border-line">
                    {pkg.perks.map((perk) => (
                      <li
                        key={perk}
                        className="flex items-start gap-2 text-xs text-ink font-normal"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 mt-5 border-t border-line">
                  <a
                    href={bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs font-semibold transition-all duration-200 ${
                      pkg.popular
                        ? 'btn-primary shadow-xs'
                        : 'btn-secondary'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Book on WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* How It Works */}
      <div className="surface-card p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-ink" />
          <h3 className="font-display text-base font-bold text-ink">
            How Ad Booking &amp; Payment Works
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-canvas border border-line space-y-1">
            <span className="text-[11px] font-semibold text-ink">Step 1 &middot; Pick a Package</span>
            <p className="text-ink-muted font-normal leading-relaxed">
              Tap &ldquo;Book on WhatsApp&rdquo; on any package above. Your store details are pre-filled automatically.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-canvas border border-line space-y-1">
            <span className="text-[11px] font-semibold text-ink">Step 2 &middot; Mobile Money Payment</span>
            <p className="text-ink-muted font-normal leading-relaxed">
              The Campus Store Admin will confirm your slot on WhatsApp and share the official Mobile Money number.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-canvas border border-line space-y-1">
            <span className="text-[11px] font-semibold text-ink">Step 3 &middot; Go Live Instantly</span>
            <p className="text-ink-muted font-normal leading-relaxed">
              Your product or storefront is pinned to the top of {PILOT_HALL.name} discovery immediately after confirmation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

