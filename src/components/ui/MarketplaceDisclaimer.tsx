import React from 'react';
import { Info } from 'lucide-react';
import { PLATFORM_NAME } from '@/lib/constants';

/**
 * Buyer-facing disclaimer (decision OD-04 in docs/ASSUMPTIONS_AND_OPEN_QUESTIONS.md).
 * Campus Store is a discovery platform: it never handles money or delivery,
 * so every page with a "contact seller" action states that plainly.
 */
export const MARKETPLACE_DISCLAIMER = `${PLATFORM_NAME} connects buyers and sellers across campus. We do not handle payments, guarantee transactions, or arrange delivery. All arrangements and payments are made directly between you and the seller.`;

export function MarketplaceDisclaimer({ className = '' }: { className?: string }) {
  return (
    <p
      className={`flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-subtle font-normal ${className}`}
    >
      <Info className="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden="true" />
      <span>{MARKETPLACE_DISCLAIMER}</span>
    </p>
  );
}
