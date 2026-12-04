'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import type { SpotlightCollection } from '@/lib/spotlight-collections';
import { useSlideshow } from '@/components/home/useSlideshow';

/** Time each photo stays up. The brief was "every 3–5 seconds". */
const SLIDE_MS = 4000;

/**
 * The hero's tall lifestyle tile, crossfading through the curated photos.
 *
 * - Starts on `startIndex` (picked at random on the server) so first paint
 *   matches the server HTML: no hydration mismatch, no flash.
 * - Pauses while hovered or keyboard-focused, and while the tab is hidden.
 * - Does not auto-advance when the OS asks for reduced motion.
 * - Only mounts photos that have been shown or are next, so the page does
 *   not download every photo up front.
 */
export function SpotlightCarousel({
  collections,
  startIndex,
}: {
  collections: readonly SpotlightCollection[];
  startIndex: number;
}) {
  const { index, isMounted, pauseHandlers } = useSlideshow({
    count: collections.length,
    startIndex,
    intervalMs: SLIDE_MS,
  });

  const current = collections[index];

  return (
    <Link
      href={current.href}
      {...pauseHandlers}
      className="relative col-span-1 row-span-2 rounded-[28px] overflow-hidden min-h-[260px] sm:min-h-[340px] bg-surface-sunken border border-line shadow-card hover:shadow-card-hover transition-shadow duration-300 group"
    >
      {collections.map((c, i) =>
        isMounted(i) ? (
          <Image
            key={c.id}
            src={c.imageUrl}
            alt={i === index ? c.alt : ''}
            aria-hidden={i !== index}
            fill
            sizes="(max-width: 1024px) 50vw, 22vw"
            priority={i === startIndex}
            className={`object-cover transition-[opacity,transform] duration-[1200ms] ease-out ${
              i === index ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.04]'
            }`}
          />
        ) : null
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

      <div className="absolute bottom-4 left-4 right-4 z-10 text-white">
        {/* key restarts the fade-up animation on each new caption */}
        <div key={current.id} className="animate-fade-up">
          <p className="font-display text-lg sm:text-xl font-bold leading-[1.15] tracking-tight text-balance">
            {current.caption}
          </p>
          <p className="mt-2 text-xs text-white/80 inline-flex items-center gap-1 group-hover:text-white transition-colors">
            <span>{current.cta}</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </p>
        </div>

        {/* Position in the slideshow; decorative, since the link is the action */}
        <div aria-hidden className="mt-3 flex gap-1">
          {collections.map((c, i) => (
            <span
              key={c.id}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
              }`}
            />
          ))}
        </div>
      </div>
    </Link>
  );
}
