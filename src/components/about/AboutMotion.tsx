'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/**
 * All of the /about page's motion, in one place.
 *
 * How it fits together:
 * - The page itself is a Server Component. It marks elements with data
 *   attributes (data-split, data-reveal, data-tilt, ...) and this wrapper finds
 *   them. The markup stays server-rendered and readable; only this file ships
 *   animation code to the browser.
 * - useGSAP (from @gsap/react) runs after React has put the DOM in place and,
 *   when the component unmounts, reverts every tween and ScrollTrigger it made.
 *   That matters in Next.js, where client navigation unmounts pages without a
 *   full reload. `scope` limits selector text to this page's DOM.
 * - gsap.matchMedia() runs a block only while its media query matches and
 *   cleans it up when it stops matching. That is how we honour
 *   prefers-reduced-motion and switch the pinned story off on small screens.
 *
 * Hero elements marked data-intro are hidden by CSS until GSAP reveals them,
 * so the server-rendered HTML never flashes before the intro plays. A CSS
 * failsafe in globals.css shows them anyway if JavaScript never arrives.
 */
export function AboutMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add(
        {
          motion: '(prefers-reduced-motion: no-preference)',
          desktop: '(min-width: 1024px)',
          finePointer: '(hover: hover) and (pointer: fine)',
        },
        (context) => {
          const { motion, desktop, finePointer } = context.conditions as {
            motion: boolean;
            desktop: boolean;
            finePointer: boolean;
          };
          // Event listeners we add by hand; removed when this block reverts.
          const cleanups: (() => void)[] = [];

          if (!motion) {
            // Reduced motion: no animation, just show what CSS hid.
            gsap.set(q('[data-intro]'), { autoAlpha: 1 });
            return;
          }

          /* ---------------- Hero intro ---------------- */
          gsap.set(q('[data-intro]'), { autoAlpha: 1 });

          // SplitText wraps each line in a clipping mask and each word in a
          // span, so words can rise up from behind an invisible edge.
          // autoSplit re-splits when fonts load or the width changes, and
          // returning the tween from onSplit lets SplitText rebuild it.
          q('[data-split]').forEach((el) => {
            SplitText.create(el, {
              type: 'lines,words',
              mask: 'lines',
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.words, {
                  yPercent: 115,
                  rotate: 4,
                  duration: 1.1,
                  ease: 'expo.out',
                  stagger: 0.07,
                  delay: 0.15,
                }),
            });
          });

          gsap.from(q('[data-hero-fade]'), {
            y: 26,
            autoAlpha: 0,
            duration: 1,
            ease: 'expo.out',
            stagger: 0.09,
            delay: 0.55,
          });

          // Floating photos: three nested layers so tweens never fight.
          // [data-float]      mouse parallax (x, y)
          // [data-float-pop]  entrance (scale, fade)
          // [data-float-bob]  endless gentle bobbing
          gsap.from(q('[data-float-pop]'), {
            scale: 0.4,
            y: 80,
            autoAlpha: 0,
            duration: 1.3,
            ease: 'back.out(1.5)',
            stagger: { each: 0.08, from: 'random' },
            delay: 0.3,
          });
          q('[data-float-bob]').forEach((el, i) => {
            gsap.to(el, {
              y: gsap.utils.random(-16, -6),
              rotation: gsap.utils.random(-2.5, 2.5),
              duration: gsap.utils.random(2.6, 4),
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              delay: 1.4 + i * 0.15,
            });
          });

          // Soft colour blobs drifting behind the hero.
          q('[data-blob]').forEach((el) => {
            gsap.to(el, {
              x: () => gsap.utils.random(-80, 80),
              y: () => gsap.utils.random(-60, 60),
              scale: () => gsap.utils.random(0.85, 1.2),
              duration: gsap.utils.random(7, 11),
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              repeatRefresh: true,
            });
          });

          // Mouse parallax. quickTo makes one reusable tween per property
          // and just retargets it, which is far cheaper than a new tween on
          // every pointermove event.
          const hero = q('[data-hero]')[0] as HTMLElement | undefined;
          if (hero && finePointer) {
            const movers = q('[data-float]').map((el) => ({
              depth: Number((el as HTMLElement).dataset.depth ?? 1),
              x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }),
              y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }),
            }));
            const onMove = (e: PointerEvent) => {
              const nx = e.clientX / window.innerWidth - 0.5;
              const ny = e.clientY / window.innerHeight - 0.5;
              movers.forEach((m) => {
                m.x(nx * 46 * m.depth);
                m.y(ny * 34 * m.depth);
              });
            };
            hero.addEventListener('pointermove', onMove);
            cleanups.push(() => hero.removeEventListener('pointermove', onMove));
          }

          // As the hero scrolls away, the collage lifts faster than the page.
          if (hero) {
            gsap.to(q('[data-hero-collage]'), {
              yPercent: -14,
              ease: 'none',
              scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
            });
          }

          /* ---------------- Marquee ---------------- */
          // The track holds the list twice, so sliding it by -50% lands on an
          // identical frame and the loop is seamless. Scrolling fast speeds it
          // up for a moment, then it eases back to cruising speed.
          q('[data-marquee]').forEach((m) => {
            const track = m.querySelector('[data-marquee-track]');
            if (!track) return;
            const reverse = (m as HTMLElement).dataset.direction === 'right';
            const loop = gsap.fromTo(
              track,
              { xPercent: reverse ? -50 : 0 },
              { xPercent: reverse ? 0 : -50, duration: 38, ease: 'none', repeat: -1 },
            );
            ScrollTrigger.create({
              trigger: m,
              start: 'top bottom',
              end: 'bottom top',
              onUpdate: (self) => {
                const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 350, 6);
                loop.timeScale(boost);
                gsap.to(loop, { timeScale: 1, duration: 1.2, ease: 'power2.out', overwrite: true });
              },
            });
          });

          /* ---------------- Scroll reveals ---------------- */
          // Headings rise line by line as they enter the viewport.
          q('[data-split-scroll]').forEach((el) => {
            SplitText.create(el, {
              type: 'lines',
              mask: 'lines',
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.lines, {
                  yPercent: 110,
                  duration: 1.1,
                  ease: 'expo.out',
                  stagger: 0.12,
                  scrollTrigger: { trigger: el, start: 'top 86%', once: true },
                }),
            });
          });

          // Everything else marked data-reveal fades up. batch() groups
          // elements that enter together so they stagger as a set.
          const reveals = q('[data-reveal]');
          gsap.set(reveals, { autoAlpha: 0, y: 44 });
          ScrollTrigger.batch(reveals, {
            start: 'top 88%',
            once: true,
            onEnter: (els) =>
              gsap.to(els, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.1 }),
          });

          /* ---------------- The buried-post story ---------------- */
          const story = q('[data-story]')[0] as HTMLElement | undefined;
          if (story && desktop) {
            const steps = q('[data-story-step]');
            const msgs = q('[data-chat-msg]');
            const col = q('[data-chat-col]')[0] as HTMLElement;
            const view = q('[data-chat-view]')[0] as HTMLElement;
            const counter = q('[data-chat-count]')[0] as HTMLElement;
            const counterPill = q('[data-chat-pill]');
            const searchBar = q('[data-chat-search]');
            const phone = q('[data-chat-phone]');
            const flood = msgs.length * 0.16;

            // Only now stack the steps on top of each other (CSS keys off this
            // attribute), so without JS or with reduced motion they stay a list.
            story.setAttribute('data-story-ready', '');
            cleanups.push(() => story.removeAttribute('data-story-ready'));
            gsap.set(steps.slice(1), { autoAlpha: 0, y: 36 });
            gsap.set(msgs, { autoAlpha: 0, y: 26, scale: 0.94 });
            gsap.set(searchBar, { autoAlpha: 0, y: -16 });
            gsap.set(counterPill, { autoAlpha: 0, scale: 0.8 });
            counter.textContent = '0';

            const count = { n: 0 };
            // scrub ties the timeline to the scrollbar; pin holds the section
            // in place while ~2.6 screens of scrolling play it through.
            const tl = gsap.timeline({
              defaults: { ease: 'power2.out' },
              scrollTrigger: {
                trigger: story,
                start: 'top top',
                end: '+=260%',
                pin: true,
                scrub: 0.8,
                invalidateOnRefresh: true,
              },
            });

            tl.to({}, { duration: 0.5 })
              .to(steps[0], { autoAlpha: 0, y: -36, duration: 0.4 })
              .to(steps[1], { autoAlpha: 1, y: 0, duration: 0.4 }, '<0.15')
              .to(counterPill, { autoAlpha: 1, scale: 1, duration: 0.3 }, '<')
              .to(msgs, { autoAlpha: 1, y: 0, scale: 1, duration: 0.25, stagger: 0.16 }, '<')
              // Slide the column up so the newest message sits at the bottom
              // and Efua's post is pushed out of view. Function values are
              // re-measured on refresh (invalidateOnRefresh).
              .to(col, { y: () => -(col.scrollHeight - view.clientHeight), ease: 'none', duration: flood }, '<')
              .to(
                count,
                {
                  n: 40,
                  duration: flood,
                  ease: 'none',
                  onUpdate: () => {
                    counter.textContent = String(Math.round(count.n));
                  },
                },
                '<',
              )
              .to(steps[1], { autoAlpha: 0, y: -36, duration: 0.4 })
              .to(steps[2], { autoAlpha: 1, y: 0, duration: 0.4 }, '<0.15')
              .to(searchBar, { autoAlpha: 1, y: 0, duration: 0.4 }, '<')
              .to({}, { duration: 0.4 })
              .to(steps[2], { autoAlpha: 0, y: -36, duration: 0.4 })
              .to(steps[3], { autoAlpha: 1, y: 0, duration: 0.4 }, '<0.15')
              .to(phone, { scale: 0.92, autoAlpha: 0.45, rotate: -3, duration: 0.6 }, '<')
              .to({}, { duration: 0.5 });
          }

          /* ---------------- How it works: drawn line ---------------- */
          // The path has pathLength={1}, so a dash of length 1 covers it all:
          // sliding the dash offset from 1 to 0 "draws" the line.
          q('[data-draw]').forEach((p) => {
            gsap.fromTo(
              p,
              { strokeDasharray: 1, strokeDashoffset: 1 },
              {
                strokeDashoffset: 0,
                ease: 'none',
                scrollTrigger: { trigger: p.closest('section'), start: 'top 70%', end: 'center 45%', scrub: true },
              },
            );
          });

          /* ---------------- Count-up numbers ---------------- */
          q('[data-count]').forEach((el) => {
            const end = Number((el as HTMLElement).dataset.count);
            const n = { v: 0 };
            el.textContent = '0';
            gsap.to(n, {
              v: end,
              duration: 1.8,
              ease: 'power3.out',
              scrollTrigger: { trigger: el, start: 'top 88%', once: true },
              onUpdate: () => {
                el.textContent = String(Math.round(n.v));
              },
            });
          });

          /* ---------------- Parallax and photo rows ---------------- */
          q('[data-parallax]').forEach((el) => {
            const speed = Number((el as HTMLElement).dataset.parallax ?? 1);
            gsap.fromTo(
              el,
              { yPercent: 8 * speed },
              {
                yPercent: -8 * speed,
                ease: 'none',
                scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
              },
            );
          });

          q('[data-row]').forEach((row) => {
            const reverse = (row as HTMLElement).dataset.row === 'right';
            gsap.fromTo(
              row,
              { xPercent: reverse ? -18 : 0 },
              {
                xPercent: reverse ? 0 : -18,
                ease: 'none',
                scrollTrigger: { trigger: row.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
              },
            );
          });

          /* ---------------- Seller notification ping ---------------- */
          q('[data-ping]').forEach((el) => {
            gsap
              .timeline({ repeat: -1, repeatDelay: 1.4, delay: 1 })
              .fromTo(
                el,
                { autoAlpha: 0, y: 14, scale: 0.9 },
                { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: 'back.out(2)' },
              )
              .to(el, { autoAlpha: 0, y: -10, duration: 0.4, ease: 'power2.in' }, '+=2.4');
          });

          /* ---------------- Closing headline ---------------- */
          q('[data-split-chars]').forEach((el) => {
            SplitText.create(el, {
              type: 'words,chars',
              mask: 'words',
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.chars, {
                  yPercent: 120,
                  rotate: 8,
                  duration: 0.9,
                  ease: 'back.out(1.6)',
                  stagger: 0.022,
                  scrollTrigger: { trigger: el, start: 'top 82%', once: true },
                }),
            });
          });

          /* ---------------- Pointer-only effects ---------------- */
          if (finePointer) {
            // Cards tilt towards the cursor; --mx/--my feed a CSS spotlight.
            q('[data-tilt]').forEach((card) => {
              const c = card as HTMLElement;
              gsap.set(c, { transformPerspective: 900 });
              const rx = gsap.quickTo(c, 'rotationX', { duration: 0.6, ease: 'power3' });
              const ry = gsap.quickTo(c, 'rotationY', { duration: 0.6, ease: 'power3' });
              const onMove = (e: PointerEvent) => {
                const r = c.getBoundingClientRect();
                const px = (e.clientX - r.left) / r.width;
                const py = (e.clientY - r.top) / r.height;
                ry((px - 0.5) * 9);
                rx(-(py - 0.5) * 9);
                c.style.setProperty('--mx', `${px * 100}%`);
                c.style.setProperty('--my', `${py * 100}%`);
              };
              const onLeave = () => {
                rx(0);
                ry(0);
              };
              c.addEventListener('pointermove', onMove);
              c.addEventListener('pointerleave', onLeave);
              cleanups.push(() => {
                c.removeEventListener('pointermove', onMove);
                c.removeEventListener('pointerleave', onLeave);
              });
            });

            // Magnetic buttons lean towards the cursor and spring back.
            q('[data-magnetic]').forEach((btn) => {
              const b = btn as HTMLElement;
              const x = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
              const y = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
              const onMove = (e: PointerEvent) => {
                const r = b.getBoundingClientRect();
                x((e.clientX - (r.left + r.width / 2)) * 0.35);
                y((e.clientY - (r.top + r.height / 2)) * 0.35);
              };
              const onLeave = () => {
                gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
              };
              b.addEventListener('pointermove', onMove);
              b.addEventListener('pointerleave', onLeave);
              cleanups.push(() => {
                b.removeEventListener('pointermove', onMove);
                b.removeEventListener('pointerleave', onLeave);
              });
            });
          }

          // Returned function: runs when this matchMedia block reverts.
          return () => cleanups.forEach((fn) => fn());
        },
      );
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
