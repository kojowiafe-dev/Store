'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Search, ArrowUpRight } from 'lucide-react';
import type { HeroSearch } from '@/lib/about-content';

/**
 * A search bar that types example searches, with sample results underneath.
 *
 * The server renders the first search fully typed, so the hero looks complete
 * before any JavaScript runs. After hydration a small async loop deletes and
 * retypes queries. The `alive` flag stops the loop when the component
 * unmounts, so it never sets state on an unmounted component.
 *
 * The bar is a real link: tapping it runs the current search on the store.
 */
export function TypingSearch({ searches }: { searches: HeroSearch[] }) {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(searches[0].query);

  useEffect(() => {
    // People who ask their OS for less motion get a still search bar.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let alive = true;
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    (async () => {
      let i = 0;
      while (alive) {
        await sleep(2200);
        const current = searches[i].query;
        for (let n = current.length; n >= 0 && alive; n--) {
          setText(current.slice(0, n));
          await sleep(26);
        }
        if (!alive) return;
        i = (i + 1) % searches.length;
        setIndex(i);
        const next = searches[i].query;
        for (let n = 1; n <= next.length && alive; n++) {
          setText(next.slice(0, n));
          // A little randomness makes the typing feel human.
          await sleep(60 + Math.random() * 60);
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [searches]);

  const active = searches[index];

  return (
    <div className="w-full max-w-xl">
      <Link
        href={`/?q=${encodeURIComponent(active.query)}`}
        aria-label={`Search Campus Store for ${active.query}`}
        className="group flex items-center gap-3 rounded-full bg-white/95 text-[#141413] pl-5 pr-2 py-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/40 transition-transform duration-300 hover:-translate-y-0.5"
      >
        <Search className="w-5 h-5 shrink-0 text-[#0F7A5A]" aria-hidden="true" />
        <span className="flex-1 min-w-0 truncate text-base sm:text-lg font-semibold">
          {text}
          <span className="about-caret" aria-hidden="true" />
        </span>
        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#141413] text-white text-sm font-bold px-4 py-2.5 transition-colors group-hover:bg-[#0F7A5A]">
          Search
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </span>
      </Link>

      {/* Sample results. The key restarts the entry animation per search. */}
      <div key={active.query} className="mt-4 flex items-center gap-3">
        {active.results.map((r, i) => (
          <div
            key={r.photo.src}
            className="relative w-[30%] max-w-[120px] aspect-square rounded-2xl overflow-hidden ring-1 ring-white/25 shadow-lg animate-fade-up"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <Image
              src={r.photo.src}
              alt={r.photo.alt}
              fill
              sizes="120px"
              className="object-cover"
            />
            <span className="absolute left-1.5 bottom-1.5 rounded-full bg-white/95 text-[#141413] text-[11px] font-extrabold px-2 py-0.5">
              {r.price}
            </span>
          </div>
        ))}
        <p className="hidden sm:block text-sm opacity-75 leading-snug max-w-[140px]">
          Sample results from sellers across campus
        </p>
      </div>
    </div>
  );
}
