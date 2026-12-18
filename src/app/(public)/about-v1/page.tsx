import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  Handshake,
  MapPin,
  MessageCircle,
  Search,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react';
import { AboutMotion } from '@/components/about/AboutMotion';
import { TypingSearch } from '@/components/about/TypingSearch';
import {
  CHAT_FLOOD,
  FAQS,
  HERO_FLOATERS,
  HERO_SEARCHES,
  MARQUEE_ITEMS,
  PHOTOS,
  STORY_STEPS,
} from '@/lib/about-content';

const DESCRIPTION =
  'Campus Store puts every student seller at the University of Ghana, Legon in one place. Search what you need, chat the seller, meet on campus.';

export const metadata: Metadata = {
  title: 'About (v1)',
  // The first version, kept for reference: /about is the live page.
  robots: { index: false },
  description: DESCRIPTION,
  alternates: { canonical: '/about-v1' },
  openGraph: { title: 'About Campus Store', description: DESCRIPTION, url: '/about-v1' },
  twitter: { title: 'About Campus Store', description: DESCRIPTION },
};

/*
 * /about-v1: the first version of the overview page, kept for reference.
 * The live /about page is the Gen Z version (src/app/(public)/about).
 *
 * This file is a Server Component: all the markup is rendered on the server
 * and arrives as plain HTML. <AboutMotion> (a Client Component) wraps it and
 * animates elements by their data-* attributes. See AboutMotion.tsx for what
 * each attribute does. SiteFrame lets this route render edge to edge.
 *
 * Colours: deep forest green (#062A20) and mint (#6EE7B7) for the bold
 * sections, the site's own cream/charcoal theme tokens for the calm ones, and
 * a warm sun yellow (#FFC857) used sparingly for highlights.
 */
