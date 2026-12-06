'use client';

import React, { useTransition } from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { confirmAllNeedingConfirmation } from '@/actions/listing.actions';
import { useToast } from '@/components/ui/Toast';

/**
 * Top-of-dashboard prompt: what needs the seller today, with a one-tap fix.
 * Shows nothing but a quiet hint when everything is up to date.
 */
export function NeedsAttentionBar({
  needsConfirmTitles,
  expiredCount,
  hallName,
}: {
  needsConfirmTitles: string[];
  expiredCount: number;
  hallName: string;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const needsCount = needsConfirmTitles.length;

  if (needsCount === 0 && expiredCount === 0) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-line/80 bg-surface px-4 py-3 text-xs text-ink-muted leading-relaxed">
        <Clock className="w-4 h-4 text-ink-subtle shrink-0 mt-0.5" />
        <p>
          <span className="font-medium text-ink">
            All listings are up to date.
          </span>{' '}
          Each one asks you to confirm stock before it expires, so buyers in{' '}
          {hallName} only see what you really have.
        </p>
      </div>
    );
  }

  const handleConfirmAll = () => {
    startTransition(async () => {
      const res = await confirmAllNeedingConfirmation();
      if (res.success) {
        toast.success(
          res.data.confirmed === 1
            ? '1 listing confirmed and its timer restarted.'
            : `${res.data.confirmed} listings confirmed and their timers restarted.`
        );
      } else {
        toast.error(res.error);
      }
    });
  };

  const preview = needsConfirmTitles.slice(0, 3).join(', ');
  const more = needsCount - Math.min(needsCount, 3);

  return (
    <section
      aria-label="Needs your attention"
      className="rounded-2xl border border-amber-200 dark:border-amber-400/25 bg-amber-50 dark:bg-amber-400/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
            {needsCount > 0
              ? `${needsCount} ${needsCount === 1 ? 'listing needs' : 'listings need'} your confirmation`
              : `${expiredCount} ${expiredCount === 1 ? 'listing has' : 'listings have'} expired`}
          </p>
          <p className="text-xs text-amber-900/80 dark:text-amber-300/90 leading-relaxed">
            {needsCount > 0 && (
              <>
                {preview}
                {more > 0 && ` and ${more} more`}. Still in stock? Confirm to
                keep {needsCount === 1 ? 'it' : 'them'} visible.
              </>
            )}
            {needsCount > 0 && expiredCount > 0 && ' '}
            {expiredCount > 0 &&
              `${expiredCount} expired ${expiredCount === 1 ? 'listing is' : 'listings are'} hidden from buyers: tap Relist below if you have them again.`}
          </p>
        </div>
      </div>

      {needsCount > 0 && (
        <button
          type="button"
          onClick={handleConfirmAll}
          disabled={isPending}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold bg-amber-600 text-white hover:bg-amber-700 shadow-2xs transition-colors disabled:opacity-60 shrink-0 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>
            {isPending
              ? 'Confirming…'
              : needsCount === 1
                ? 'Confirm'
                : `Confirm all ${needsCount}`}
          </span>
        </button>
      )}
    </section>
  );
}
