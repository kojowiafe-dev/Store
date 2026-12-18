import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Hand,
  Handshake,
  MessageCircle,
  Search,
  Store,
} from 'lucide-react';
import { InlineScript } from '@/components/ui/InlineScript';
import { TypingSearch } from '@/components/about/TypingSearch';
import { V2Motion } from '@/components/about-v2/V2Motion';
import { V2ScrollLink, V2ThemeToggle } from '@/components/about-v2/V2Controls';
import { V2Video } from '@/components/about-v2/V2Video';
import { V2_BOOT_SCRIPT } from '@/components/about-v2/v2-boot';
import {
  CATEGORY_PANELS,
  CHAT_FLOOD,
  FAQS,
  HERO_SEARCHES,
  MARQUEE_ITEMS,
  PHOTOS,
  SLANG_TICKER,
  V2_STORY_STEPS,
} from '@/lib/about-v2-content';

const DESCRIPTION =
  'The group chat is not a store. Campus Store puts every student seller at the University of Ghana, Legon in one search.';

export const metadata: Metadata = {
  title: 'About',
  description: DESCRIPTION,
  alternates: { canonical: '/about' },
  openGraph: { title: 'Campus Store: the plug directory', description: DESCRIPTION, url: '/about' },
};

const PIN_LEFT = 'M50 16A34 34 0 0 0 25.98 74.08L46.46 94.48Q48.23 96.24 50 96.24L50 63A13 13 0 0 1 50 37Z';
const PIN_RIGHT = 'M50 16A34 34 0 0 1 74.02 74.08L53.54 94.48Q51.77 96.24 50 96.24L50 63A13 13 0 0 0 50 37Z';

function Pin({ size = 22, a, b }: { size?: number; a: string; b: string }) {
  return (
    <svg width={size} height={size * 1.18} viewBox="15 15 70 82.5" aria-hidden="true">
      <path d={PIN_LEFT} fill={a} />
      <path d={PIN_RIGHT} fill={b} />
    </svg>
  );
}

/* Shared looks. Colours come from CSS variables (globals.css, [data-v2]),
   so the light/dark switch only flips variables. */
const kicker = 'text-xs font-extrabold uppercase tracking-[0.22em] text-[var(--v-accent)]';
const h2 = 'font-display text-[clamp(2.3rem,4.8vw,4rem)] font-extrabold lowercase leading-[0.95] tracking-[-0.04em]';
const accent = 'font-serif font-normal italic tracking-[-0.01em] text-[var(--v-accent)]';
const card =
  'v2-card rounded-[28px] border-[3px] border-[var(--v-line)] bg-[var(--v-card)] shadow-[6px_6px_0_var(--v-shadow)]';

/*
 * /about: the Gen Z version of the overview page, with its own header and
 * footer (no logins, no app bar) and a light/dark switch. The first version
 * is kept at /about-v1 (src/app/(public)/about-v1). Structure:
 *   V2Motion root ([data-v2], theme + motion)
 *     boot script, intro curtain, fixed header   <- outside the smoother
 *     #smooth-wrapper > #smooth-content          <- everything that scrolls
 */
