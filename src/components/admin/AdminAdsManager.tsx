'use client';

import React, { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Megaphone,
  MessageCircle,
  Plus,
  RotateCcw,
  Sparkles,
  Undo2,
} from 'lucide-react';
import {
  createAdCampaign,
  extendAdCampaign,
  reinstateAdCampaign,
  revertAdCampaign,
} from '@/actions/admin.actions';
import { AD_PACKAGES } from '@/lib/constants';
import { computeAdProgress, formatAdminDateTime } from '@/lib/ad-lifecycle';
import { ExportCsvButton } from '@/components/admin/AdminActionControls';
import { useToast } from '@/components/ui/Toast';
import type { AdCampaignStatus, AdTargetType } from '@/types/database.types';

export interface AdminAdCampaignRow {
  id: string;
  package_id: string;
  package_name: string;
  target_type: AdTargetType;
  seller_id: string;
  seller_name: string;
  storefront_slug: string;
  seller_whatsapp: string;
  listing_id: string | null;
  listing_title: string | null;
  listing_slug: string | null;
  hall_name: string | null;
  amount_ghs: number;
  payment_method: string;
  payment_reference: string | null;
  status: AdCampaignStatus;
  starts_at: string;
  ends_at: string;
  reverted_at: string | null;
  revert_reason: string | null;
  notes: string | null;
}

export interface AdminAdSellerOption {
  id: string;
  store_name: string;
  storefront_slug: string;
}

export interface AdminAdListingOption {
  id: string;
  seller_id: string;
  title: string;
  slug: string;
}

interface AdminAdsManagerProps {
  campaigns: AdminAdCampaignRow[];
  sellers: AdminAdSellerOption[];
  listings: AdminAdListingOption[];
  initialSellerId?: string;
}

type CampaignFilter = 'all' | 'active' | 'scheduled' | 'expiring_soon' | 'expired' | 'reverted';

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const PACKAGE_DEFAULTS: Record<
  string,
  { targetType: AdTargetType; durationDays: number; amountGhs: number; name: string }
> = {
  'product-boost': {
    targetType: 'listing',
    durationDays: 3,
    amountGhs: 25,
    name: 'Featured Product Boost',
  },
  'storefront-spotlight': {
    targetType: 'storefront',
    durationDays: 7,
    amountGhs: 50,
    name: 'Top Storefront Spotlight',
  },
  'hall-banner-blast': {
    targetType: 'hall_banner',
    durationDays: 7,
    amountGhs: 90,
    name: 'Hall Hero Banner Ad',
  },
};

