'use client';

import React, { useTransition } from 'react';
import { Trash2 } from 'lucide-react';
import { takedownListing } from '@/actions/admin.actions';
import { useToast } from '@/components/ui/Toast';

export function TakedownButton({
  listingId,
  reason,
}: {
  listingId: string;
  reason: string;
}) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleTakedown = () => {
    if (confirm('Take this listing down? Buyers will no longer see it.')) {
      startTransition(async () => {
        const res = await takedownListing(listingId, reason);
        if (!res.success) {
          toast.error(res.error);
          return;
        }
        toast.success('Listing removed from marketplace.');
      });
    }
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleTakedown}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-400/30 hover:bg-rose-50 dark:hover:bg-rose-400/10 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>{isPending ? 'Taking down…' : 'Take down'}</span>
    </button>
  );
}
