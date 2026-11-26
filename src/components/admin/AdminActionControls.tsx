'use client';

import React, { useTransition } from 'react';
import { RefreshCw, Sparkles, XCircle } from 'lucide-react';
import {
  dismissReport,
  runAdminExpirySweep,
  toggleFeaturedListing,
  toggleFeaturedStorefront,
} from '@/actions/admin.actions';
import { useToast } from '@/components/ui/Toast';

export function RunExpirySweepButton() {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleRun = () => {
    startTransition(async () => {
      const res = await runAdminExpirySweep();
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `Sweep complete: ${res.data.needsConfirmationCount} marked for confirmation, ${res.data.expiredCount} expired.`
      );
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleRun}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-ug-navy hover:bg-ug-navy-light text-white transition-colors shadow-2xs disabled:opacity-50 cursor-pointer shrink-0"
    >
      <RefreshCw className={`w-3.5 h-3.5 ${isPending ? 'animate-spin' : ''}`} />
      <span>{isPending ? 'Running Sweep...' : 'Run Expiry Sweep'}</span>
    </button>
  );
}

interface FeatureToggleButtonProps {
  targetType: 'listing' | 'storefront';
  targetId: string;
  isFeatured: boolean;
  durationDays?: number;
}

export function FeatureToggleButton({
  targetType,
  targetId,
  isFeatured,
  durationDays,
}: FeatureToggleButtonProps) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const days = durationDays ?? (targetType === 'listing' ? 3 : 7);

  const handleToggle = () => {
    startTransition(async () => {
      const nextFeatured = !isFeatured;
      const res =
        targetType === 'listing'
          ? await toggleFeaturedListing(targetId, nextFeatured, days)
          : await toggleFeaturedStorefront(targetId, nextFeatured, days);

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        nextFeatured
          ? `Featured boost activated for ${days} days.`
          : 'Featured boost removed.'
      );
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleToggle}
      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 cursor-pointer shrink-0 ${
        isFeatured
          ? 'bg-amber-50 text-amber-800 border-amber-300/90 hover:bg-amber-100/80'
          : 'bg-white text-neutral-700 border-neutral-200/90 hover:border-ug-navy/40 hover:text-ug-navy'
      }`}
    >
      <Sparkles className={`w-3 h-3 ${isFeatured ? 'text-amber-600' : 'text-neutral-400'}`} />
      <span>
        {isPending
          ? 'Saving...'
          : isFeatured
            ? 'Featured (Remove)'
            : `Boost (${days}d)`}
      </span>
    </button>
  );
}

export function DismissReportButton({ reportId }: { reportId: string }) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleDismiss = () => {
    startTransition(async () => {
      const res = await dismissReport(reportId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.info('Report dismissed.');
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleDismiss}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-600 bg-neutral-100 hover:bg-neutral-200/80 transition-colors disabled:opacity-50 cursor-pointer"
    >
      <XCircle className="w-3.5 h-3.5" />
      <span>{isPending ? 'Dismissing...' : 'Dismiss'}</span>
    </button>
  );
}
