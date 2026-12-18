'use client';

import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { Moon, Sun } from 'lucide-react';
import { THEME_KEY } from './v2-boot';

/**
 * An in-page link that scrolls smoothly. With ScrollSmoother running, the
 * page content is moved by transforms, so a plain #hash jump would fight it;
 * we ask the smoother to scroll instead and fall back to native smooth scroll.
 */
export function V2ScrollLink({
  href,
  className,
  children,
}: {
  href: `#${string}`;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        const target = href === '#top' ? document.body : document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const smoother = ScrollSmoother.get();
        if (smoother) {
          smoother.scrollTo(href === '#top' ? 0 : target, true, 'top 84px');
        } else if (href === '#top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }}
    >
      {children}
    </a>
  );
}

/**
 * Light/dark switch. Both icons are rendered and CSS shows the right one from
 * the root's data-theme, so the server HTML and the browser always agree
 * (no React state that could mismatch during hydration).
 */
export function V2ThemeToggle({ className }: { className?: string }) {
  return (
    <button
      type="button"
      aria-label="Switch between light and dark"
      className={className}
      onClick={() => {
        const root = document.querySelector<HTMLElement>('[data-v2]');
        if (!root) return;
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {
          // Private browsing can block storage; the switch still works.
        }
      }}
    >
      <Moon className="v2-show-light h-[18px] w-[18px]" aria-hidden="true" />
      <Sun className="v2-show-dark h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
}
