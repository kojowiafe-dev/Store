'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { SplitText } from 'gsap/SplitText';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { useGSAP } from '@gsap/react';
import { INTRO_KEY, THEME_KEY } from './v2-boot';
import { ABOUT_SEEN_KEY } from '@/lib/about-seen';

gsap.registerPlugin(
  useGSAP,
  ScrollTrigger,
  ScrollSmoother,
  SplitText,
  Draggable,
  InertiaPlugin,
  ScrambleTextPlugin,
  DrawSVGPlugin,
);

/**
 * All motion for /about-v2. Same idea as the first about page (server
 * markup, data-* hooks, useGSAP + matchMedia for cleanup and reduced
 * motion), plus:
 * - ScrollSmoother: weighted, smooth scrolling. It moves #smooth-content
 *   with transforms inside a fixed #smooth-wrapper, which is why the header
 *   and intro live outside that wrapper (position: fixed breaks inside a
 *   transformed parent). It also powers data-speed / data-lag parallax.
 * - An intro (DrawSVG draws the logo), once per browser session.
 * - Draggable + InertiaPlugin: stickers you can throw around the hero.
 * - A pinned section that scrolls sideways.
 * - ScrambleText on the small kicker labels.
 */
export function V2Motion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const q = gsap.utils.selector(root);

      // Client-side navigation fallback for the boot script (inline scripts
      // only run on a full page load).
      try {
        if (!el.hasAttribute('data-theme-set')) {
          const saved = localStorage.getItem(THEME_KEY);
          const theme =
            saved === 'light' || saved === 'dark'
              ? saved
              : window.matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark'
                : 'light';
          el.setAttribute('data-theme', theme);
          el.setAttribute('data-theme-set', '');
        }
        if (sessionStorage.getItem(INTRO_KEY)) el.setAttribute('data-intro-done', '');
        // Seen the about page: the home page's "New here?" strip can retire.
        localStorage.setItem(ABOUT_SEEN_KEY, '1');
      } catch {
        // storage blocked: keep the defaults
      }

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
          const cleanups: (() => void)[] = [];

          if (!motion) {
            el.setAttribute('data-intro-done', '');
            gsap.set(q('[data-intro]'), { autoAlpha: 1 });
            return;
          }

          /* -------- Smooth scrolling (must exist before ScrollTriggers) -------- */
          ScrollSmoother.create({
            wrapper: q('[data-smooth-wrapper]')[0],
            content: q('[data-smooth-content]')[0],
            smooth: 1.15,
            effects: true,
            smoothTouch: 0.1,
          });

          /* -------- Hero entrance, played after the intro -------- */
          const heroIn = () => {
            gsap.set(q('[data-intro]'), { autoAlpha: 1 });
            q('[data-split]').forEach((h) => {
              SplitText.create(h, {
                type: 'lines,words',
                mask: 'lines',
                autoSplit: true,
                onSplit: (self) =>
                  gsap.from(self.words, {
                    yPercent: 115,
                    rotate: 5,
                    duration: 1.1,
                    ease: 'expo.out',
                    stagger: 0.07,
                  }),
              });
            });
            gsap.from(q('[data-hero-fade]'), {
              y: 26,
              autoAlpha: 0,
              duration: 1,
              ease: 'expo.out',
              stagger: 0.09,
              delay: 0.35,
            });
            gsap.from(q('[data-pop]'), {
              scale: 0.3,
              autoAlpha: 0,
              rotate: () => gsap.utils.random(-25, 25),
              duration: 1.1,
              ease: 'back.out(1.7)',
              stagger: { each: 0.07, from: 'random' },
              delay: 0.15,
            });
          };

          /* -------- Intro: draw the logo, then lift the curtain -------- */
          const intro = q('[data-v2-intro]')[0] as HTMLElement | undefined;
          if (intro && !el.hasAttribute('data-intro-done')) {
            const tl = gsap.timeline({
              onComplete: () => {
                el.setAttribute('data-intro-done', '');
                try {
                  sessionStorage.setItem(INTRO_KEY, '1');
                } catch {
                  // ignore
                }
              },
            });
            tl.from(q('[data-intro-stroke]'), { drawSVG: '0%', duration: 0.9, ease: 'power2.inOut', stagger: 0.12 })
              .to(q('[data-intro-fill]'), { autoAlpha: 1, duration: 0.3 }, '-=0.15')
              .to(
                q('[data-intro-word]'),
                { duration: 0.7, scrambleText: { text: 'campus store', chars: 'lowerCase', speed: 0.6 } },
                '-=0.4',
              )
              .to(intro, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '+=0.25')
              .add(heroIn, '-=0.45');
          } else {
            heroIn();
          }

          /* -------- Bobbing for everything in the hero collage -------- */
          q('[data-bob]').forEach((b, i) => {
            gsap.to(b, {
              y: gsap.utils.random(-14, -5),
              rotation: gsap.utils.random(-2.5, 2.5),
              duration: gsap.utils.random(2.4, 3.8),
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              delay: 1 + i * 0.12,
            });
          });

          /* -------- Draggable stickers (and photos on desktop) -------- */
          // InertiaPlugin lets a sticker keep sliding after you let go, and
          // bounds keep it inside the hero. Each grab brings it to the front.
          const hero = q('[data-hero]')[0] as HTMLElement | undefined;
          if (hero) {
            let z = 30;
            const targets = [...q('[data-drag]'), ...(finePointer ? q('[data-drag-photo]') : [])];
            const drags = Draggable.create(targets, {
              bounds: hero,
              inertia: true,
              edgeResistance: 0.7,
              zIndexBoost: false,
              onPress() {
                z += 1;
                gsap.set(this.target, { zIndex: z });
                gsap.to(this.target, { scale: 1.08, duration: 0.2 });
              },
              onRelease() {
                gsap.to(this.target, { scale: 1, duration: 0.4, ease: 'back.out(2)' });
              },
            });
            cleanups.push(() => drags.forEach((d) => d.kill()));
          }

          /* -------- Header hides on the way down, returns on the way up -------- */
          const header = q('[data-v2-header]')[0];
          if (header) {
            const show = gsap.quickTo(header, 'yPercent', { duration: 0.45, ease: 'power3' });
            ScrollTrigger.create({
              start: 0,
              end: 'max',
              onUpdate: (self) => show(self.direction === 1 && self.scroll() > 160 ? -160 : 0),
            });
          }

          /* -------- Tickers -------- */
          q('[data-marquee]').forEach((m) => {
            const track = m.querySelector('[data-marquee-track]');
            if (!track) return;
            const reverse = (m as HTMLElement).dataset.direction === 'right';
            const loop = gsap.fromTo(
              track,
              { xPercent: reverse ? -50 : 0 },
              { xPercent: reverse ? 0 : -50, duration: 34, ease: 'none', repeat: -1 },
            );
            ScrollTrigger.create({
              trigger: m,
              start: 'top bottom',
              end: 'bottom top',
              onUpdate: (self) => {
                loop.timeScale(1 + Math.min(Math.abs(self.getVelocity()) / 350, 6));
                gsap.to(loop, { timeScale: 1, duration: 1.2, ease: 'power2.out', overwrite: true });
              },
            });
          });

          /* -------- Scrambled kickers and rising headings -------- */
          q('[data-scramble]').forEach((k) => {
            const text = k.textContent ?? '';
            gsap.set(k, { textContent: '' });
            gsap.to(k, {
              duration: 1.1,
              scrambleText: { text, chars: 'lowerCase', speed: 0.55, revealDelay: 0.15 },
              scrollTrigger: { trigger: k, start: 'top 90%', once: true },
            });
          });

          q('[data-split-scroll]').forEach((h) => {
            SplitText.create(h, {
              type: 'lines',
              mask: 'lines',
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.lines, {
                  yPercent: 110,
                  duration: 1.1,
                  ease: 'expo.out',
                  stagger: 0.12,
                  scrollTrigger: { trigger: h, start: 'top 86%', once: true },
                }),
            });
          });

          const reveals = q('[data-reveal]');
          gsap.set(reveals, { autoAlpha: 0, y: 44 });
          ScrollTrigger.batch(reveals, {
            start: 'top 90%',
            once: true,
            onEnter: (els) =>
              gsap.to(els, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.1 }),
          });

          /* -------- The buried-post story (pinned on desktop) -------- */
          const story = q('[data-story]')[0] as HTMLElement | undefined;
          if (story && desktop) {
            const steps = q('[data-story-step]');
            const msgs = q('[data-chat-msg]');
            const col = q('[data-chat-col]')[0] as HTMLElement;
            const view = q('[data-chat-view]')[0] as HTMLElement;
            const counter = q('[data-chat-count]')[0] as HTMLElement;
            const flood = msgs.length * 0.16;
            story.setAttribute('data-story-ready', '');
            cleanups.push(() => story.removeAttribute('data-story-ready'));
            gsap.set(steps.slice(1), { autoAlpha: 0, y: 36 });
            gsap.set(msgs, { autoAlpha: 0, y: 26, scale: 0.94 });
            gsap.set(q('[data-chat-search]'), { autoAlpha: 0, y: -16 });
            gsap.set(q('[data-chat-pill]'), { autoAlpha: 0, scale: 0.8 });
            counter.textContent = '0';
            const count = { n: 0 };

            gsap
              .timeline({
                defaults: { ease: 'power2.out' },
                scrollTrigger: {
                  trigger: story,
                  start: 'top top',
                  end: '+=260%',
                  pin: true,
                  scrub: 0.8,
                  invalidateOnRefresh: true,
                },
              })
              .to({}, { duration: 0.5 })
              .to(steps[0], { autoAlpha: 0, y: -36, duration: 0.4 })
              .to(steps[1], { autoAlpha: 1, y: 0, duration: 0.4 }, '<0.15')
              .to(q('[data-chat-pill]'), { autoAlpha: 1, scale: 1, duration: 0.3 }, '<')
              .to(msgs, { autoAlpha: 1, y: 0, scale: 1, duration: 0.25, stagger: 0.16 }, '<')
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
              .to(q('[data-chat-search]'), { autoAlpha: 1, y: 0, duration: 0.4 }, '<')
              .to({}, { duration: 0.4 })
              .to(steps[2], { autoAlpha: 0, y: -36, duration: 0.4 })
              .to(steps[3], { autoAlpha: 1, y: 0, duration: 0.4 }, '<0.15')
              .to(q('[data-chat-phone]'), { scale: 0.92, autoAlpha: 0.45, rotate: -3, duration: 0.6 }, '<')
              .to({}, { duration: 0.5 });
          }

          /* -------- Categories: vertical scroll moves the row sideways -------- */
          // The section is pinned while the track slides left by exactly its
          // overflow, so the last panel lands at the right edge as the pin ends.
          const hs = q('[data-hscroll]')[0] as HTMLElement | undefined;
          const track = q('[data-hscroll-track]')[0] as HTMLElement | undefined;
          const hview = q('[data-hscroll-view]')[0] as HTMLElement | undefined;
          if (hs && track && hview) {
            hview.style.overflowX = 'hidden';
            cleanups.push(() => {
              hview.style.overflowX = '';
            });
            const distance = () => Math.max(0, track.scrollWidth - hview.clientWidth);
            gsap.to(track, {
              x: () => -distance(),
              ease: 'none',
              scrollTrigger: {
                trigger: hs,
                start: 'top top',
                end: () => `+=${distance()}`,
                pin: true,
                scrub: 0.8,
                invalidateOnRefresh: true,
              },
            });
          }

          /* -------- How it works: the connector draws itself -------- */
          q('[data-draw]').forEach((p) => {
            gsap.fromTo(
              p,
              { drawSVG: '0%' },
              {
                drawSVG: '100%',
                ease: 'none',
                scrollTrigger: { trigger: p.closest('section'), start: 'top 70%', end: 'center 45%', scrub: true },
              },
            );
          });

          /* -------- Count-up numbers -------- */
          q('[data-count]').forEach((n) => {
            const end = Number((n as HTMLElement).dataset.count);
            const v = { v: 0 };
            n.textContent = '0';
            gsap.to(v, {
              v: end,
              duration: 1.8,
              ease: 'power3.out',
              scrollTrigger: { trigger: n, start: 'top 90%', once: true },
              onUpdate: () => {
                n.textContent = String(Math.round(v.v));
              },
            });
          });

          /* -------- Notification ping in the seller section -------- */
          q('[data-ping]').forEach((p) => {
            gsap
              .timeline({ repeat: -1, repeatDelay: 1.4, delay: 1 })
              .fromTo(p, { autoAlpha: 0, y: 14, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: 'back.out(2)' })
              .to(p, { autoAlpha: 0, y: -10, duration: 0.4, ease: 'power2.in' }, '+=2.4');
          });

          /* -------- Big closing lines, letter by letter -------- */
          q('[data-split-chars]').forEach((h) => {
            SplitText.create(h, {
              type: 'words,chars',
              mask: 'words',
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.chars, {
                  yPercent: 120,
                  rotate: 8,
                  duration: 0.9,
                  ease: 'back.out(1.6)',
                  stagger: 0.02,
                  scrollTrigger: { trigger: h, start: 'top 88%', once: true },
                }),
            });
          });

          /* -------- Pointer-only: tilt cards and magnetic buttons -------- */
          if (finePointer) {
            q('[data-tilt]').forEach((card) => {
              const c = card as HTMLElement;
              gsap.set(c, { transformPerspective: 900 });
              const rx = gsap.quickTo(c, 'rotationX', { duration: 0.6, ease: 'power3' });
              const ry = gsap.quickTo(c, 'rotationY', { duration: 0.6, ease: 'power3' });
              const onMove = (e: PointerEvent) => {
                const r = c.getBoundingClientRect();
                ry(((e.clientX - r.left) / r.width - 0.5) * 9);
                rx(-((e.clientY - r.top) / r.height - 0.5) * 9);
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

            q('[data-magnetic]').forEach((btn) => {
              const b = btn as HTMLElement;
              const x = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
              const y = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
              const onMove = (e: PointerEvent) => {
                const r = b.getBoundingClientRect();
                x((e.clientX - (r.left + r.width / 2)) * 0.35);
                y((e.clientY - (r.top + r.height / 2)) * 0.35);
              };
              const onLeave = () => gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
              b.addEventListener('pointermove', onMove);
              b.addEventListener('pointerleave', onLeave);
              cleanups.push(() => {
                b.removeEventListener('pointermove', onMove);
                b.removeEventListener('pointerleave', onLeave);
              });
            });
          }

          return () => cleanups.forEach((fn) => fn());
        },
      );
    },
    { scope: root },
  );

  return (
    <div ref={root} id="top" data-v2 data-theme="light" suppressHydrationWarning className="v2-root">
      {children}
    </div>
  );
}
