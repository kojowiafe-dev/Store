'use client';

import { useLinkStatus } from 'next/link';
import { cn } from '@/lib/utils';

/**
 * Renders inside a <Link>. While that link's navigation is in flight it swaps
 * in a small spinner, so taps on filter chips get instant feedback even though
 * only the results grid reloads.
 */
export function LinkPendingIndicator({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { pending } = useLinkStatus();
  if (!pending) return <>{children}</>;
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block w-3.5 h-3.5 rounded-full border-2 border-current border-r-transparent animate-spin',
        className
      )}
    />
  );
}