export function AdminAdsManager({
  campaigns,
  sellers,
  listings,
  initialSellerId,
}: AdminAdsManagerProps) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const defaultSellerId =
    initialSellerId && sellers.some((s) => s.id === initialSellerId)
      ? initialSellerId
      : sellers[0]?.id ?? '';

  const [packageId, setPackageId] = useState<string>('storefront-spotlight');
  const [targetType, setTargetType] = useState<AdTargetType>('storefront');
  const [sellerId, setSellerId] = useState<string>(defaultSellerId);
  const [listingId, setListingId] = useState<string>('');
  const [amountGhs, setAmountGhs] = useState<string>('50');
  const [durationDays, setDurationDays] = useState<string>('7');
  const [paymentMethod, setPaymentMethod] = useState<string>('MTN MoMo');
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [startsAtLocal, setStartsAtLocal] = useState<string>(() =>
    toLocalDateTimeInputValue(new Date())
  );
  const [notes, setNotes] = useState<string>('');
  const [filter, setFilter] = useState<CampaignFilter>('all');

  const sellerListings = useMemo(
    () => listings.filter((l) => l.seller_id === sellerId),
    [listings, sellerId]
  );

  const handlePackageSelect = (nextPkgId: string) => {
    setPackageId(nextPkgId);
    const meta = PACKAGE_DEFAULTS[nextPkgId];
    if (meta) {
      setTargetType(meta.targetType);
      setAmountGhs(String(meta.amountGhs));
      setDurationDays(String(meta.durationDays));
      if (meta.targetType === 'listing') {
        const matching = listings.filter((l) => l.seller_id === sellerId);
        setListingId(matching[0]?.id ?? '');
      } else {
        setListingId('');
      }
    }
  };

  const handleSellerChange = (nextSellerId: string) => {
    setSellerId(nextSellerId);
    if (targetType === 'listing') {
      const matching = listings.filter((l) => l.seller_id === nextSellerId);
      setListingId(matching[0]?.id ?? '');
    }
  };

  const previewEndDate = useMemo(() => {
    const startMs = Date.parse(startsAtLocal);
    const days = Math.min(90, Math.max(1, Number(durationDays) || 1));
    if (!Number.isFinite(startMs)) return '—';
    return formatAdminDateTime(new Date(startMs + days * 24 * 60 * 60 * 1000).toISOString());
  }, [startsAtLocal, durationDays]);

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerId) {
      toast.error('Please select a seller storefront.');
      return;
    }

    const parsedStart = new Date(startsAtLocal);
    if (Number.isNaN(parsedStart.getTime())) {
      toast.error('Please enter a valid start date & time.');
      return;
    }

    const pkgName =
      PACKAGE_DEFAULTS[packageId]?.name ??
      (targetType === 'listing' ? 'Custom Product Boost' : 'Custom Storefront Ad');

    startTransition(async () => {
      const res = await createAdCampaign({
        packageId,
        packageName: pkgName,
        targetType,
        sellerId,
        listingId: targetType === 'listing' ? listingId : null,
        amountGhs: Number(amountGhs) || 0,
        paymentMethod,
        paymentReference,
        startsAtIso: parsedStart.toISOString(),
        durationDays: Number(durationDays) || 7,
        notes,
      });

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        res.data.status === 'scheduled'
          ? `Ad scheduled! Will auto-activate and end on ${formatAdminDateTime(res.data.endsAt)}.`
          : `Ad payment recorded and activated until ${formatAdminDateTime(res.data.endsAt)}.`
      );
      setPaymentReference('');
      setNotes('');
    });
  };

  const handleRevert = (camp: AdminAdCampaignRow) => {
    const reason = window.prompt(
      `Revert ad for "${camp.seller_name}"? Optional reason (payment refund, policy, wrong item):`,
      'Payment verification failed / reverted by admin'
    );
    if (reason === null) return;

    startTransition(async () => {
      const res = await revertAdCampaign(camp.id, reason);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info(`Ad reverted and spotlight cleared for ${camp.seller_name}.`);
    });
  };

  const handleExtend = (camp: AdminAdCampaignRow, days = 3) => {
    startTransition(async () => {
      const res = await extendAdCampaign(camp.id, days);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Extended until ${formatAdminDateTime(res.data.endsAt)}.`);
    });
  };

  const handleReinstate = (camp: AdminAdCampaignRow) => {
    startTransition(async () => {
      const res = await reinstateAdCampaign(camp.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(`Ad reinstated (${res.data.status}) for ${camp.seller_name}.`);
    });
  };

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const prog = computeAdProgress(c.starts_at, c.ends_at, c.status);
      if (filter === 'all') return true;
      if (filter === 'expiring_soon') {
        return prog.effectiveStatus === 'active' && prog.isExpiringSoon;
      }
      return prog.effectiveStatus === filter;
    });
  }, [campaigns, filter]);

  const filterTabs: Array<{ key: CampaignFilter; label: string }> = [
    { key: 'all', label: `All (${campaigns.length})` },
    { key: 'active', label: 'Active' },
    { key: 'scheduled', label: 'Scheduled' },
    { key: 'expiring_soon', label: 'Expiring <24h' },
    { key: 'expired', label: 'Ended' },
    { key: 'reverted', label: 'Reverted' },
  ];

  return (
    <div className="space-y-6">
      {/* Record Paid Ad Form */}
      <section className="surface-card p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E3DA] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#141413] text-white flex items-center justify-center shrink-0">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#141413]">
                Record Ad Payment &amp; Schedule Boost
              </h2>
              <p className="text-xs text-[#8A847A]">
                Choose package, MoMo reference, and start date. End dates and visibility are tracked automatically.
              </p>
            </div>
          </div>
        </div>

        {/* Package Preset Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          {AD_PACKAGES.map((pkg) => {
            const active = packageId === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => handlePackageSelect(pkg.id)}
                className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#141413] text-white border-[#141413] shadow-xs'
                    : 'bg-[#F6F4EF]/70 text-[#141413] border-[#E7E3DA] hover:bg-[#EFECE4]'
                }`}
              >
                <p className="text-xs font-semibold truncate">{pkg.name}</p>
                <p
                  className={`font-display text-base font-bold mt-1 tabular-nums ${
                    active ? 'text-emerald-300' : 'text-[#0F7A5A]'
                  }`}
                >
                  GH₵{pkg.priceGhs}{' '}
                  <span className={`text-[11px] font-normal ${active ? 'text-white/70' : 'text-[#8A847A]'}`}>
                    / {pkg.durationLabel}
                  </span>
                </p>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setPackageId('custom')}
            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
              packageId === 'custom'
                ? 'bg-[#141413] text-white border-[#141413] shadow-xs'
                : 'bg-[#F6F4EF]/70 text-[#141413] border-[#E7E3DA] hover:bg-[#EFECE4]'
            }`}
          >
            <p className="text-xs font-semibold">Custom Campaign</p>
            <p
              className={`text-[11px] mt-1.5 ${
                packageId === 'custom' ? 'text-emerald-300' : 'text-[#8A847A]'
              }`}
            >
              Custom amount &amp; days
            </p>
          </button>
        </div>

        <form onSubmit={handleCreateCampaign} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Seller Storefront
            </label>
            <select
              value={sellerId}
              onChange={(e) => handleSellerChange(e.target.value)}
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
            >
              {sellers.length === 0 ? (
                <option value="">No storefronts available</option>
              ) : (
                sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.store_name} (/store/{s.storefront_slug})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Placement Type
            </label>
            <select
              value={targetType}
              onChange={(e) => {
                const nextType = e.target.value as AdTargetType;
                setTargetType(nextType);
                if (nextType === 'listing') {
                  setListingId(sellerListings[0]?.id ?? '');
                } else {
                  setListingId('');
                }
              }}
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
            >
              <option value="storefront">Top Storefront Spotlight</option>
              <option value="listing">Featured Product Boost</option>
              <option value="hall_banner">Hall Hero Banner Ad</option>
            </select>
          </div>

          {targetType === 'listing' ? (
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">
                Target Product Listing
              </label>
              <select
                value={listingId}
                onChange={(e) => setListingId(e.target.value)}
                className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
              >
                {sellerListings.length === 0 ? (
                  <option value="">Seller has no active listings</option>
                ) : (
                  sellerListings.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))
                )}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">
                Amount Paid (GH₵)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amountGhs}
                onChange={(e) => setAmountGhs(e.target.value)}
                className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
              />
            </div>
          )}

          {targetType === 'listing' && (
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">
                Amount Paid (GH₵)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amountGhs}
                onChange={(e) => setAmountGhs(e.target.value)}
                className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
            >
              <option value="MTN MoMo">MTN MoMo</option>
              <option value="Telecel Cash">Telecel Cash</option>
              <option value="AT Money">AT Money</option>
              <option value="Cash">Cash</option>
              <option value="Free Promo">Free Promo / Pilot Credit</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Payment / MoMo Reference
            </label>
            <input
              type="text"
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
              placeholder="e.g. MOMO-2611-9042"
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] font-mono placeholder:font-sans placeholder:text-[#8A847A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Starts At
            </label>
            <input
              type="datetime-local"
              value={startsAtLocal}
              onChange={(e) => setStartsAtLocal(e.target.value)}
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Duration (Days)
            </label>
            <input
              type="number"
              min="1"
              max="90"
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Admin Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Paid for weekend food rush"
              className="w-full text-xs sm:text-sm px-3 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7E3DA]">
            <div className="inline-flex items-center gap-2 text-xs text-[#57534E]">
              <CalendarClock className="w-4 h-4 text-[#0F7A5A]" />
              <span>
                Scheduled end date:{' '}
                <strong className="text-[#141413]">{previewEndDate}</strong>
              </span>
            </div>

            <button
              type="submit"
              disabled={isPending || sellers.length === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#0F7A5A] hover:bg-[#0B6E52] transition-all shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isPending ? 'Saving Campaign...' : 'Save Payment & Activate Ad'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Campaigns Timeline List */}
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#E7E3DA]">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-4 h-4 text-[#0F7A5A]" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#141413]">
                Ad Campaigns &amp; Schedule ({filteredCampaigns.length})
              </h2>
              <p className="text-xs text-[#8A847A]">
                Start/end timers update automatically. Revert, extend, or reinstate any campaign anytime.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <ExportCsvButton
              filename="campus-store-ad-revenue.csv"
              headers={[
                'Seller',
                'Package',
                'Placement',
                'Amount (GHS)',
                'Method',
                'Reference',
                'Status',
                'Starts At',
                'Ends At',
                'Revert Reason',
              ]}
              rows={filteredCampaigns.map((c) => [
                c.seller_name,
                c.package_name,
                c.target_type,
                Number(c.amount_ghs).toFixed(2),
                c.payment_method,
                c.payment_reference ?? '',
                computeAdProgress(c.starts_at, c.ends_at, c.status).effectiveStatus,
                c.starts_at,
                c.ends_at,
                c.revert_reason ?? '',
              ])}
              label="Export CSV"
            />
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar max-w-full">
              {filterTabs.map((tab) => {
                const isActive = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-[#F6F4EF] text-[#57534E] border-[#E7E3DA] hover:text-[#141413]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredCampaigns.length === 0 ? (
          <div className="py-10 text-center text-[#8A847A]">
            <Sparkles className="w-8 h-8 mx-auto mb-2 text-[#8A847A]" />
            <p className="text-xs sm:text-sm font-medium text-[#141413]">
              No ad campaigns match this filter
            </p>
            <p className="text-xs text-[#8A847A] mt-0.5">
              Record a paid ad above or switch filter tabs.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E7E3DA]">
            {filteredCampaigns.map((camp) => {
              const prog = computeAdProgress(camp.starts_at, camp.ends_at, camp.status);
              const statusPillClass =
                prog.effectiveStatus === 'active'
                  ? prog.isExpiringSoon
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-emerald-50 text-[#0F7A5A]'
                  : prog.effectiveStatus === 'scheduled'
                    ? 'bg-blue-50 text-blue-800'
                    : prog.effectiveStatus === 'reverted'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-[#F6F4EF] text-[#57534E]';

              const waPhone = camp.seller_whatsapp.replace(/[^0-9]/g, '');
              const waMsg = encodeURIComponent(
                `Hello ${camp.seller_name}, update regarding your "${camp.package_name}" ad on Campus Store (${formatAdminDateTime(
                  camp.starts_at
                )} – ${formatAdminDateTime(camp.ends_at)}).`
              );

              return (
                <div key={camp.id} className="py-4 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/store/${camp.storefront_slug}`}
                          target="_blank"
                          className="font-display text-sm font-bold text-[#141413] hover:text-[#0F7A5A]"
                        >
                          {camp.seller_name}
                        </Link>
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${statusPillClass}`}
                        >
                          {prog.effectiveStatus === 'active' && prog.isExpiringSoon
                            ? 'Expiring Soon'
                            : prog.effectiveStatus}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F7A5A] bg-[#F6F4EF] border border-[#E7E3DA] px-2.5 py-0.5 rounded-full tabular-nums">
                          GH₵{Number(camp.amount_ghs).toFixed(2)}
                        </span>
                      </div>

                      <p className="text-xs text-[#57534E]">
                        <strong className="font-semibold text-[#141413]">{camp.package_name}</strong>
                        {camp.listing_title && (
                          <>
                            {' '}
                            &middot; Item:{' '}
                            <Link
                              href={`/listings/${camp.listing_slug ?? ''}`}
                              target="_blank"
                              className="text-[#0F7A5A] hover:underline"
                            >
                              {camp.listing_title}
                            </Link>
                          </>
                        )}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8A847A]">
                        <span className="inline-flex items-center gap-1">
                          <CreditCard className="w-3 h-3" />
                          {camp.payment_method}
                          {camp.payment_reference ? ` · ${camp.payment_reference}` : ''}
                        </span>
                        {camp.hall_name && (
                          <>
                            <span>&middot;</span>
                            <span>{camp.hall_name}</span>
                          </>
                        )}
                        {camp.notes && (
                          <>
                            <span>&middot;</span>
                            <span className="italic">{camp.notes}</span>
                          </>
                        )}
                      </div>

                      {camp.revert_reason && (
                        <p className="text-[11px] text-rose-700 font-medium">
                          Revert reason: {camp.revert_reason}
                        </p>
                      )}
                    </div>

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {prog.effectiveStatus !== 'reverted' && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleExtend(camp, 3)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F6F4EF] hover:bg-[#EFECE4] text-[#141413] border border-[#E7E3DA] transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>+3d Extend</span>
                        </button>
                      )}

                      {(prog.effectiveStatus === 'active' ||
                        prog.effectiveStatus === 'scheduled') && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleRevert(camp)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <Undo2 className="w-3 h-3" />
                          <span>Revert Ad</span>
                        </button>
                      )}

                      {prog.effectiveStatus === 'reverted' && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleReinstate(camp)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0F7A5A] hover:bg-[#0B6E52] text-white transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reinstate</span>
                        </button>
                      )}

                      {waPhone && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${waMsg}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-[#0F7A5A] bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 transition-colors"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Start / End Timeline Progress Bar */}
                  <div className="rounded-2xl bg-[#F6F4EF]/80 border border-[#E7E3DA] p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#57534E]">
                        Starts:{' '}
                        <strong className="text-[#141413]">
                          {formatAdminDateTime(camp.starts_at)}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#141413]">
                        <Clock className="w-3 h-3 text-[#0F7A5A]" />
                        {prog.label}
                      </span>
                      <span className="text-[#57534E]">
                        Ends:{' '}
                        <strong className="text-[#141413]">
                          {formatAdminDateTime(camp.ends_at)}
                        </strong>
                      </span>
                    </div>

                    <div className="h-2 rounded-full bg-white border border-[#E7E3DA] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          prog.effectiveStatus === 'reverted'
                            ? 'bg-rose-400'
                            : prog.effectiveStatus === 'expired'
                              ? 'bg-[#8A847A]'
                              : prog.isExpiringSoon
                                ? 'bg-amber-500'
                                : 'bg-[#0F7A5A]'
                        }`}
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
