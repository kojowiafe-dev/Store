'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { InlineScript } from '@/components/ui/InlineScript';
import { ABOUT_SEEN_KEY } from '@/lib/about-seen';

/** Remember that this visitor has seen (or waved off) the about page. */
function markSeen() {
  try {
    localStorage.setItem(ABOUT_SEEN_KEY, '1');
  } catch {
    // Storage blocked (private mode): the strip just shows again next time.
  }
}

/**
 * "New here?" strip for first-time visitors, pointing to /about.
 *
 * The server can't know whether this browser has seen /about, so the strip is
 * rendered `hidden` and an inline script inside it un-hides it before the
 * first paint if the flag is missing (no flash, no layout jump). On client-side
 * navigations that script doesn't run, so the effect below does the same job.
 *
 * Note: the outer <div> carries no display class on purpose. A class like
 * `flex` would override the `hidden` attribute and show it to everyone.
 */
export function AboutIntroStrip() {
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      if (!localStorage.getItem(ABOUT_SEEN_KEY) && strip.current) strip.current.hidden = false;
    } catch {
      // ignore
    }
  }, []);

  const hide = () => {
    markSeen();
    if (strip.current) strip.current.hidden = true;
  };

  return (
    <div ref={strip} hidden suppressHydrationWarning className="animate-fade-up">
      <InlineScript
        html={`(function(){try{if(!localStorage.getItem('${ABOUT_SEEN_KEY}')){document.currentScript.parentElement.hidden=false}}catch(e){}})()`}
      />
      <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-[#062A20] py-3 pl-4 pr-2 text-white shadow-card sm:gap-4 sm:pl-5">
        <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6EE7B7] text-[#062A20] sm:flex">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-sm leading-snug">
          <span className="font-bold">New here?</span>{' '}
          <span className="text-white/75">See how Campus Store works, in about a minute.</span>
        </p>
        <Link
          href="/about"
          onClick={markSeen}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#6EE7B7] px-3.5 py-2 text-xs font-extrabold text-[#062A20] transition-transform hover:-translate-y-0.5 sm:text-sm"
        >
          Take a look
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={hide}
          aria-label="Dismiss"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
