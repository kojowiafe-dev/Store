'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Megaphone } from 'lucide-react';
import { setPlatformAdsEnabled } from '@/actions/admin.actions';
import { useToast } from '@/components/ui/Toast';

interface AdminAdsToggleProps {
  initialEnabled: boolean;
}

export function AdminAdsToggle({ initialEnabled }: AdminAdsToggleProps) {
  const router = useRouter();
  const toast = useToast();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    const next = !enabled;
    startTransition(async () => {
      const result = await setPlatformAdsEnabled(next);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setEnabled(result.data.adsEnabled);
      toast.success(
        result.data.adsEnabled
          ? 'Advertisements enabled across Campus Store.'
          : 'Advertisements disabled — all ad CTAs and badges are now hidden.'
      );
      router.refresh();
    });
  };

  return (
    <div
      className={`surface-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border ${
        enabled
          ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
          : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div
          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
            enabled
              ? 'bg-emerald-500/15 text-accent'
              : 'bg-surface-muted text-ink-subtle'
          }`}
        >
          {enabled ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
        </div>

        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-ink">
              Site-wide Advertisements
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                enabled
                  ? 'bg-emerald-500/15 text-accent'
                  : 'bg-surface-muted text-ink-subtle border border-line'
              }`}
            >
              <Megaphone className="w-2.5 h-2.5" />
              <span>{enabled ? 'Enabled' : 'Disabled'}</span>
            </span>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            {enabled
              ? 'All ad banners, "Advertise Here" / "Boost Sales" links, and Featured badges are live on the marketplace.'
              : 'All advertisement banners, promotion links, and Featured badges are currently hidden from buyers and sellers. Existing campaigns remain saved.'}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        disabled={isPending}
        onClick={handleToggle}
        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-all shrink-0 disabled:opacity-50 cursor-pointer ${
          enabled
            ? 'btn-secondary hover:border-rose-300 dark:hover:border-rose-500/40'
            : 'btn-green'
        }`}
      >
        <span>
          {isPending
            ? 'Saving...'
            : enabled
              ? 'Disable Ads'
              : 'Enable Ads'}
        </span>
      </button>
    </div>
  );
}
