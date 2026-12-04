'use client';

import { useEffect, useState } from 'react';

/**
 * Shared timing for the hero's rotating tiles.
 *
 * `step` counts advances since load; the current index is derived from it, so
 * there is a single piece of state. Rotation pauses while `pause()` is in
 * effect (hover/focus) and while the tab is hidden, and never runs when the OS
 * asks for reduced motion. `offsetMs` delays the first advance so two tiles
 * using the same interval change at different moments.
 */
export function useSlideshow({
  count,
  startIndex = 0,
  intervalMs = 4000,
  offsetMs = 0,
}: {
  count: number;
  startIndex?: number;
  intervalMs?: number;
  offsetMs?: number;
}) {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let interval: number | undefined;
    const tick = () => {
      if (!document.hidden) setStep((n) => n + 1);
    };
    const start = window.setTimeout(() => {
      tick();
      interval = window.setInterval(tick, intervalMs);
    }, intervalMs + offsetMs);

    return () => {
      window.clearTimeout(start);
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [paused, count, intervalMs, offsetMs]);

  const index = count > 0 ? (startIndex + step) % count : 0;

  return {
    index,
    /** Photos already shown plus the next one, so it downloads a slide ahead. */
    isMounted: (i: number) =>
      count > 0 && (i - startIndex + count) % count <= step + 1,
    pauseHandlers: {
      onMouseEnter: () => setPaused(true),
      onMouseLeave: () => setPaused(false),
      onFocus: () => setPaused(true),
      onBlur: () => setPaused(false),
    },
  };
}