export default function AboutPage() {
  const rowA = [PHOTOS.perfume, PHOTOS.sneakers, PHOTOS.donuts, PHOTOS.handbag, PHOTOS.earbuds, PHOTOS.braids, PHOTOS.cap, PHOTOS.friedRice];
  const rowB = [PHOTOS.bomber, PHOTOS.smartwatch, PHOTOS.khebab, PHOTOS.makeup, PHOTOS.books, PHOTOS.blackSneaker, PHOTOS.juice, PHOTOS.phone];

  return (
    <AboutMotion>
      {/* ============================ HERO ============================ */}
      <section
        data-hero
        className="about-grain relative overflow-hidden bg-[#062A20] text-white"
      >
        {/* drifting colour blobs */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div data-blob className="absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[#0F7A5A] opacity-60 blur-[120px]" />
          <div data-blob className="absolute right-[-10rem] top-1/3 h-[30rem] w-[30rem] rounded-full bg-[#6EE7B7] opacity-25 blur-[130px]" />
          <div data-blob className="absolute bottom-[-12rem] left-1/3 h-[26rem] w-[26rem] rounded-full bg-[#FFC857] opacity-[0.12] blur-[120px]" />
        </div>

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:min-h-[calc(100svh-57px)] lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:pb-16 lg:pt-10">
          <div data-intro>
            <p data-hero-fade className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#A7F3D0] backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6EE7B7] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#6EE7B7]" />
              </span>
              Built for UG Legon students
            </p>

            <h1
              data-split
              className="mt-6 font-display text-[clamp(2.9rem,5.6vw,5.2rem)] font-extrabold leading-[0.92] tracking-[-0.045em]"
            >
              Everything on campus.{' '}
              <span className="font-serif font-normal italic tracking-[-0.02em] text-[#6EE7B7]">
                One search away.
              </span>
            </h1>

            <p data-hero-fade className="mt-6 max-w-lg text-lg leading-relaxed text-white/75">
              Campus Store puts every student seller in one place. Search what
              you need, chat the seller, meet on campus. No more scrolling
              through group chats.
            </p>

            <div data-hero-fade className="mt-8">
              <TypingSearch searches={HERO_SEARCHES} />
            </div>

            <div data-hero-fade className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/"
                className="group inline-flex items-center gap-2 rounded-full bg-[#6EE7B7] px-6 py-3.5 text-[15px] font-extrabold text-[#062A20] transition-transform duration-300 hover:-translate-y-0.5"
              >
                Browse the store
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link
                href="/seller/register"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-[15px] font-bold text-white transition-colors duration-300 hover:bg-white/10"
              >
                <Store className="h-4 w-4" aria-hidden="true" />
                Start selling
              </Link>
            </div>
          </div>

          {/* floating photo collage */}
          <div data-intro data-hero-collage className="relative mx-auto h-[420px] w-full max-w-[560px] sm:h-[520px] lg:h-[600px]">
            {HERO_FLOATERS.map((f, i) => (
              <div
                key={f.label}
                data-float
                data-depth={f.depth}
                className={`absolute ${f.className}`}
              >
                <div data-float-pop className="absolute inset-0">
                  <div data-float-bob className="absolute inset-0 overflow-hidden rounded-[26px] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.65)] ring-1 ring-white/20">
                    <Image
                      src={f.photo.src}
                      alt={f.photo.alt}
                      fill
                      sizes="(min-width: 1024px) 220px, 35vw"
                      className="object-cover"
                      loading={i < 3 ? 'eager' : 'lazy'}
                    />
                    <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-extrabold text-[#141413] backdrop-blur">
                      {f.label}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {/* floating info chips */}
            <div data-float data-depth="2" className="absolute left-[-3%] top-[45%] z-20">
              <div data-float-pop>
                <div data-float-bob className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-extrabold text-[#141413] shadow-xl">
                  <BadgeCheck className="h-4 w-4 text-[#0F7A5A]" aria-hidden="true" />
                  UG Student Verified
                </div>
              </div>
            </div>
            <div data-float data-depth="1.8" className="absolute right-[0%] top-[33%] z-20">
              <div data-float-pop>
                <div data-float-bob className="flex items-center gap-1.5 rounded-full bg-[#FFC857] px-3 py-2 text-xs font-extrabold text-[#141413] shadow-xl">
                  <Clock3 className="h-4 w-4" aria-hidden="true" />
                  Open now
                </div>
              </div>
            </div>
            <div data-float data-depth="2.2" className="absolute bottom-[8%] right-[4%] z-20">
              <div data-float-pop>
                <div data-float-bob className="flex items-center gap-1.5 rounded-full bg-[#141413] px-3 py-2 text-xs font-extrabold text-white shadow-xl ring-1 ring-white/15">
                  <MessageCircle className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                  Chat the seller
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================== MARQUEE =========================== */}
      <section aria-label="Things students sell" className="overflow-hidden border-y border-line bg-[#6EE7B7] py-5 text-[#062A20]">
        <div data-marquee className="flex">
          <div data-marquee-track className="flex w-max shrink-0 items-center">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
                {MARQUEE_ITEMS.map((item, i) => (
                  <li key={item} className="flex items-center">
                    <span className={`px-6 font-display text-3xl font-extrabold tracking-tight sm:text-4xl ${i % 2 ? 'font-serif font-normal italic' : ''}`}>
                      {item}
                    </span>
                    <Sparkles className="h-5 w-5 shrink-0 opacity-70" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {/* ============================ STORY ============================ */}
      <section data-story className="relative overflow-hidden bg-canvas">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:min-h-[100svh] lg:grid-cols-2 lg:px-8 lg:py-0">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">The problem</p>
            <h2 data-split-scroll className="mt-4 font-display text-[clamp(2.2rem,4.4vw,3.6rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink">
              Someone’s selling. Someone’s looking.{' '}
              <span className="font-serif font-normal italic text-accent">They just never meet.</span>
            </h2>

            {/* Steps: a list on phones, stacked and cross-faded on desktop. */}
            <ol data-story-steps className="relative mt-10 space-y-6">
              {STORY_STEPS.map((s) => (
                <li key={s.kicker} data-story-step>
                  <p className="font-mono text-sm font-bold text-ink-subtle">{s.kicker}</p>
                  <p className="mt-2 font-display text-2xl font-bold leading-snug tracking-tight text-ink sm:text-3xl">
                    {s.title}{' '}
                    {s.accent && <span className="font-serif font-normal italic text-accent">{s.accent}</span>}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* the phone with the hall group chat */}
          <div data-chat-phone className="relative mx-auto w-full max-w-[360px]">
            <div className="rounded-[44px] bg-[#141413] p-3 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.5)] ring-1 ring-black/10">
              <div className="overflow-hidden rounded-[34px] bg-[#EFEDE6]">
                <div className="flex items-center gap-3 bg-[#0B3B2C] px-5 py-4 text-white">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-sm font-bold">HG</span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold">Hall group chat</p>
                    <p className="text-[11px] text-white/60">You, Efua, Kwame and others</p>
                  </div>
                </div>

                <div className="relative">
                  {/* "searched the chat, nothing found" bar */}
                  <div data-chat-search className="absolute inset-x-3 top-3 z-20 flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-sm shadow-lg">
                    <Search className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
                    <span className="font-semibold text-[#141413]">perfume</span>
                    <span className="ml-auto text-xs font-bold text-[#D92D2D]">No results</span>
                  </div>

                  <div data-chat-view className="relative h-[440px] overflow-hidden">
                    <div data-chat-col className="flex flex-col gap-2.5 p-4 pt-16">
                      <div data-chat-post className="max-w-[85%] rounded-2xl rounded-tl-md bg-[#D9F7E8] p-2.5 shadow-sm">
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

      {/* ========================= HOW IT WORKS ========================= */}
      <section className="relative overflow-hidden bg-surface py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-accent">The fix</p>
          <h2 data-split-scroll className="mx-auto mt-4 max-w-3xl text-center font-display text-[clamp(2.2rem,4.4vw,3.6rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink">
            Every student seller.{' '}
            <span className="font-serif font-normal italic text-accent">One search.</span>
          </h2>
          <p data-reveal className="mx-auto mt-5 max-w-xl text-center text-lg text-ink-muted">
            No checkout, no middlemen. Campus Store helps you find the seller;
            the two of you sort out the rest.
          </p>

          <div className="relative mt-16">
            {/* a connector above the steps that draws itself as you scroll */}
            <svg aria-hidden="true" className="mb-8 hidden h-10 w-full overflow-visible md:block" viewBox="0 0 1000 40" preserveAspectRatio="none" fill="none">
              <path d="M167 20 C 280 -4, 390 44, 500 20 S 720 -4, 833 20" stroke="rgb(var(--line-heavy))" strokeWidth="2" strokeDasharray="6 8" />
              <path data-draw pathLength={1} d="M167 20 C 280 -4, 390 44, 500 20 S 720 -4, 833 20" stroke="rgb(var(--accent))" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 hidden h-10 md:block">
              {['16.7%', '50%', '83.3%'].map((left) => (
                <span key={left} data-reveal className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface bg-accent shadow" style={{ left }} />
              ))}
            </div>

            <div className="relative grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: Search,
                  n: '01',
                  title: 'Search',
                  body: 'Type what you need and see it from sellers in halls across campus.',
                  demo: (
                    <div className="flex items-center gap-2 rounded-full bg-canvas px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line">
                      <Search className="h-4 w-4 text-accent" aria-hidden="true" /> perfume
                    </div>
                  ),
                },
                {
                  icon: MessageCircle,
                  n: '02',
                  title: 'Chat',
                  body: 'Tap Chat and WhatsApp opens with your message to the seller already written.',
                  demo: (
                    <div className="rounded-2xl rounded-br-md bg-[#D9F7E8] px-3 py-2 text-[13px] font-medium leading-snug text-[#141413]">
                      Hi! I found your perfume on Campus Store. Is it still available?
                    </div>
                  ),
                },
                {
                  icon: Handshake,
                  n: '03',
                  title: 'Meet & pay',
                  body: 'Meet on campus, check the item, then pay with cash or Mobile Money.',
                  demo: (
                    <div className="flex items-center justify-between rounded-2xl bg-[#141413] px-3 py-2.5 text-sm font-bold text-white">
                      <span>Paid in person</span>
                      <span className="text-[#6EE7B7]">GH₵85 ✓</span>
                    </div>
                  ),
                },
              ].map((step) => (
                <article
                  key={step.n}
                  data-reveal
                  data-tilt
                  className="about-spot rounded-[28px] border border-line bg-canvas p-6 shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#062A20] text-[#6EE7B7] shadow-lg">
                      <step.icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="font-display text-5xl font-extrabold tracking-tighter text-line-heavy">{step.n}</span>
                  </div>
                  <h3 className="mt-6 font-display text-2xl font-extrabold tracking-tight text-ink">{step.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{step.body}</p>
                  <div className="mt-6">{step.demo}</div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================ BENTO ============================ */}
      <section className="bg-canvas py-24 sm:py-32">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 data-split-scroll className="max-w-3xl font-display text-[clamp(2.2rem,4.4vw,3.6rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink">
            Built for how campus{' '}
            <span className="font-serif font-normal italic text-accent">actually shops.</span>
          </h2>

          <div className="mt-14 grid auto-rows-[minmax(220px,auto)] gap-5 md:grid-cols-6">
            {/* every category */}
            <article data-reveal data-tilt className="about-spot relative overflow-hidden rounded-[30px] bg-[#062A20] p-7 text-white md:col-span-4 md:row-span-2">
              <h3 className="font-display text-3xl font-extrabold tracking-tight">Every category, one place</h3>
              <p className="mt-2 max-w-md text-white/70">Food, groceries, clothes, beauty, electronics and services, from students in halls across campus.</p>
              <div className="mt-7 grid grid-cols-3 gap-3">
                {[
                  { p: PHOTOS.khebab, l: 'Food' },
                  { p: PHOTOS.denim, l: 'Clothing' },
                  { p: PHOTOS.perfume, l: 'Personal care' },
                  { p: PHOTOS.headphones, l: 'Electronics' },
                  { p: PHOTOS.braids, l: 'Services' },
                  { p: PHOTOS.juice, l: 'Groceries' },
                ].map(({ p, l }) => (
                  <div key={l} className="group relative aspect-[4/3] overflow-hidden rounded-2xl">
                    <Image src={p.src} alt={p.alt} fill sizes="(min-width: 768px) 220px, 30vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <span className="absolute bottom-2 left-2.5 text-xs font-extrabold sm:text-sm">{l}</span>
                  </div>
                ))}
              </div>
            </article>

            {/* every hall */}
            <article data-reveal data-tilt className="about-spot relative overflow-hidden rounded-[30px] bg-[#6EE7B7] p-7 text-[#062A20] md:col-span-2">
              <MapPin className="h-7 w-7" aria-hidden="true" />
              <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight">Every hall</h3>
              <p className="mt-1.5 text-[15px] font-medium text-[#062A20]/75">Sellers from multiple halls, in one search. Filter by your hall when you want it close.</p>
              <div aria-hidden="true" className="absolute -bottom-6 -right-6 grid grid-cols-5 gap-3 opacity-80">
                {Array.from({ length: 15 }).map((_, i) => (
                  <span key={i} className="about-dot h-3 w-3 rounded-full bg-[#062A20]" style={{ animationDelay: `${(i * 173) % 1500}ms` }} />
                ))}
              </div>
            </article>

            {/* verified */}
            <article data-reveal data-tilt className="about-spot rounded-[30px] border border-line bg-surface p-7 md:col-span-2">
              <BadgeCheck className="h-8 w-8 text-accent" aria-hidden="true" />
              <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink">UG Student Verified</h3>
              <p className="mt-1.5 text-[15px] text-ink-muted">Sellers who prove a @st.ug.edu.gh email get the badge, so you know it’s a fellow student.</p>
            </article>

            {/* always fresh */}
            <article data-reveal data-tilt className="about-spot rounded-[30px] border border-line bg-surface p-7 md:col-span-3">
              <Zap className="h-7 w-7 text-[#E0A100]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink">Always fresh</h3>
              <p className="mt-1.5 text-[15px] text-ink-muted">Food comes down after 24 hours unless the seller confirms it’s still there. Nobody chases last week’s jollof.</p>
              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-surface-sunken">
                <div className="about-fill h-full rounded-full bg-gradient-to-r from-[#6EE7B7] via-[#FFC857] to-[#FF6B5B]" />
              </div>
            </article>

            {/* straight to the seller */}
            <article data-reveal data-tilt className="about-spot rounded-[30px] bg-[#FFC857] p-7 text-[#141413] md:col-span-3">
              <MessageCircle className="h-7 w-7" aria-hidden="true" />
              <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight">Straight to the seller</h3>
              <p className="mt-1.5 text-[15px] font-medium text-[#141413]/75">No fees for buyers and nobody in the middle. You talk to the person who made it, cooked it or owns it.</p>
            </article>
          </div>
        </div>
      </section>

      {/* =========================== SELLERS =========================== */}
      <section className="about-grain relative overflow-hidden bg-[#062A20] py-24 text-white sm:py-32">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-10 h-[30rem] w-[30rem] rounded-full bg-[#0F7A5A] opacity-50 blur-[120px]" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6EE7B7]">For sellers</p>
            <h2 data-split-scroll className="mt-4 font-display text-[clamp(2.4rem,5vw,4.2rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
              Turn your side hustle into a{' '}
              <span className="font-serif font-normal italic text-[#6EE7B7]">storefront.</span>
            </h2>
            <p data-reveal className="mt-6 max-w-md text-lg leading-relaxed text-white/75">
              Stop posting the same photos every day. Get one link with
              everything you sell, and let buyers find you when they search.
            </p>

            <dl className="mt-10 grid grid-cols-3 gap-4">
              {[
                { n: 5, pre: '~', suf: ' min', l: 'to open your store' },
                { n: 0, pre: 'GH₵', suf: '', l: 'fees during the pilot' },
                { n: 100, pre: '', suf: '%', l: 'of every sale is yours' },
              ].map((s) => (
                <div key={s.l} data-reveal className="rounded-3xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur">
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

            <div data-reveal className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/seller/register"
                data-magnetic
                className="inline-flex items-center gap-2 rounded-full bg-[#6EE7B7] px-6 py-3.5 text-[15px] font-extrabold text-[#062A20]"
              >
                Start selling, it’s free
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/seller/login"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 text-[15px] font-bold transition-colors hover:bg-white/10"
              >
                Seller login
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[460px]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[36px] ring-1 ring-white/15">
              <div data-parallax="1.6" className="absolute inset-[-10%]">
                <Image src="/images/spotlight/hustle.jpg" alt="A student working on a laptop" fill sizes="(min-width: 1024px) 460px, 90vw" className="object-cover" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#062A20]/70 via-transparent to-transparent" />
            </div>

            <div data-reveal className="absolute -left-4 bottom-10 rounded-2xl bg-white p-4 text-[#141413] shadow-2xl sm:-left-10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A877F]">Your store link</p>
              <p className="mt-1 font-mono text-sm font-bold">…/store/your-name</p>
            </div>
            <div data-ping className="absolute -right-2 top-8 flex items-center gap-2 rounded-2xl bg-[#141413] px-4 py-3 text-sm font-bold text-white shadow-2xl ring-1 ring-white/10 sm:-right-8">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#6EE7B7] text-[#062A20]">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
              </span>
              New buyer enquiry
            </div>
          </div>
        </div>
      </section>

      {/* ========================== PHOTO ROWS ========================== */}
      <section aria-label="A taste of what students sell" className="overflow-hidden bg-canvas py-24">
        <div className="mx-auto mb-12 max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 data-split-scroll className="font-display text-[clamp(2.2rem,4.4vw,3.6rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink">
            A taste of what{' '}
            <span className="font-serif font-normal italic text-accent">students sell.</span>
          </h2>
          <p data-reveal className="mt-3 text-sm text-ink-subtle">Illustrative photos. The real thing is one search away.</p>
        </div>
        <div className="space-y-5">
          {[rowA, rowB].map((row, r) => (
            <div key={r} className="flex">
              <div data-row={r === 0 ? 'left' : 'right'} className="flex w-max gap-5 px-5">
                {row.map((p) => (
                  <div key={p.src} className="group relative h-48 w-64 shrink-0 overflow-hidden rounded-[26px] sm:h-60 sm:w-80">
                    <Image src={p.src} alt={p.alt} fill sizes="320px" className="object-cover transition-transform duration-700 group-hover:scale-110" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============================= FAQ ============================= */}
      <section className="bg-surface py-24 sm:py-32">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <div>
            <h2 data-split-scroll className="font-display text-[clamp(2.2rem,4.4vw,3.6rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink">
              Questions,{' '}
              <span className="font-serif font-normal italic text-accent">answered.</span>
            </h2>
            <p data-reveal className="mt-4 max-w-sm text-ink-muted">
              Anything else? Ask at the student pilot desk or message the
              pilot coordinator.
            </p>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQS.map((f) => (
              <details key={f.q} data-reveal className="about-faq group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-xl font-bold tracking-tight text-ink">
                  {f.q}
                  <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-xl transition-transform duration-300 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ========================== FINAL CTA ========================== */}
      <section className="relative overflow-hidden bg-[#6EE7B7] py-28 text-[#062A20] sm:py-36">
        <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-white/40 blur-[100px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-[#FFC857]/50 blur-[110px]" />
        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <h2 data-split-chars className="mx-auto max-w-4xl font-display text-[clamp(2.8rem,8vw,7rem)] font-extrabold leading-[0.9] tracking-[-0.05em]">
            Find it. Sell it.{' '}
            <span className="font-serif font-normal italic">Right here on campus.</span>
          </h2>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/"
              data-magnetic
              className="inline-flex items-center gap-2 rounded-full bg-[#062A20] px-8 py-4 text-base font-extrabold text-white shadow-xl"
            >
              Browse the store
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href="/seller/register"
              data-magnetic
              className="inline-flex items-center gap-2 rounded-full border-2 border-[#062A20] px-8 py-4 text-base font-extrabold"
            >
              <Store className="h-5 w-5" aria-hidden="true" />
              Open your store
            </Link>
          </div>
        </div>
      </section>
    </AboutMotion>
  );
}
