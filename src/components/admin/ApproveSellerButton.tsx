'use client';

import React, { useTransition } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { approveSeller } from '@/actions/admin.actions';
import { useToast } from '@/components/ui/Toast';

export function ApproveSellerButton({ sellerId }: { sellerId: string }) {
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const handleApprove = () => {
    startTransition(async () => {
      const res = await approveSeller(sellerId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success('Storefront approved and live.');
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleApprove}
      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-[#0F7A5A] hover:bg-[#0B6E52] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
    >
      <CheckCircle2 className="w-3.5 h-3.5" />
      <span>{isPending ? 'Approving...' : 'Approve Storefront'}</span>
    </button>
  );
}
