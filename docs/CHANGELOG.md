# Specification Consistency Audit & Changelog — Campus Store

> **Document:** Final Consistency Audit & Verification Log  
> **Platform:** Campus Product Discovery Network (University of Ghana, Legon pilot)  
> **Version:** 2.0 (Post-Consistency Revision)  
> **Date:** November 2026 (latest entry: December 2026)

---

## December 2026 — Pilot launch readiness

- **One confirmation popup everywhere (2026-12-28):** every "are you sure?"
  now uses `src/components/ui/ConfirmDialog.tsx`, a styled popup that names
  what's affected. It replaces the browser's boxes in the admin console (take
  down, delete forever, remove boost, delete or purge a store, delete a hall or
  category, revert an ad, revoke an admin) and the seller's inline delete
  prompt. Purging a store still needs its name typed in.
- **Admins can restore expired listings (2026-12-28):** `/admin/listings` now
  shows **Restore** on expired items as well as removed ones. Restoring gives
  the listing a fresh timer for its category, the same rule as the seller's
  Relist (`computeExpiryWindow`, now shared in `src/lib/listing-availability.ts`).
  - Fix: restoring a removed listing kept its old expiry date, so one whose
    time had passed went straight back to Expired.
  - Listings of a deleted store can't be restored until the store is, and
    sold-out or paused listings stay the seller's choice.
- **"New here?" strip on the home page; preview image uses the pin-o
  wordmark (2026-12-18):** logged-out visitors on the default home view see a
  small strip linking to `/about`. It disappears for good once they close it,
  click it or visit `/about` (`cs-about-seen` in localStorage); an inline
  script hides it before first paint, so returning visitors never see it
  flash. The store stays the home page. The `/about` link preview now shows
  "campus st●re" (the pin as the "o"), as `docs/BRAND.md` asks for social
  banners.
- **/about is now the Gen Z page; the first version lives on at /about-v1
  (2026-12-18).** `/about-v2` redirects to `/about`, and `/about-v1` is hidden
  from search engines. `/about` has a link preview image for WhatsApp,
  LinkedIn and X (`opengraph-image.jpg`, 122 KB), rendered from
  `scripts/og/about-og-image.tsx` with `node scripts/og/render-about-og.mjs`.