export default function AboutPage() {
  return (
    <V2Motion>
      <InlineScript html={V2_BOOT_SCRIPT} />

      {/* ---------------- intro curtain (once per session) ---------------- */}
      <div data-v2-intro aria-hidden="true" className="v2-intro fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-[var(--v-hero)]">
        <svg width="86" height="101" viewBox="15 15 70 82.5">
          <path data-intro-fill className="opacity-0" d={PIN_LEFT} fill="var(--v-hero-ink)" />
          <path data-intro-fill className="opacity-0" d={PIN_RIGHT} fill="var(--v-logo-b)" />
          <path data-intro-stroke d={PIN_LEFT} fill="none" stroke="var(--v-hero-ink)" strokeWidth="2.2" strokeLinejoin="round" />
          <path data-intro-stroke d={PIN_RIGHT} fill="none" stroke="var(--v-hero-ink)" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
        <span data-intro-word className="h-10 font-display text-4xl font-extrabold tracking-tight text-[var(--v-hero-ink)]" />
      </div>

      {/* ---------------- floating header ---------------- */}
      <header data-v2-header className="fixed inset-x-0 top-3 z-50 px-3">
        <nav className="mx-auto flex max-w-5xl items-center gap-1.5 rounded-full border border-[var(--v-soft-line)] bg-[var(--v-header)] px-2 py-2 text-[var(--v-ink)] shadow-[0_12px_40px_-18px_rgba(0,0,0,0.35)] backdrop-blur-xl">
          <V2ScrollLink href="#top" className="flex items-center gap-2 rounded-full px-2.5 py-1">
            <Pin a="var(--v-accent)" b="#6EE7B7" />
            <span className="whitespace-nowrap font-display text-base font-extrabold tracking-tight sm:text-lg">campus store</span>
          </V2ScrollLink>
          <div className="ml-auto hidden items-center md:flex">
            {[
              ['#story', 'story'],
              ['#how', 'how it works'],
              ['#categories', 'categories'],
              ['#sellers', 'sellers'],
              ['#faq', 'faq'],
            ].map(([href, label]) => (
              <V2ScrollLink
                key={href}
                href={href as `#${string}`}
                className="rounded-full px-3 py-2 text-sm font-bold text-[var(--v-muted)] transition-colors hover:bg-[var(--v-soft-line)] hover:text-[var(--v-ink)]"
              >
                {label}
              </V2ScrollLink>
            ))}
          </div>
          <V2ThemeToggle className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--v-soft-line)] transition-colors hover:bg-[var(--v-soft-line)] md:ml-1" />
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--v-ink)] px-4 py-2.5 text-sm font-extrabold text-[var(--v-page)] transition-transform hover:-translate-y-0.5"
          >
            open the store
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <div data-smooth-wrapper id="smooth-wrapper">
        <div data-smooth-content id="smooth-content">
          {/* ================================ HERO ================================ */}
          <section data-hero className="about-grain relative overflow-hidden bg-[var(--v-hero)] text-[var(--v-hero-ink)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute -left-32 top-10 h-[28rem] w-[28rem] rounded-full bg-white opacity-40 blur-[110px]" />
              <div className="absolute -right-24 bottom-0 h-[24rem] w-[24rem] rounded-full bg-[#FFC857] opacity-40 blur-[120px]" />
            </div>

            <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 pb-24 pt-28 sm:px-6 lg:min-h-[100svh] lg:grid-cols-[1.08fr_1fr] lg:px-8 lg:pb-16 lg:pt-24">
              <div data-intro>
                <p data-hero-fade className="inline-flex items-center gap-2 rounded-full bg-[var(--v-hero-chip)] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.18em]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--v-hero-accent)] opacity-70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--v-hero-accent)]" />
                  </span>
                  built by students at UG Legon
                </p>
                <h1 data-split className="mt-6 font-display text-[clamp(3rem,6.2vw,5.6rem)] font-extrabold leading-[0.9] tracking-[-0.05em]">
                  the group chat is not a store,{' '}
                  <span className="font-serif font-normal italic tracking-[-0.02em] text-[var(--v-hero-accent)]">bestie.</span>
                </h1>
                <p data-hero-fade className="mt-6 max-w-lg text-lg font-medium leading-relaxed opacity-80">
                  Campus Store puts every student seller at the University of
                  Ghana, Legon in one search. Find what you need, chat the
                  seller, meet on campus.
                </p>
                <div data-hero-fade className="mt-8">
                  <TypingSearch searches={HERO_SEARCHES} />
                </div>
                <div data-hero-fade className="mt-9 flex flex-wrap items-center gap-3">
                  <Link href="/" className="inline-flex items-center gap-2 rounded-full bg-[#141413] px-6 py-3.5 text-[15px] font-extrabold text-white transition-transform hover:-translate-y-0.5">
                    open the store
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <V2ScrollLink href="#how" className="inline-flex items-center gap-2 rounded-full border-2 border-current px-6 py-3 text-[15px] font-extrabold">
                    how it works ↓
                  </V2ScrollLink>
                </div>
              </div>

              {/* collage: photos (draggable on desktop) and stickers (draggable everywhere) */}
              <div data-intro className="relative mx-auto h-[440px] w-full max-w-[540px] sm:h-[520px]">
                {[
                  { p: PHOTOS.perfume, box: 'left-[3%] top-[3%] w-[40%] aspect-[4/5]', tilt: '-rotate-[5deg]', l: 'perfumes' },
                  { p: PHOTOS.khebab, box: 'right-[2%] top-[8%] w-[38%] aspect-[4/5]', tilt: 'rotate-[6deg]', l: 'food' },
                  { p: PHOTOS.sneakers, box: 'left-[8%] bottom-[4%] w-[37%] aspect-square', tilt: 'rotate-[4deg]', l: 'shoes' },
                  { p: PHOTOS.braids, box: 'right-[4%] bottom-[8%] w-[42%] aspect-[4/3]', tilt: '-rotate-[4deg]', l: 'braids' },
                ].map(({ p, box, tilt, l }) => (
                  // drag (position) > pop (entrance) > bob (idle) > card (tilt)
                  <div key={l} data-drag-photo className={`absolute ${box} cursor-grab active:cursor-grabbing`}>
                    <div data-pop className="absolute inset-0">
                      <div data-bob className="absolute inset-0">
                        <div className={`absolute inset-0 overflow-hidden rounded-[24px] border-[3px] border-[#141413] shadow-[6px_6px_0_#141413] ${tilt}`}>
                          <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 220px, 40vw" className="pointer-events-none object-cover" loading="eager" />
                          <span className="absolute bottom-2 left-2 rounded-full bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#141413]">{l}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {[
                  { t: 'certified plug', c: 'left-[36%] top-[36%]', s: 'h-28 w-28 rounded-full bg-[#0F7A5A] text-white -rotate-12 flex-col text-center text-[15px] leading-tight', icon: true },
                  { t: '₵0 fees', c: 'left-[-4%] top-[30%]', s: 'rounded-full bg-[#FFC857] text-[#141413] px-4 py-2.5 rotate-[-8deg] text-base' },
                  { t: 'no cap', c: 'right-[-2%] top-[48%]', s: 'rounded-full bg-[#141413] text-white px-4 py-2.5 rotate-[7deg] text-base' },
                  { t: 'find it rn', c: 'left-[40%] top-[-2%]', s: 'rounded-full bg-white text-[#141413] px-4 py-2.5 rotate-[4deg] text-base' },
                  { t: 'every hall', c: 'left-[44%] bottom-[-2%]', s: 'rounded-full bg-[#FF8A7A] text-[#141413] px-4 py-2.5 -rotate-[5deg] text-base' },
                ].map((st) => (
                  <div key={st.t} data-drag className={`absolute z-20 ${st.c} cursor-grab touch-none active:cursor-grabbing`}>
                    <div data-pop>
                      <div data-bob>
                        <div className={`flex select-none items-center justify-center gap-1 border-[3px] border-[#141413] font-display font-extrabold shadow-[4px_4px_0_#141413] ${st.s}`}>
                          {st.icon && <BadgeCheck className="h-5 w-5" aria-hidden="true" />}
                          {st.t}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                <p className="absolute -bottom-12 left-0 right-0 flex items-center justify-center gap-2 font-serif text-xl italic opacity-80">
                  <Hand className="h-5 w-5" aria-hidden="true" />
                  psst: you can drag the stickers
                </p>
              </div>
            </div>
          </section>

          {/* ================================ TICKERS ================================ */}
          <section aria-label="Things students sell" className="relative z-10 -my-8 overflow-hidden py-12">
            <div className="-ml-[5%] w-[110%] -rotate-2 bg-[var(--v-ink)] py-4 text-[var(--v-page)]">
              <div data-marquee className="flex">
                <div data-marquee-track className="flex w-max shrink-0 items-center">
                  {[0, 1].map((copy) => (
                    <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
                      {MARQUEE_ITEMS.map((item, i) => (
                        <li key={item} className="flex items-center">
                          <span className={`px-6 font-display text-3xl font-extrabold lowercase tracking-tight sm:text-4xl ${i % 2 ? 'font-serif font-normal italic' : ''}`}>{item}</span>
                          <span className="text-2xl text-[#6EE7B7]" aria-hidden="true">✦</span>
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
            </div>
            <div className="-ml-[5%] -mt-2 w-[110%] rotate-[1.5deg] border-y-[3px] border-[#141413] bg-[#FFC857] py-3 text-[#141413]">
              <div data-marquee data-direction="right" className="flex">
                <div data-marquee-track className="flex w-max shrink-0 items-center">
                  {[0, 1].map((copy) => (
                    <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
                      {SLANG_TICKER.map((item) => (
                        <li key={item} className="flex items-center">
                          <span className="px-5 font-display text-xl font-extrabold uppercase tracking-wide sm:text-2xl">{item}</span>
                          <span aria-hidden="true">●</span>
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ================================ STORY ================================ */}
          <section id="story" data-story className="relative overflow-hidden bg-[var(--v-page)] text-[var(--v-ink)]">
            <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 lg:min-h-[100svh] lg:grid-cols-2 lg:px-8 lg:py-0">
              <div>
                <p data-scramble className={kicker}>the problem</p>
                <h2 data-split-scroll className={`mt-4 ${h2}`}>
                  she posted at 7:40.{' '}
                  <span className={accent}>it was buried by 7:41.</span>
                </h2>
                <p data-reveal className="mt-5 max-w-md text-[var(--v-muted)]">
                  Group chats move fast. A post selling something is gone in
                  minutes, and the buyer who wanted it can’t find it again.
                </p>
                <ol data-story-steps className="relative mt-10 space-y-6">
                  {V2_STORY_STEPS.map((s) => (
                    <li key={s.kicker} data-story-step>
                      <p className="font-mono text-sm font-bold text-[var(--v-muted)]">{s.kicker}</p>
                      <p className="mt-2 font-display text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
                        {s.title} {s.accent && <span className={accent}>{s.accent}</span>}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              <div data-chat-phone className="relative mx-auto w-full max-w-[360px]">
                <div className="rounded-[44px] bg-[#141413] p-3 shadow-[10px_10px_0_var(--v-shadow)] ring-1 ring-black/10">
                  <div className="overflow-hidden rounded-[34px] bg-[#EFEDE6]">
                    <div className="flex items-center gap-3 bg-[#0B3B2C] px-5 py-4 text-white">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-sm font-bold">HG</span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold">Hall group chat</p>
                        <p className="text-[11px] text-white/60">You, Efua, Kwame and others</p>
                      </div>
                    </div>
                    <div className="relative">
                      <div data-chat-search className="absolute inset-x-3 top-3 z-20 flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-sm shadow-lg">
                        <Search className="h-4 w-4 text-[#8A877F]" aria-hidden="true" />
                        <span className="font-semibold text-[#141413]">perfume</span>
                        <span className="ml-auto text-xs font-bold text-[#D92D2D]">No results</span>
                      </div>
                      <div data-chat-view className="relative h-[440px] overflow-hidden">
                        <div data-chat-col className="flex flex-col gap-2.5 p-4 pt-16">
                          <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-[#D9F7E8] p-2.5 shadow-sm">
                            <div className="relative h-36 w-full overflow-hidden rounded-xl">
                              <Image src={PHOTOS.perfume.src} alt={PHOTOS.perfume.alt} fill sizes="280px" className="object-cover" />
                            </div>
                            <p className="mt-2 px-1 text-[11px] font-bold text-[#0F7A5A]">Efua</p>
                            <p className="px-1 text-sm font-medium text-[#141413]">Selling perfume, 50ml. GH₵85. DM me!</p>
                            <p className="px-1 text-right text-[10px] text-[#8A877F]">7:40 PM</p>
                          </div>
                          {CHAT_FLOOD.map((m, i) => (
                            <div
                              key={m}
                              data-chat-msg
                              className={`max-w-[80%] rounded-2xl bg-white px-3.5 py-2 text-sm font-medium text-[#141413] shadow-sm ${i % 3 === 1 ? 'self-end rounded-tr-md bg-[#E3F4EC]' : 'rounded-tl-md'}`}
                            >
                              {m}
                            </div>
                          ))}
                        </div>
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#EFEDE6] to-transparent" />
                      </div>
                      <div data-chat-pill className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#141413] px-4 py-2 text-xs font-extrabold text-white shadow-lg">
                        ↓ <span data-chat-count>40</span> new messages
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ============================== HOW IT WORKS ============================== */}
          <section id="how" className="relative overflow-hidden bg-[var(--v-alt)] py-24 text-[var(--v-ink)] sm:py-32">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <p data-scramble className={`text-center ${kicker}`}>the fix</p>
              <h2 data-split-scroll className={`mx-auto mt-4 max-w-4xl text-center ${h2}`}>
                search. chat. link up.{' '}
                <span className={accent}>that’s literally it.</span>
              </h2>
              <p data-reveal className="mx-auto mt-5 max-w-xl text-center text-lg text-[var(--v-muted)]">
                Campus Store helps you find the seller. No checkout and no
                middlemen: the two of you sort out the rest.
              </p>

              <div className="relative mt-16">
                <svg aria-hidden="true" className="mb-8 hidden h-10 w-full overflow-visible md:block" viewBox="0 0 1000 40" preserveAspectRatio="none" fill="none">
                  <path d="M167 20 C 280 -4, 390 44, 500 20 S 720 -4, 833 20" stroke="var(--v-soft-line)" strokeWidth="3" strokeDasharray="6 8" />
                  <path data-draw d="M167 20 C 280 -4, 390 44, 500 20 S 720 -4, 833 20" stroke="var(--v-accent)" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <div className="grid gap-7 md:grid-cols-3">
                  {[
                    { icon: Search, n: '01', t: 'search', b: 'Type what you need and see it from sellers in halls across campus.', demo: <div className="flex items-center gap-2 rounded-full border-2 border-[var(--v-line)] px-3 py-2 text-sm font-bold"><Search className="h-4 w-4 text-[var(--v-accent)]" aria-hidden="true" />perfume</div> },
                    { icon: MessageCircle, n: '02', t: 'chat', b: 'Tap Chat and WhatsApp opens with your message to the seller already written.', demo: <div className="rounded-2xl rounded-br-md bg-[#D9F7E8] px-3 py-2 text-[13px] font-semibold leading-snug text-[#141413]">Hi! I found your perfume on Campus Store. Is it still available?</div> },
                    { icon: Handshake, n: '03', t: 'link up & pay', b: 'Meet on campus, check the item, then pay with cash or Mobile Money.', demo: <div className="flex items-center justify-between rounded-2xl bg-[#141413] px-3 py-2.5 text-sm font-bold text-white"><span>paid in person</span><span className="text-[#6EE7B7]">GH₵85 ✓</span></div> },
                  ].map((s) => (
                    <article key={s.n} data-reveal data-tilt className={`${card} p-6`}>
                      <div className="flex items-center justify-between">
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-[#141413] bg-[#6EE7B7] text-[#062A20]">
                          <s.icon className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="font-display text-5xl font-extrabold tracking-tighter opacity-20">{s.n}</span>
                      </div>
                      <h3 className="mt-6 font-display text-2xl font-extrabold tracking-tight">{s.t}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-[var(--v-muted)]">{s.b}</p>
                      <div className="mt-6">{s.demo}</div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ============================== CATEGORIES (sideways) ============================== */}
          <section id="categories" data-hscroll className="relative overflow-hidden bg-[var(--v-page)] text-[var(--v-ink)]">
            <div className="flex min-h-[100svh] flex-col justify-center py-24">
              <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
                <p data-scramble className={kicker}>categories</p>
                <h2 data-split-scroll className={`mt-4 max-w-3xl ${h2}`}>
                  whatever you need,{' '}
                  <span className={accent}>someone on campus is selling it.</span>
                </h2>
              </div>
              <div data-hscroll-view className="no-scrollbar mt-12 overflow-x-auto">
                <div data-hscroll-track className="flex w-max gap-6 px-4 pb-4 sm:px-6 lg:px-[max(2rem,calc((100vw-72rem)/2+2rem))]">
                  {CATEGORY_PANELS.map((c, i) => (
                    <article
                      key={c.name}
                      className="w-[78vw] max-w-[420px] shrink-0 rounded-[32px] border-[3px] border-[#141413] p-4 shadow-[8px_8px_0_#141413]"
                      style={{ backgroundColor: c.bg, color: c.ink, rotate: `${i % 2 ? 1.2 : -1.2}deg` }}
                    >
                      <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] border-[3px] border-[#141413]">
                        <Image src={c.photo.src} alt={c.photo.alt} fill sizes="420px" className="object-cover" />
                      </div>
                      <h3 className="mt-5 px-1 font-display text-3xl font-extrabold tracking-tight">{c.name}</h3>
                      <p className="mt-1 px-1 pb-2 font-serif text-2xl italic leading-tight">{c.line}</p>
                    </article>
                  ))}
                  <Link
                    href="/"
                    className="flex w-[60vw] max-w-[320px] shrink-0 flex-col items-start justify-end rounded-[32px] border-[3px] border-dashed border-[var(--v-line)] p-7"
                  >
                    <ArrowUpRight className="h-12 w-12" aria-hidden="true" />
                    <span className="mt-4 font-display text-3xl font-extrabold lowercase leading-tight tracking-tight">browse every category</span>
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* ================================ FILM ================================ */}
          <section id="film" className="bg-[var(--v-alt)] py-24 text-[var(--v-ink)] sm:py-32">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
              <p data-scramble className={`text-center ${kicker}`}>the film</p>
              <h2 data-split-scroll className={`mx-auto mt-4 max-w-3xl text-center ${h2}`}>
                the whole story,{' '}
                <span className={accent}>in about a minute.</span>
              </h2>
              <p data-reveal className="mx-auto mt-5 max-w-lg text-center text-[var(--v-muted)]">
                Efua posts, the chat buries it, and Kwame finds it on Campus
                Store anyway.
              </p>
              <div data-reveal className="mt-12">
                <V2Video src="/videos/about-keynote.mp4" poster="/videos/about-keynote-poster.jpg" />
              </div>
            </div>
          </section>

          {/* ================================ SELLERS ================================ */}
          <section id="sellers" className="about-grain relative overflow-hidden bg-[var(--v-sell)] py-24 text-white sm:py-32">
            <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
              <div>
                <p data-scramble className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#6EE7B7]">for sellers</p>
                <h2 data-split-scroll className="mt-4 font-display text-[clamp(2.6rem,5.6vw,4.8rem)] font-extrabold lowercase leading-[0.92] tracking-[-0.045em]">
                  you’re the plug.{' '}
                  <span className="font-serif font-normal italic text-[#6EE7B7]">act like it.</span>
                </h2>
                <p data-reveal className="mt-6 max-w-md text-lg leading-relaxed text-white/75">
                  Open a free storefront in about five minutes. Get one link for
                  everything you sell, and let buyers find you when they search.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  {['stop posting the same pics on your status every day.', '“is it still available?” ×47', '₵0 fees. no cap.'].map((t, i) => (
                    <span
                      key={t}
                      data-reveal
                      className={`rounded-2xl border-[3px] border-white px-4 py-2.5 text-[15px] font-bold ${i === 2 ? 'bg-[#6EE7B7] text-[#062A20] border-[#6EE7B7]' : 'bg-white text-[#141413]'}`}
                      style={{ rotate: `${[-2, 1.5, -1][i]}deg` }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <dl className="mt-10 grid grid-cols-3 gap-4">
                  {[
                    { n: 5, pre: '~', suf: ' min', l: 'to open your store' },
                    { n: 0, pre: 'GH₵', suf: '', l: 'fees during the pilot' },
                    { n: 100, pre: '', suf: '%', l: 'of every sale is yours' },
                  ].map((s) => (
                    <div key={s.l} data-reveal className="rounded-3xl border border-white/15 bg-white/[0.06] p-4">
                      <dt className="sr-only">{s.l}</dt>
                      <dd>
                        <span className="font-display text-[clamp(1.8rem,3.4vw,2.6rem)] font-extrabold tracking-tight text-[#6EE7B7]">
                          <span className="text-[0.55em]">{s.pre}</span>
                          <span data-count={s.n}>{s.n}</span>
                          <span className="text-[0.55em]">{s.suf}</span>
                        </span>
                        <span className="mt-1 block text-[13px] leading-snug text-white/65">{s.l}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                <div data-reveal className="mt-10">
                  <Link href="/seller/register" data-magnetic className="inline-flex items-center gap-2 rounded-full bg-[#6EE7B7] px-7 py-4 text-base font-extrabold text-[#062A20]">
                    start selling, it’s free
                    <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-[440px]">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[36px] border-[3px] border-white shadow-[10px_10px_0_#6EE7B7]">
                  <div data-speed="0.85" className="absolute inset-[-12%]">
                    <Image src="/images/spotlight/hustle.jpg" alt="A student working on a laptop" fill sizes="(min-width: 1024px) 440px, 90vw" className="object-cover" />
                  </div>
                </div>
                <div className="absolute -left-4 bottom-10 rotate-[-4deg] rounded-2xl border-[3px] border-[#141413] bg-white p-4 text-[#141413] shadow-[5px_5px_0_#141413] sm:-left-10">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8A877F]">your store link</p>
                  <p className="mt-1 font-mono text-sm font-bold">…/store/your-name</p>
                </div>
                <div data-ping className="absolute -right-2 top-8 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-extrabold text-[#141413] shadow-2xl sm:-right-8">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F7A5A] text-white">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  new buyer enquiry
                </div>
              </div>
            </div>
          </section>

          {/* ================================ FAQ ================================ */}
          <section id="faq" className="bg-[var(--v-page)] py-24 text-[var(--v-ink)] sm:py-32">
            <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
              <div>
                <p data-scramble className={kicker}>faq</p>
                <h2 data-split-scroll className={`mt-4 ${h2}`}>
                  questions? <span className={accent}>answered.</span>
                </h2>
                <p data-reveal className="mt-4 max-w-sm text-[var(--v-muted)]">
                  Anything else? Ask at the student pilot desk or message the
                  pilot coordinator.
                </p>
              </div>
              <div className="space-y-4">
                {FAQS.map((f) => (
                  <details key={f.q} data-reveal className={`about-faq group ${card} px-6 py-5`}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-xl font-bold tracking-tight">
                      {f.q}
                      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--v-line)] text-xl transition-transform duration-300 group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--v-muted)]">{f.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* ================================ CLOSING ================================ */}
          <section className="relative overflow-hidden bg-[var(--v-hero)] py-28 text-[var(--v-hero-ink)] sm:py-36">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-[#FFC857]/50 blur-[110px]" />
            <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
              <h2 data-split-chars className="mx-auto max-w-4xl font-display text-[clamp(2.8rem,8vw,7rem)] font-extrabold lowercase leading-[0.9] tracking-[-0.05em]">
                find it before your{' '}
                <span className="font-serif font-normal italic text-[var(--v-hero-accent)]">roommate does.</span>
              </h2>
              <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
                <Link href="/" data-magnetic className="inline-flex items-center gap-2 rounded-full bg-[#141413] px-8 py-4 text-base font-extrabold text-white shadow-[5px_5px_0_rgba(0,0,0,0.25)]">
                  open the store
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>
                <Link href="/seller/register" data-magnetic className="inline-flex items-center gap-2 rounded-full border-[3px] border-current px-8 py-[13px] text-base font-extrabold">
                  <Store className="h-5 w-5" aria-hidden="true" />
                  start selling
                </Link>
              </div>
            </div>
          </section>

          {/* ================================ FOOTER ================================ */}
          <footer className="relative overflow-hidden bg-[var(--v-sell)] pt-20 text-white">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
              <div>
                <div className="flex items-center gap-2.5">
                  <Pin size={26} a="#FFFFFF" b="#6EE7B7" />
                  <span className="font-display text-2xl font-extrabold tracking-tight">campus store</span>
                </div>
                <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/65">
                  Built by students at UG Legon. No checkout, no middlemen: you
                  meet the seller and pay in person.
                </p>
              </div>
              {[
                { h: 'explore', links: [['/', 'open the store'], ['/stores', 'all stores']] },
                { h: 'sell', links: [['/seller/register', 'start selling']] },
              ].map((col) => (
                <div key={col.h}>
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#6EE7B7]">{col.h}</p>
                  <ul className="mt-4 space-y-2.5">
                    {col.links.map(([href, label]) => (
                      <li key={href}>
                        <Link href={href} className="text-[15px] font-semibold text-white/80 transition-colors hover:text-white">{label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#6EE7B7]">this page</p>
                <ul className="mt-4 space-y-2.5 text-[15px] font-semibold text-white/80">
                  <li><V2ScrollLink href="#how" className="transition-colors hover:text-white">how it works</V2ScrollLink></li>
                  <li><V2ScrollLink href="#faq" className="transition-colors hover:text-white">faq</V2ScrollLink></li>
                  <li><V2ScrollLink href="#top" className="transition-colors hover:text-white">back to top ↑</V2ScrollLink></li>
                </ul>
              </div>
            </div>

            <p aria-hidden="true" data-split-chars className="mt-16 select-none whitespace-nowrap text-center font-display text-[15.5vw] font-extrabold leading-[0.78] tracking-[-0.06em] text-[#6EE7B7]">
              campus store
            </p>

            <div className="border-t border-white/10">
              <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-white/50 sm:flex-row sm:px-6 lg:px-8">
                <span>© 2026 Campus Store · University of Ghana, Legon · photos from Unsplash</span>
                <Link href="/about-v1" className="font-semibold text-white/70 hover:text-white">see version 1 of this page →</Link>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </V2Motion>
  );
}
