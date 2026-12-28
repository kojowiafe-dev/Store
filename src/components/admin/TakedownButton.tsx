'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { takedownListing } from '@/actions/admin.actions';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';

export function TakedownButton({
  listingId,
  title,
  reason,
}: {
  listingId: string;
  title: string;
  reason: string;
}) {
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const handleTakedown = async () => {
    const res = await takedownListing(listingId, reason);
    if (!res.success) return res.error;
    toast.success('Listing removed from marketplace.');
    return null;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-400/30 hover:bg-rose-50 dark:hover:bg-rose-400/10 transition-colors cursor-pointer shrink-0"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Take down</span>
      </button>
      {isOpen && (
        <ConfirmDialog
          title="Take this listing down?"
          confirmLabel="Take down"
          pendingLabel="Taking down…"
          onConfirm={handleTakedown}
          onClose={() => setIsOpen(false)}
        >
          Buyers will no longer see{' '}
          <strong className="font-semibold text-ink">{title}</strong>. You can restore it later
          from the Removed tab.
        </ConfirmDialog>
      )}
    </>
  );
}
