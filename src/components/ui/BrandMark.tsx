import React from 'react';

/**
 * The Campus Store logo, the "Split Pin": a map pin split into two halves,
 * green and mint, around a hole. Everything here is on campus, and easy to find.
 *
 * - BrandMark: the pin on its own, or beside live "campus store" text in the
 *   site header (small places: header, admin, avatars).
 * - BrandWordmark: "campus st●re" with the pin as the "o" (big moments).
 *   Never put BrandWordmark beside BrandMark: two pins repeat the idea.
 *
 * The full file set (app icons, PNGs, dark versions) lives in /public/brand.
 */

// Each half is one closed path with its half of the hole cut out, so the page
// shows through the hole (viewBox 15 15 70 82.5).
const PIN_LEFT = 'M50 16A34 34 0 0 0 25.98 74.08L46.46 94.48Q48.23 96.24 50 96.24L50 63A13 13 0 0 1 50 37Z';
const PIN_RIGHT = 'M50 16A34 34 0 0 1 74.02 74.08L53.54 94.48Q51.77 96.24 50 96.24L50 63A13 13 0 0 0 50 37Z';

export function BrandMark({
  className = 'h-8 w-auto',
  title,
}: {
  className?: string;
  /** Give a title only when the mark stands alone with no visible name next to it. */
  title?: string;
}) {
  return (
    <svg
      viewBox="15 15 70 82.5"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {/* Left half follows the accent (green in light mode, bright green in dark);
          right half is the brand dot colour (mint in light mode, cream in dark). */}
      <path d={PIN_LEFT} className="fill-accent" />
      <path d={PIN_RIGHT} className="fill-brand-dot" />
    </svg>
  );
}

export function BrandWordmark({ className = 'h-6 w-auto' }: { className?: string }) {
  // The lettering is outlined in the SVG files, so it looks identical everywhere.
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/wordmark-light.svg" alt="Campus Store" className={`${className} dark:hidden`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/wordmark-dark.svg"
        alt="Campus Store"
        className={`${className} hidden dark:block`}
      />
    </>
  );
}
