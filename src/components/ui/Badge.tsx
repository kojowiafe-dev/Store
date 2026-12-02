import React from 'react';
import { cn } from '@/lib/utils';
import type { ListingAvailabilityStatus } from '@/types/database.types';

export function StatusBadge({
  status,
  className,
}: {
  status: ListingAvailabilityStatus;
  className?: string;
}) {
  switch (status) {
    case 'AVAILABLE':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink border border-surface/70 shadow-sm',
            className
          )}
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
          </span>
          Available
        </span>
      );
    case 'NEEDS_CONFIRMATION':
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink border border-surface/70 shadow-sm',
            className
          )}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Confirming
        </span>
      );
    case 'SOLD_OUT':
      return (
        <span
          className={cn(
            'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink-muted border border-surface/70 shadow-sm',
            className
          )}
        >
          Sold Out
        </span>
      );
    case 'EXPIRED':
      return (
        <span
          className={cn(
            'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink-subtle border border-surface/70 shadow-sm',
            className
          )}
        >
          Expired
        </span>
      );
    case 'PAUSED':
      return (
        <span
          className={cn(
            'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink-muted border border-surface/70 shadow-sm',
            className
          )}
        >
          Paused
        </span>
      );
    case 'DRAFT':
      return (
        <span
          className={cn(
            'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface/90 backdrop-blur-md text-ink-muted border border-surface/70 shadow-sm',
            className
          )}
        >
          Draft
        </span>
      );
    case 'REMOVED':
      return (
        <span
          className={cn(
            'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50/90 dark:bg-rose-400/10 backdrop-blur-md text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-400/25 shadow-sm',
            className
          )}
        >
          Removed
        </span>
      );
    default:
      return null;
  }
}