- **Gen Z about page, first built at /about-v2 (2026-12-18):**
  its own floating header (section links, light/dark switch, "open the
  store") and footer, with no logins, admin links or mobile app bar. Gen Z
  hooks ("the group chat is not a store, bestie.") each followed by a plain
  sentence. Bright mint by default with a forest-green dark mode; the choice
  is saved, and a first visit follows the device setting. New motion: a
  once-per-session logo intro, draggable stickers, smooth scrolling
  (ScrollSmoother), a sideways-scrolling categories row, scrambled labels,
  and the keynote film (`public/videos/about-keynote.mp4`, 3 MB, muted until
  tapped).
- **New /about overview page (2026-12-18):** an animated page that explains
  Campus Store to buyers and sellers, linked from the header ("About"), the
  footer and the sitemap. It covers the hero with a self-typing search, a
  ticker of what students sell, the "buried group-chat post" story (pinned
  and scroll-driven on desktop), how it works (Search, Chat, Meet & pay),
  feature cards, a seller section, photo rows, an FAQ that matches the
  seller guide, and a closing call to action.
  - Motion uses GSAP 3.15 (`gsap`, `@gsap/react`: ScrollTrigger, SplitText),
    all in `src/components/about/AboutMotion.tsx`. The page markup stays a
    Server Component; copy lives in `src/lib/about-content.ts`.
  - Respects "reduce motion": no animation, everything visible. Phones get a
    static story instead of the pinned scroll.
  - Photos: free Unsplash images (ids in `about-content.ts`), resized into
    `public/images/about/`. They are illustrative, never shown as real listings.
  - `SiteFrame` gained full-bleed routes (`/about`) that skip the centred
    column, and Tailwind now also scans `src/lib/` for class names.
- **New logo: the Split Pin (2026-12-15):**
  The name stays Campus Store. The navy "CS" icon and the ink "CS" squares are
  replaced by the Split Pin, a map pin in two halves (green and mint) around a
  hole. A first version, the "Chat C" (the C as a chat bubble), was dropped
  before release because it looked too close to another Ghanaian/Nigerian app's
  logo. The pin is in the site header, the footer (as the "campus st●re"
  wordmark), the admin console, the browser-tab icon, the iPhone and Android
  home-screen icons (manifest theme colour is now Campus Green `#0F7A5A`) and
  the top of the sign-up and password emails. Usage rules are in
  [BRAND.md](./BRAND.md).
- **Seller onboarding guide rewritten for the current app (2026-12-11):**
  `docs/SELLER_ONBOARDING_GUIDE.md` described an emailed confirmation link,
  admin approval before going live, a "full name" field, "Add Product" and
  "Back in Stock" buttons, and a `campusstore.com` link. It now matches the
  app: the real sign-up form, the 8-digit code (and Junk folder), stores live
  at once, how to earn the UG badge with each kind of email, multi-item
  enquiries, the dashboard's real button names, store status, sharing tools,
  settings and password reset.
- **Buyers can see who's UG verified (2026-12-08):**
  - One badge style everywhere: a solid UG-navy "UG Student Verified" pill
    (store page, listing page, stores directory, settings), replacing the
    faint grey-blue one and the directory's green "UG Verified" chip.
  - New compact 🎓 mark (`UgVerifiedMark`) on homepage product cards, next to
    the store name, and on the Hall Storefronts strip, which used to show a
    generic green check on every store.
  - Fix: settings showed "UG Verified" for any @st.ug.edu.gh sign-in email,
    even unconfirmed; it now follows `ug_student_verified` only, and states
    the real rule.
- **Sign-up confirms the email with a code; UG emails get the badge at once (2026-12-07):**
  - Sign-up is two steps: the form, then an 8-digit code Supabase emails to
    that address (`startSellerRegistration` / `completeSellerRegistration`,
    "Send a new code" = `resendSignupCode`). The store is created only after
    the code. A UG (`@st.ug.edu.gh`) sign-up is UG Student Verified in the
    same step, since the code just proved that inbox. Personal-email sellers
    get their store, then confirm a student email from the dashboard.
  - **Security fix:** sign-in used to auto-confirm unconfirmed accounts
    (`confirmEmailAndRetrySignIn`, on both seller and admin login). With codes
    that would have let someone register another person's email and skip the
    code. Removed; unconfirmed accounts are told to finish sign-up.
  - Emails are code-only: the new "Confirm signup" template and the password
    reset template carry no link, because Microsoft 365 link scanners can use
    up a link and, with it, the code that shares its token. Needs
    `supabase config push` (see the launch checklist).
  - The unused "Storefront Registered" screen is gone, and with it the bare
    `btn-primary` attribute bug on its buttons.
- **UG Student Verified for any seller, with the rule stated plainly (2026-12-07):**
  - *The rule:* you can sign up and sign in with any email; the badge comes
    from confirming an `@st.ug.edu.gh` inbox. Every seller now enters their
    student email on the dashboard (pre-filled if they signed in with it),
    gets a 6-digit code there, and types it back (`requestUgEmailCode` /
    `confirmUgEmailCode`).
  - *Why a code, not a link:* UG student mail is on Microsoft 365, whose
    link scanners (Safe Links) open links in incoming mail and can use up a
    one-time link before the student clicks it. The old link flow is
    retired; its callback route stays briefly for links already sent. The
    card tells students to check Outlook's Junk folder. Codes are hashed,
    expire in 15 minutes, allow 5 tries; sending reuses the existing
    3-per-hour UG limit. One student email can verify one store.
  - *Copy:* the register form said "Student Email" and "UG Student Verified
    badge unlocked" as soon as a UG address was typed, and the login page said
    signing in with a UG email shows the badge. Neither was true (new stores
    start unverified). The field is now "Email", and every page states the
    rule above. The live preview shows a dashed "UG badge after confirming"
    hint instead of the badge.
  - *Plumbing:* migration phase 15 (`ug_verified_email`, guarded;
    `ug_email_verifications`, server-only), `src/lib/mailer.ts` (nodemailer
    over the Gmail SMTP; needs `SMTP_USER`/`SMTP_PASS` in Vercel),
    `src/lib/ug-verification.ts` + tests, and three new attacks in
    `npm run test:db` (all blocked). Removing the badge in the admin console
    frees the student email.
- **Live halls and support number (2026-12-07):**
  - Migration `phase14_add_three_ug_halls` added Elizabeth Frances Sey, Hilla
    Limann and Alexander Kwapong halls to production (pushed with
    `supabase db push --remote`; skips any hall that already exists by slug
    or name, so it is safe to re-run).
  - `NEXT_PUBLIC_ADMIN_WHATSAPP` is now set in Vercel, so the hard-coded
    fallback number is gone from `ADMIN_WHATSAPP_NUMBER`.
- **Demo data no longer uses a real-looking phone number (2026-12-07):** seed
  profiles, the fallback listings/sellers and the seller-profile placeholder
  now use `DEMO_WHATSAPP_NUMBER` (+233000000000, unroutable: no Ghanaian
  network uses a 00 prefix), so a "Chat" tap in demo mode can't message a real
  person. The admin support number stays as it is (production relies on it
  until `NEXT_PUBLIC_ADMIN_WHATSAPP` is set in Vercel) but now lives only in
  `ADMIN_WHATSAPP_NUMBER`; the admin team page reads it from there.
- **Three more UG halls in the seed (2026-12-07):** Elizabeth Frances Sey,
  Hilla Limann and Alexander Kwapong halls, with the same names and slugs the
  admin "UG hall presets" quick-add produces. On the live site, add them from
  Admin → Halls (one tap each on the presets).
- **Ad packages: honest descriptions and lower prices (2026-12-07):**
  - Prices cut for the student pilot: Featured Product Boost GH₵25 → **10**
    (3 days), Top Storefront Spotlight GH₵50 → **20** (7 days), top package
    GH₵90 → **40** (7 days).
  - The GH₵90 "Hall Hero Banner Ad" promised a homepage header banner with a
    WhatsApp button, but what it delivers is the closable corner pop-up
    (`SponsoredPopup`, plus a featured store). It is now named **Homepage
    Pop-up Spotlight** and described as exactly that. Storefront Spotlight no
    longer claims "up to 3 listings boosted" (it features the store only);
    Product Boost no longer says "Jean Nelson AKA Hall feed".
  - `AD_PACKAGES` in `src/lib/constants.ts` is now the single source of names
    and prices: the admin "record payment" defaults, the per-listing boost
    WhatsApp text and the dashboard "From GH₵…" label read from it instead of
    repeating the numbers. Package ids are unchanged, so existing campaigns
    are unaffected.

- **Dashboards made professional, plus two features (2026-12-06):**
  - *Admin console:* full-height sidebar (Overview, then Marketplace and
    Business groups) replacing the site header; `SiteFrame` drops the public
    header/footer on `/admin/*`. Every page uses `AdminPageHeader`; card
    titles are `<h2>`, not a second `<h1>`. Listings is a real table with
    status tabs and counts (status derived from timestamps); boost buttons
    and "Record Ad" only show when ads are on.
  - *Boosts always have a payment record:* the one-click "Boost (3d/7d)"
    buttons are gone (they featured items for free, with no record in ad
    revenue). "Record ad" on Sellers and Listings opens the Ads & revenue
    form pre-filled (`?seller=` / `?listing=`); featured items get
    "Featured · Remove" to end a boost early. The server actions are now
    remove-only (`removeFeaturedListing`, `removeFeaturedStorefront`).
  - *Admin action queue (overview):* one "Needs your attention" list of
    stores waiting for approval, open reports, and sellers with listings
    waiting for confirmation or expired in the last 7 days, each with a
    prefilled **Nudge on WhatsApp** message
    (`src/lib/admin-queue.ts`, `buildSellerNudgeWhatsAppUrl`).
  - *Seller dashboard:* listings sorted by urgency, one primary action per
    row with the rest in a "⋯" menu (`ActionMenu`), a timing line ("Hidden
    in 2h unless confirmed") and four compact stats. A **Needs attention**
    bar with **Confirm all** (`confirmAllNeedingConfirmation`) confirms
    every waiting listing in one tap.
  - *Fixes:* `formatRelativeDate` read every future date as "Just now"
    (expiry times on the seller dashboard); now "in 23h", "in 3d". Listing
    audit rows for confirm and delete were silently rejected by the
    `listing_events` CHECK constraint (`confirmed_available` and `deleted`
    are not allowed types); they now use `availability_confirmed` and
    `removed` (`payload.by = 'seller'`). Lesson 23.
  - *Local dev:* `seed.sql` sets a known password (`LocalOnly#2026`) and
    empty token columns for `@campusstore.test` users so local login works.

- **Codebase review fixes (2026-12-06):**
  - *Security:* removed the interim admin session cookie
    (`src/lib/admin-session.ts`). It was no longer issued but `proxy.ts`,
    `getCurrentViewer` and `verifyAdminUser` still accepted it ahead of
    Supabase (7-day, unrevocable, defaulted to super admin). Admin access is
    now Supabase `is_admin` only. `ADMIN_SESSION_SECRET` and `ADMIN_PORTAL_*`
    are gone; delete them from Vercel. Regression test in
    `tests/security.test.ts`.
  - *Admin demo mode removed* (`src/lib/admin-demo-store.ts`, ~1,300 lines
    across actions and pages): it was only reachable through that cookie.
    Without `SUPABASE_SERVICE_ROLE_KEY` the admin portal now shows an error
    instead of fake data. Public-page fallback data is unchanged.
  - *Listing status follows the clock:* `getEffectiveAvailabilityStatus`
    derives `NEEDS_CONFIRMATION` / `EXPIRED` from the timestamps on every read
    (feed, storefront, detail page, seller dashboard), so the yellow badge
    and the seller's "Confirm stock" prompt appear on time instead of at the
    next daily sweep. Storefronts and the sponsored banner no longer show
    listings whose time has passed.
  - *Docs match the code:* ARCHITECTURE.md no longer describes the
    `src/services/` layer that was never built, and refers to `proxy.ts`
    instead of `middleware.ts`. ADR-008 and ADR-009 added; lessons 21–22 in
    ENGINEERING_LESSONS.md.

- **Home hero tiles reworked (2026-12-04):**
  - *Tall tile* is always a lifestyle slideshow (`SpotlightCarousel`): photos
    of students and Accra, never products, from
    `src/lib/spotlight-collections.ts`. Free Unsplash images saved in
    `public/images/spotlight/` (hotlinking made next/image time out on first
    fetch), credited in that file, checked by `tests/spotlight.test.ts`. A new photo every 4 s with a
    crossfade, starting on a random one.
  - *Square tile* (`ProductTileCarousel`) shows real products: paid "Featured
    Product Boost" listings labelled "Featured" while ads are on, otherwise
    the 5 newest listings that have a photo, labelled "Just listed". With
    none, it invites sellers to list an item. It rotates 2 s out of step with
    the tall tile, so the two never change together.
  - Both share `useSlideshow`: pause on hover/focus and in hidden tabs, no
    rotation under reduced motion, each photo loaded one slide ahead.
  - A free listing no longer takes the "Spotlight" label, and a boosted
    listing no longer shows in two tiles at once.
- **Sponsored popup for the "Hall Hero Banner Ad" package (2026-12-04):** a
  live `ad_campaigns` row with `target_type = 'hall_banner'` shows a small
  corner card on the home page (`SponsoredPopup`). It appears 3.5 s after load,
  closes with ✕ or Escape, and stays closed for the session. It never blocks
  the page or takes focus (no full-screen interstitial). The lookup
  (`ad.repository.ts`) uses the service-role client because `ad_campaigns` is
  admin-only under RLS, and returns only public store/listing fields.
- **Seller dashboard shows product photos (2026-12-04):** each listing row has
  a thumbnail. The dashboard now converts `listing_images.storage_path` to a
  public URL with `resolveStorageImageUrl`, as the public repository does.
- **Phase 12/13 migrations renamed** to the versions production stamped them
  with (same SQL; they had been applied outside `db push`).
- **Migration history repaired:** local migration versions now match
  production; apply changes only with `supabase db push --remote` (lesson 19
  in [ENGINEERING_LESSONS.md](./ENGINEERING_LESSONS.md)).
- **Buyer disclaimer (OD-04)** on listing pages and storefronts
  (`MarketplaceDisclaimer`).
- **`.env.example`** lists the pilot hall and campus variables, and no longer
  contains a real phone number.
- **New [LAUNCH_CHECKLIST.md](./LAUNCH_CHECKLIST.md)** records the production
  audit: demo seed data still live, Vercel variables and SMTP to set.
- **Super admin provisioned (OD-07)** in production; their old seller store was
  removed, and admins no longer get a store auto-created on `/seller`.
- **Password reset by emailed code** (`resetPasswordWithCode`): enter the code
  and a new password; all sessions are signed out afterwards. The reset link
  still works. Template: `supabase/templates/recovery.html`.
- **No hard-coded WhatsApp fallback** when auto-creating a store; sellers
  without a valid number finish storefront setup themselves.
- **Login redirect fixed:** admin and seller sign-in showed "success" but stayed
  on the login page. They called `router.push()` then `router.refresh()`;
  refresh re-renders the *current* route and can cancel the push. Both now do a
  full page load (`window.location.assign`) after signing in.
- **Reset-password page redesigned:** green header with a 3-step progress bar,
  a live password checklist (`PasswordRules`), a larger code field, and
  Admin/Seller-aware links (the success screen used to always point to
  `/seller`).
- **Green brand gradient reworked** in `globals.css`: `.hero-mesh` is now a deep
  forest green instead of grey-navy, `.btn-green` has a lit, layered gradient,
  and `.text-gradient-green` was added for accent words.

## December 2026 — Monitoring and test coverage

- **Server error alerts:** `src/instrumentation.ts` sends unhandled server
  errors to `ALERT_WEBHOOK_URL`, at most once per error per 15 minutes.
- **`/api/health` returns `version`**, the deployed git commit, so a skipped
  deploy is visible at a glance.
- **Vercel Web Analytics and Speed Insights** added to the root layout
  (visits, top pages, real-user Core Web Vitals). Enable both in the Vercel
  dashboard.
- **CI now runs the security unit tests** (`tests/security.test.ts` was
  never in `npm test`) **and the database privilege-guard tests** (new
  `db-guards` job).
- See lesson 18 in [ENGINEERING_LESSONS.md](./ENGINEERING_LESSONS.md).

## December 2026 — Dark mode and glass hero

- **Dark mode** follows the device setting (`prefers-color-scheme`). Colors
  are now theme tokens (`canvas`, `surface`, `line`, `ink`, `accent`,
  `night`) defined once in `globals.css` and `tailwind.config.ts`; see
  lesson 17 in [ENGINEERING_LESSONS.md](./ENGINEERING_LESSONS.md).
- **Home hero card is translucent, borderless glass** (`.surface-glass`)
  with a larger, bolder headline and intro text.
- **Buttons share three color classes** in `globals.css`: `btn-primary`
  (black / cream in dark), `btn-secondary` (bordered) and `btn-green`
  (WhatsApp and approve actions). The old UG-navy buttons, three different
  greens and cream-vs-white secondary buttons now all match.
- Browser `theme-color` now matches each theme.

## December 2026 — Backend hardening, performance and reliability

Newest first. Migrations must be applied in order (`supabase db push`).

### Security (phase 10 migration + app changes)
- **Guard triggers on privileged columns** for `seller_profiles` and `listings`: sellers can no longer self-feature, self-verify, change ownership or revive removed content through the REST API. The `profiles` INSERT path now blocks both admin flags.
- **Removed `reports_submit`**: reports only via the validated, rate-limited `submitReport` action.
- **Public reads exclude admin-deleted stores**; `anon` can read only seller public-card columns of `profiles`.
- **Uploads**: magic-byte type detection, UUID object names, 40 upload requests per user per hour.
- **Seller-facing errors** no longer leak raw Postgres messages (`toUserFacingError`).
- **Listing creation** limited to 10 per seller per 24 h (previously documented but not enforced).
- **HSTS + baseline CSP** headers; constant-time cron secret check; admin-deleted storefronts can't be edited by their owner.
- **`npm run test:db`**: Docker-based regression test that attacks the database as PostgREST would.
- Earlier in this round: profile image URLs restricted to our hosts; `recordContactTap` validated and rate limited; runtime bucket creation removed.

### Reliability
- **Ad activation is retry-safe**: the target is featured before the campaign is marked `active`.
- **Expiry sweep logs every failure** (`[cron-expiry]`), including silent fallback from the database RPC.
- **No demo data in production**: repositories return empty results and log `[repository]` errors when the database fails. The live sitemap had been listing demo products; it now renders per request.
- **`ensurePilotReferenceData` is insert-only**, so it no longer re-activates a hall an admin deactivated.
- **No hard-coded WhatsApp fallback number**: missing numbers show "Contact unavailable".

### Performance (phase 9 migration + app changes)
- `pg_trgm` indexes make `ILIKE '%term%'` search index-backed.
- Feed index on `(is_featured DESC, created_at DESC)`; featured listings ordered first in SQL, across all pages.
- Dropped three indexes duplicating `UNIQUE` constraints.
- `getCurrentViewer` memoized per request with React `cache()`.
- Homepage streams slow sections behind Suspense boundaries.

---

## 1. Resolution Table for Critical Findings

| Issue ID | Original Discrepancy / Flaw | Corrected Documents & Sections | Definitive Architectural Decision | Remaining Limitations / Notes |
|---|---|---|---|---|
| **C-01** | **Authentication Inconsistency:** PRD referenced phone numbers, Architecture/Security referenced email/magic links, Seller Guide referenced email and password. | `PRD.md` §5.1, §6.2, §7.2<br>`ARCHITECTURE.md` §3.4, §8<br>`SECURITY.md` §2.1, §11<br>`USER_FLOWS.md` §4.1<br>`API_DESIGN.md` §1<br>`SELLER_ONBOARDING_GUIDE.md` §5<br>`README.md` §2.2 | **Seller & Admin Auth:** Email and password with email verification via Supabase Auth.<br>**Buyer Auth:** 100% anonymous browsing.<br>Phone OTP and magic links removed from MVP. | Sellers must confirm email before logging in. In V2, phone OTP can be layered on without modifying session cookies. |
| **C-02** | **Listing Status Inconsistency:** Mixed lowercase and uppercase terms (`active`, `draft`, `sold_out`, `needs_confirmation`, `deactivated`, `expired`, `available`). | `DATABASE_SCHEMA.md` §3, §4.6, §5<br>`SECURITY.md` §4.3<br>`PRD.md` §5.1, §6.1, §7.3, §8.3<br>`ARCHITECTURE.md` §3.2<br>`USER_FLOWS.md` §6<br>`API_DESIGN.md` §2, §3.1<br>`IMPLEMENTATION_ROADMAP.md` M2, M4, M5<br>`README.md` §2.3 | **Canonical Uppercase Status Enum:**<br>`DRAFT`, `AVAILABLE`, `NEEDS_CONFIRMATION`, `SOLD_OUT`, `EXPIRED`, `PAUSED`, `REMOVED`.<br>Standardized across SQL, TypeScript types, and UI states. | No alternative status names permitted in any layer. |
| **C-03** | **Overlapping Listing Visibility Fields:** Schema contained both `availability_status` and `is_active BOOLEAN`, causing dual-source ambiguity. | `DATABASE_SCHEMA.md` §1, §4.6<br>`SECURITY.md` §4.3<br>`PRD.md` §8.3<br>`ARCHITECTURE.md` §3.2<br>`API_DESIGN.md` §3.1 | **`is_active` completely removed from `listings`.**<br>`availability_status` is the sole authoritative field for listing lifecycle and visibility. | `is_active` retained on `profiles`, `halls`, and `categories` where it represents administrative entity enablement. |
| **C-04** | **`SOLD_OUT` & State Visibility Contradiction:** PRD/Schema treated `sold_out` as visible with badge, while User Flows treated it as hidden. | `PRD.md` §6.1, §7.3, FR-012/013<br>`DATABASE_SCHEMA.md` §4.6, §5.1<br>`SECURITY.md` §4.3<br>`USER_FLOWS.md` §3.1, §6<br>`API_DESIGN.md` §4.1 | **Visibility Rules:**<br>• `AVAILABLE`: Publicly visible.<br>• `NEEDS_CONFIRMATION`: Publicly visible with warning badge.<br>• `SOLD_OUT`, `EXPIRED`, `PAUSED`, `DRAFT`, `REMOVED`: Strictly hidden from general marketplace discovery. | Sold-out items may be displayed greyed out on the seller's dedicated storefront (`/store/[slug]`) to showcase product range. |
| **C-10** | **Broken RLS SQL & Nonexistent `user_id`:** `SECURITY.md` referenced `seller_profiles.user_id`, but schema used `seller_profiles.id = profiles.id`. | `DATABASE_SCHEMA.md` §4.4, §8<br>`SECURITY.md` §4.2, §4.3, §4.4, §4.5<br>`ARCHITECTURE.md` §3.4<br>`README.md` §2.5 | **Relational Model Standardized:**<br>`seller_profiles` has `id UUID PK DEFAULT gen_random_uuid()` and `user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE`.<br>All RLS policies evaluate `auth.uid() = user_id`. | Validated: All tables, columns, foreign keys, and ownership checks verified in SQL. |
| **C-13** | **Missing Two-Phase Expiry:** Schema only had `expires_at`, lacking the intermediate `NEEDS_CONFIRMATION` trigger mechanism. | `DATABASE_SCHEMA.md` §4.5, §4.6, §5.3, §7.2<br>`PRD.md` §5.3, FR-014/015<br>`ARCHITECTURE.md` §4.3, §8<br>`USER_FLOWS.md` §4.5, §6<br>`API_DESIGN.md` §3.1<br>`IMPLEMENTATION_ROADMAP.md` M5 | **Two-Phase Timestamps & Worker Added:**<br>• Added `confirm_before TIMESTAMPTZ` and `expires_at TIMESTAMPTZ` to `listings`.<br>• Added `default_confirm_lead_hours` to `categories`.<br>• Stored function `process_listing_expiry_transitions()` runs every 10 min. | Public queries include `(expires_at IS NULL OR expires_at > now())` to prevent display leakage if cron is delayed. |
| **C-15/16** | **Missing Storefront Slug & Image Fields:** Schema lacked `storefront_slug` and `storefront_image_url`, while routes referenced them. | `DATABASE_SCHEMA.md` §4.4<br>`PRD.md` §6.2, FR-005/006<br>`ARCHITECTURE.md` §3.2, §4<br>`USER_FLOWS.md` §3.4, §4.2<br>`API_DESIGN.md` §3.2, §4.3, §7<br>`SELLER_ONBOARDING_GUIDE.md` §5 | **Storefront Fields Added:**<br>`storefront_slug TEXT NOT NULL UNIQUE` and `storefront_image_url TEXT NULL` added to `seller_profiles`. All public storefront routes standardized to `/store/[storefront_slug]`. | Slugs are immutable once published to prevent breaking external links. |

---

## 2. Cross-Document Consistency Verification Table

Every check below was verified across all documents in `docs/`:

| Check ID | Focus Area | Documents Compared | Audit Findings | Corrective Actions Applied |
|---|---|---|---|---|
| **CHK-01** | Database Fields vs API Definitions | `DATABASE_SCHEMA.md`<br>`API_DESIGN.md` | API schemas referenced nonexistent fields (`hall_id` on listings) and lacked `slug` on listings. | Removed `hall_id` from listing insertion schema (derived from seller); added `slug` to listing DDL and Zod schemas. |
| **CHK-02** | API Routes vs User Flows | `API_DESIGN.md`<br>`USER_FLOWS.md` | Route references were inconsistent (`/sellers/[id]` vs `/sellers/[storeSlug]` vs `/store/[storefront_slug]`). | Standardized all public storefront routes to `/store/[storefront_slug]` and listing routes to `/listings/[slug]`. |
| **CHK-03** | RLS Policies vs Visibility Rules | `DATABASE_SCHEMA.md`<br>`SECURITY.md`<br>`PRD.md` | `SECURITY.md` used nonexistent `seller_profiles.user_id` and allowed public SELECT on sold-out items. | Standardized `seller_profiles.user_id` foreign key and restricted public SELECT to `('AVAILABLE', 'NEEDS_CONFIRMATION')`. |
| **CHK-04** | State Transitions vs Expiry Logic | `DATABASE_SCHEMA.md`<br>`USER_FLOWS.md`<br>`ARCHITECTURE.md` | The expiry cron function was missing `NEEDS_CONFIRMATION` transition logic and only transitioned to expired. | Rebuilt `process_listing_expiry_transitions()` as an idempotent two-phase worker handling both lead-time and final expiry. |
| **CHK-05** | Storefront Model Consistency | `PRD.md`<br>`DATABASE_SCHEMA.md`<br>`USER_FLOWS.md` | Storefront was described as a single-category shop in early drafts. | Re-architected data model and user flows so one seller account operates one storefront with multi-category listings. |
| **CHK-06** | WhatsApp Integration Boundaries | `PRD.md`<br>`ARCHITECTURE.md`<br>`API_DESIGN.md` | Architecture diagram showed an active NotificationService sending messages via WhatsApp. | Re-scoped `NotificationService` as a pure client URL constructor (`wa.me`); clarified that no Meta API or bot exists in V1. |
| **CHK-07** | Anonymous Buyer Experience | `PRD.md`<br>`USER_FLOWS.md`<br>`SECURITY.md` | PRD and User Flows previously mentioned optional buyer login. | Removed all buyer registration concepts; buyers are 100% anonymous across all documents. |
| **CHK-08** | Photo Upload Limits | `PRD.md`<br>`SECURITY.md`<br>`SELLER_ONBOARDING_GUIDE.md` | PRD specified 5 photos / 5 MB; Security and Seller Guide specified 3 photos / 2 MB. Photos were marked required in PRD. | Standardized to max 3 photos, 2 MB each, optional upload (text-only allowed). |
| **CHK-09** | Text Length Constraints | `PRD.md`<br>`DATABASE_SCHEMA.md`<br>`API_DESIGN.md` | PRD had 80 chars for title; DB schema had 120 chars. Description was 2000 vs 500 chars. | Standardized title to 2–120 characters and description to max 500 characters across all documents and CHECK constraints. |
| **CHK-10** | Roadmap Alignment | `IMPLEMENTATION_ROADMAP.md`<br>`PRD.md` | Old roadmap had 8 milestones starting with engineering, omitting manual validation (M0) and pilot metrics. | Rebuilt roadmap into standard M0–M6 sequence, including pre-engineering validation and six quantitative pilot metrics. |

---

## 3. Canonical Listing Lifecycle Summary

### 3.1 States
- `DRAFT`: Seller is preparing listing. Hidden.
- `AVAILABLE`: Live, discoverable on marketplace and storefront. Expiry timers active.
- `NEEDS_CONFIRMATION`: `confirm_before` passed. Live with warning badge. Grace period timer active.
- `SOLD_OUT`: Seller marked out of stock. Hidden from marketplace discovery. Timestamps paused.
- `PAUSED`: Seller temporarily paused listing. Hidden from public. Timestamps paused.
- `EXPIRED`: `expires_at` passed without confirmation. Hidden from public discovery.
- `REMOVED`: Soft-deleted (`deleted_at = now()`) by seller or admin. Hidden permanently.

### 3.2 Canonical Public Visibility Rule
A listing is publicly discoverable IF AND ONLY IF:
```sql
deleted_at IS NULL
AND availability_status IN ('AVAILABLE', 'NEEDS_CONFIRMATION')
AND (expires_at IS NULL OR expires_at > now())
AND EXISTS (
  SELECT 1 FROM public.seller_profiles sp
  WHERE sp.id = listings.seller_id AND sp.is_approved = TRUE
)
```

---

## 4. Final Database Model Changes Applied

1. **`seller_profiles` Table:**
   - Added: `user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE`.
   - Added: `storefront_slug TEXT NOT NULL UNIQUE`.
   - Added: `storefront_image_url TEXT NULL`.
2. **`listings` Table:**
   - Removed: `is_active BOOLEAN` (redundant with `availability_status`).
   - Added: `confirm_before TIMESTAMPTZ NULL`.
   - Added: `expires_at TIMESTAMPTZ NULL` (with index).
   - Added: `slug TEXT NOT NULL UNIQUE`.
   - Standardized: `availability_status listing_availability_status NOT NULL DEFAULT 'DRAFT'`.
   - Standardized: `description TEXT NULL CHECK (char_length(description) <= 500)`.
3. **`categories` Table:**
   - Added: `default_confirm_lead_hours INTEGER NULL`.
   - Standardized: `default_expiry_hours INTEGER NULL`.
4. **`listing_events` Table:**
   - Added canonical event types: `'needs_confirmation_triggered'`, `'availability_confirmed'`, `'sold_out'`, `'paused'`, `'resumed'`, `'contact_tapped'`.

---

## 5. Summary of Files Updated

- [`docs/DATABASE_SCHEMA.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/DATABASE_SCHEMA.md) — Complete v2.0 schema, canonical enums, two-phase expiry function, RLS policies.
- [`docs/SECURITY.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/SECURITY.md) — Defense-in-depth model, verified SQL RLS policies using `user_id`, storage rules, checklist.
- [`docs/PRD.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/PRD.md) — Standardized user roles, journeys, two-phase availability, FRs, and acceptance criteria.
- [`docs/ARCHITECTURE.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/ARCHITECTURE.md) — Modular monolith structure, sequence diagrams, ADRs, URL builder pattern.
- [`docs/USER_FLOWS.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/USER_FLOWS.md) — Detailed flows for anonymous buyers, multi-category sellers, and admins; edge cases.
- [`docs/API_DESIGN.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/API_DESIGN.md) — Server Actions, Zod schemas, route handlers, folder hierarchy.
- [`docs/IMPLEMENTATION_ROADMAP.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/IMPLEMENTATION_ROADMAP.md) — M0 to M6 sequence, pilot measurement framework, testing plan.
- [`docs/ASSUMPTIONS_AND_OPEN_QUESTIONS.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/ASSUMPTIONS_AND_OPEN_QUESTIONS.md) — Locked-down decisions, open founder questions, risk register.
- [`docs/SELLER_ONBOARDING_GUIDE.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/SELLER_ONBOARDING_GUIDE.md) — Plain-English guide for student sellers at UG Legon.
- [`docs/README.md`](file:///c:/Users/pc/Desktop/Campus%20Store/docs/README.md) — Central documentation index and architecture overview.

---

## 6. Confirmation of Compliance

- **No application code was created.**
- **No database migrations were executed.**
- **No npm packages were installed.**
- **All documentation is internally consistent, verified, and ready for founder review.**

---

*End of Changelog & Consistency Audit.*

