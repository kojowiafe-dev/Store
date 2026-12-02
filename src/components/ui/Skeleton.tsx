import React from 'react';
import { cn } from '@/lib/utils';

/** A single shimmering placeholder block. Size and shape come from className. */
export function Bone({ className }: { className?: string }) {
  return <div aria-hidden className={cn('img-well rounded-full', className)} />;
}

/** Wraps a skeleton screen so assistive tech announces loading once. */
export function SkeletonScreen({
  label = 'Loading',
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={cn('animate-fade-in', className)}>
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

/** Mirrors ListingCard: 4:5 photo, store line, two-line title, price + chat. */
export function ListingCardSkeleton() {
  return (
    <div className="flex flex-col">
      <Bone className="aspect-[4/5] w-full rounded-[22px]" />
      <div className="pt-3 px-0.5 space-y-2">
        <Bone className="h-3 w-1/2" />
        <Bone className="h-3.5 w-11/12" />
        <Bone className="h-3.5 w-2/3" />
        <div className="flex items-center justify-between pt-1.5">
          <Bone className="h-5 w-16" />
          <Bone className="h-7 w-14" />
        </div>
      </div>
    </div>
  );
}

/** Mirrors the ListingFeed grid (2 / 3 / 4 columns). */
export function ListingGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-8">
      {Array.from({ length: count }, (_, i) => (
        <ListingCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** A horizontal row of pill-shaped filter chips. */
export function ChipRowSkeleton({ count = 6 }: { count?: number }) {
  const widths = ['w-24', 'w-20', 'w-28', 'w-20', 'w-24', 'w-16', 'w-24', 'w-20'];
  return (
    <div className="flex items-center gap-2 overflow-hidden">
      {Array.from({ length: count }, (_, i) => (
        <Bone key={i} className={cn('h-9 shrink-0', widths[i % widths.length])} />
      ))}
    </div>
  );
}

/** Section title on the left, sort + view toggles on the right. */
export function FeedHeaderSkeleton() {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="space-y-2">
        <Bone className="h-5 w-36" />
        <Bone className="h-3 w-20" />
      </div>
      <div className="flex items-center gap-2">
        <Bone className="h-8 w-28" />
        <Bone className="h-8 w-16" />
      </div>
    </div>
  );
}
