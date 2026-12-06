# System Architecture — Campus Store

> **Platform:** WhatsApp-Native Campus Product Discovery Network (University of Ghana, Legon pilot)  
> **Version:** 2.0 — Modular Monolith Specification  
> **Stack:** Next.js (App Router) · TypeScript (strict) · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage, RLS) · Vercel

---

## Table of Contents

1. [Architecture Overview & Monolith Rationale](#1-architecture-overview--monolith-rationale)
2. [High-Level System Architecture Diagram](#2-high-level-system-architecture-diagram)
3. [Module Responsibilities & Boundaries](#3-module-responsibilities--boundaries)
   - 3.1 [Frontend Rendering Layer](#31-frontend-rendering-layer)
   - 3.2 [Application Services (Domain Modules)](#32-application-services-domain-modules)
   - 3.3 [Data Access Layer (Repository Pattern)](#33-data-access-layer-repository-pattern)
   - 3.4 [Authentication & Session Architecture](#34-authentication--session-architecture)
   - 3.5 [Media Storage & Image Pipeline](#35-media-storage--image-pipeline)
   - 3.6 [WhatsApp Click-to-Chat Integration](#36-whatsapp-click-to-chat-integration)
4. [End-to-End Sequence & Request Flows](#4-end-to-end-sequence--request-flows)
   - 4.1 [Marketplace Discovery & Query Flow](#41-marketplace-discovery--query-flow)
   - 4.2 [Seller Listing Creation Flow](#42-seller-listing-creation-flow)
   - 4.3 [Two-Phase Expiry Worker Execution Flow](#43-two-phase-expiry-worker-execution-flow)
   - 4.4 [Buyer Contact Initiation Flow](#44-buyer-contact-initiation-flow)
5. [Caching & Performance Strategy](#5-caching--performance-strategy)
6. [Future Automation Extension Boundary](#6-future-automation-extension-boundary)
7. [Campus Multi-Hall Scalability Model](#7-campus-multi-hall-scalability-model)
8. [Architecture Decision Records (ADRs)](#8-architecture-decision-records-adrs)

---

## 1. Architecture Overview & Monolith Rationale

Campus Store is engineered as a **modular monolith** inside a single Next.js project deployed on Vercel, paired with a managed Supabase backend.

```
┌─────────────────────────────────────────────────────────────┐
│                 Next.js App (Vercel)                        │
│  ┌────────────────────────┐     ┌────────────────────────┐  │
│  │ Public Discovery (RSC) │     │ Seller/Admin UI (CC)   │  │
│  └───────────┬────────────┘     └───────────┬────────────┘  │
│              │ reads                 writes │               │
│  ┌───────────▼────────────┐     ┌───────────▼────────────┐  │
│  │ Repositories           │     │ Server Actions         │  │
│  │ src/repositories/      │     │ src/actions/           │  │
│  └───────────┬────────────┘     └───────────┬────────────┘  │
│              │   pure domain rules: src/lib/│               │
│              │   (availability, whatsapp…)  │               │
└──────────────┼──────────────────────────────┼───────────────┘
               │  Supabase Client SDK         │ service role
┌──────────────▼──────────────────────────────▼───────────────┐
│                 Supabase Managed Services                   │
│  • PostgreSQL (RLS, guard triggers, stored functions)       │
│  • Supabase Auth (Email + Password + Verification)          │
│  • Supabase Storage (product-images bucket)                 │
└─────────────────────────────────────────────────────────────┘
```

### Why a Modular Monolith?
- **Operational Simplicity:** Avoids managing multi-service deployments, distributed networking, message brokers, or cross-service sagas for an initial 10-seller campus pilot.
- **Transactional Consistency:** State transitions, listing creations, and image associations run with full relational integrity within PostgreSQL.
- **Clear Decoupling:** Reads go through repositories, writes through server actions, and the business rules both need (how long a listing lives, what its status is right now, how a WhatsApp link is built) are pure functions in `src/lib/`. No domain logic is placed inside React components. There is deliberately **no separate service layer** yet (see §3.2).

---

## 2. High-Level System Architecture Diagram

```mermaid
flowchart TD
    subgraph Client["📱 Browser / Mobile Client"]
        RSC["React Server Components\n(Public Discovery & Storefronts)"]
        CC["Client Components\n(Search, Filters, Seller Forms)"]
    end

    subgraph Vercel["☁️ Vercel Edge & Compute"]
        CDN["Vercel Edge Network / CDN\n(Static Assets & Cached ISR)"]
        MW["proxy.ts\n(Session check on /seller/* & /admin/*)"]
        SA["Server Actions\n(createListing, updateAvailability, report)"]
        API["Route Handlers\n(/api/search, /api/listings)"]

        subgraph Modules["Domain rules (src/lib, pure functions)"]
            LA["listing-availability.ts"]
            WAB["whatsapp.ts (URL builder)"]
            SST["store-status.ts / ad-lifecycle.ts"]
        end

        subgraph Repos["Data Access Layer"]
            LR["ListingRepository"]
            SR["SellerRepository"]
            CR["CategoryRepository"]
            HR["HallRepository"]
        end
    end

    subgraph Supabase["🗄️ Supabase Managed Platform"]
        PG[("PostgreSQL\n(RLS, tsvector FTS, Functions)")]
        AUTH["Supabase Auth\n(Email & Password + Email Verification)"]
        STORAGE["Supabase Storage\n(product-images bucket)"]
        CRON["Scheduled Expiry Worker\n(pg_cron / Edge Function)"]
    end

    subgraph External["🔗 External Channel"]
        WA["WhatsApp Mobile / Web\n(wa.me click-to-chat links)"]
    end

    Client -->|HTTPS Request| CDN
    CDN -->|Cache Miss| MW
    MW --> RSC
    CC -->|Server Action Call| SA
    CC -->|GET Query| API
    SA --> Modules
    API --> Repos
    RSC --> Repos
    Repos --> Modules
    SA -->|Service role| PG
    Repos -->|Supabase SDK| PG
    SA -->|Auth Verification| AUTH
    SA -->|Signed Upload Request| STORAGE
    CRON -->|Idempotent SQL Execution| PG
    WAB -->|Constructs wa.me URL| Client
    Client -->|Opens Chat Link| WA
```

---

## 3. Module Responsibilities & Boundaries

### 3.1 Frontend Rendering Layer

1. **React Server Components (RSC):**
   - Renders public discovery pages (`/`, `/categories/[slug]`, `/listings/[slug]`, `/store/[storefront_slug]`).
   - Fetches data directly via repository queries on the server.
   - Generates minimal client JavaScript for fast mobile loading on student 4G data.
2. **Client Components (`"use client"`):**
   - Confined strictly to user interaction: search input debouncing, filter chip selection, image selection forms, and modal dialogs.
   - Delegates all mutations to Server Actions.
3. **Request proxy (`src/proxy.ts`):** Next.js 16 renamed `middleware.ts` to `proxy.ts`.
   - Intercepts requests to `/seller/*` and `/admin/*`.
   - Validates the Supabase session cookie via `@supabase/ssr`.
   - Enforces admin role for `/admin/*` via `profiles.is_admin = TRUE`, and super admin for `/admin/team` and `/admin/categories`.
   - This is a convenience redirect, **not** the security boundary: every server action re-checks the user itself (`verifyAdminUser`, `getAuthenticatedOwnedListing`).

---

### 3.2 Where the business logic lives

> Earlier versions of this document described a `src/services/` layer
> (`ListingService`, `AvailabilityService`, …). It was never built. This
> section describes the code as it is (updated 2026-12-06).

| Concern | Where | Notes |
|---|---|---|
| Listing writes (create, edit, confirm, pause, resume, sold out, delete) | `src/actions/listing.actions.ts` | Each action checks ownership via `getAuthenticatedOwnedListing`, validates with Zod, rate-limits, then writes with the service role |
| Expiry window (`confirm_before` / `expires_at` from category defaults) | `computeExpiryWindow` in `listing.actions.ts` | |
| **Status right now** (`AVAILABLE` → `NEEDS_CONFIRMATION` → `EXPIRED` by the clock) | `src/lib/listing-availability.ts` | Pure function applied on every read; see ADR-008 |
| Expiry sweep (persists the status, runs ad and purge housekeeping) | `src/lib/cron-expiry.ts` + `process_listing_expiry_transitions()` | Daily Vercel cron |
| Seller profile and storefront | `src/actions/seller.actions.ts`, `src/actions/auth.actions.ts` | |
| Admin moderation, halls, categories, ads, team | `src/actions/admin.actions.ts` | All gated by `verifyAdminUser` / `verifySuperAdminUser` |
| WhatsApp links | `src/lib/whatsapp.ts` | URL builders only; no API |
| Store open/closed, ad progress, purge countdown | `src/lib/store-status.ts`, `src/lib/ad-lifecycle.ts` | |

**Why no service layer yet:** with one client (the Next.js app) and about
ten sellers, a service layer would mostly forward calls. The rule we keep
instead: when a rule is needed in more than one place, it moves into a pure
function in `src/lib/` with a unit test (as `listing-availability.ts` did).
Introduce `src/services/` when a second caller appears (a public API, a
background worker) that needs the same write logic as the server actions.

---

### 3.3 Data Access Layer (Repository Pattern)

- Repositories under `src/repositories/` isolate all Supabase SQL interactions.
- Server-side clients use `@supabase/ssr` cookies for user context (RLS-enforced) or `SUPABASE_SERVICE_ROLE_KEY` for internal operations.
- Direct database calls from React components are prohibited.
- **Failure policy:** demo data (`FALLBACK_*`) is served **only** on public pages and **only** when Supabase is not configured. The admin portal has no demo mode: without `SUPABASE_SERVICE_ROLE_KEY` it shows an error page (ADR-009). With a database connected, a failed query is logged as `[repository] <function> failed` and the caller gets an empty result (lists) or `null` (detail pages → 404). Halls and categories are the exception: their fallback mirrors the seed data and keeps forms usable.
- **Error messages:** server actions never return raw Postgres messages to sellers or visitors. `toUserFacingError` (`src/lib/db-errors.ts`) logs the real error and maps a few SQLSTATE codes (`23505` duplicate, `42501` permission) to plain language.
- **Per-request memoization:** `getCurrentViewer` is wrapped in React `cache()`, so the layout and the page share one Auth check per request.

---

### 3.4 Authentication & Session Architecture

- **Auth Engine:** Supabase Auth using **Email and Password with Email Verification**.
- **Session Tokens:** JWT stored in secure `httpOnly`, `SameSite=Lax`, `Secure` cookies.
- **Buyers:** Always anonymous. No tokens or sessions issued for browsing.
- **Privilege Separation:**
  - `profiles.is_admin = TRUE` defines admin rights.
  - `seller_profiles.user_id = auth.users(id)` links authenticated sellers to their digital storefront.

---

### 3.5 Media Storage & Image Pipeline

- **Storage Bucket:** `product-images` (public read access via CDN).
- **Constraints:** Up to 3 images per listing, max 2 MB per file, formats: JPEG, PNG, WebP.
- **Client Compression:** Images are compressed in the browser (target < 500 KB) before upload.
- **Upload Flow:** Client posts files to the `uploadListingPhotos` / `uploadSellerImage` Server Actions → each file passes `storeValidatedImage` (size check, magic-byte type detection, UUID object name under the user's folder) → uploaded with the service role → public URL returned and saved on the listing or profile.
- **Accepted URLs:** listing photos and profile images must point at our bucket or the seed CDN; `next/image` refuses other hosts.

---

### 3.6 WhatsApp Click-to-Chat Integration

- Interaction is initiated via `https://wa.me/<E.164_number>?text=<encoded_message>`.
- The URL includes the seller's verified phone number and pre-filled product context:
  `"Hello, I found your [Product Title] on Campus Store. Is it still available?"`
- No WhatsApp Business API or automated webhook bot is used in V1.

---

## 4. End-to-End Sequence & Request Flows

### 4.1 Marketplace Discovery & Query Flow

```mermaid
sequenceDiagram
    actor Buyer as Student Buyer (Mobile)
    participant Edge as Vercel Edge / CDN
    participant RSC as Next.js RSC (App Server)
    participant Search as listing.repository.ts
    participant DB as Supabase PostgreSQL

    Buyer->>Edge: GET /?category=food-snacks&q=jollof
    alt Edge Cache Hit (ISR)
        Edge-->>Buyer: Return cached discovery page HTML
    else Cache Miss / Revalidation
        Edge->>RSC: Forward request to server
        RSC->>Search: getMarketplaceListings({ category: 'food-snacks', q: 'jollof' })
        Search->>DB: SELECT … WHERE availability_status IN ('AVAILABLE', 'NEEDS_CONFIRMATION') AND (expires_at IS NULL OR expires_at > now()) AND (title ILIKE '%jollof%' OR description ILIKE '%jollof%')
        DB-->>Search: Matching listing records
        Search-->>RSC: PublicListingCardDTO[] (status derived via getEffectiveAvailabilityStatus)
        RSC-->>Edge: Rendered HTML stream
        Edge-->>Buyer: Discovery page rendered with live products
    end
```

---

### 4.2 Seller Listing Creation Flow

```mermaid
sequenceDiagram
    actor Seller as Approved Seller
    participant UI as Seller Dashboard Form
    participant Action as createListing Server Action
    participant Storage as Supabase Storage
    participant DB as Supabase PostgreSQL

    Seller->>UI: Submits title, price, category, photos
    UI->>Action: POST form payload (validated by Zod)
    Action->>DB: Verify seller_profiles.is_approved = TRUE
    DB-->>Action: Verified
    Action->>DB: INSERT into listings (status='AVAILABLE', confirm_before=..., expires_at=...)
    DB-->>Action: Listing created (id, slug)
    loop For each image (max 3)
        Action->>Storage: Upload image to sellers/{seller_id}/listings/{listing_id}/*
        Storage-->>Action: storage_path confirmed
        Action->>DB: INSERT into listing_images
    end
    Action-->>UI: Success { listingSlug }
    UI-->>Seller: Redirect to published listing / dashboard
```

---

### 4.3 Two-Phase Expiry Worker Execution Flow

```mermaid
sequenceDiagram
    participant Cron as Expiry Worker (Cron / Edge Function)
    participant Func as process_listing_expiry_transitions()
    participant DB as PostgreSQL Database

    Cron->>Func: Execute RPC call (daily at 00:00 UTC, vercel.json)
    Func->>DB: UPDATE listings SET availability_status = 'NEEDS_CONFIRMATION' WHERE availability_status = 'AVAILABLE' AND confirm_before <= now()
    DB-->>Func: Updated N listings
    Func->>DB: INSERT into listing_events (needs_confirmation_triggered)
    Func->>DB: UPDATE listings SET availability_status = 'EXPIRED' WHERE availability_status = 'NEEDS_CONFIRMATION' AND expires_at <= now()
    DB-->>Func: Updated M listings
    Func->>DB: INSERT into listing_events (expired)
    Func-->>Cron: Return { needs_confirmation: N, expired: M }
```

**The sweep does not decide what people see.** Vercel's plan runs it once a
day, but food listings live about 24 hours, so the stored status can be hours
behind. Every read therefore derives the status from the timestamps
(`src/lib/listing-availability.ts`, ADR-008); feeds also filter on
`expires_at`. The sweep's job is to bring the stored column into line and
write `listing_events` for the history.

The same sweep (`src/lib/cron-expiry.ts`) also activates and expires ad
campaigns and purges storefronts whose 30-day trash window has passed.

**Reliability rules for the sweep:**

- **Every step is idempotent**, so running it twice (manual run + cron, or a retry) is harmless.
- **Write the "done" marker last.** A campaign is marked `active` only *after* its listing or store has been featured; if the run dies in between, the campaign is still `scheduled` and the next run retries it.
- **Failures are logged, never swallowed:** search logs for `[cron-expiry]`. A logged `rpc:process_listing_expiry_transitions` failure means the database function is missing and the slower in-app fallback ran instead.

**Monitoring:**

| Question | Tool | Where |
| --- | --- | --- |
| Is it up? | External uptime monitor hitting `/api/health` (200 = OK, 503 = database unreachable) | UptimeRobot / Better Stack |
| Which commit is live? | `version` field of `/api/health` | `src/app/api/health/route.ts` |
| Is it throwing errors? | `onRequestError` → `sendAlert` webhook, throttled per error | `src/instrumentation.ts`, `src/lib/error-alerts.ts` |
| Did the nightly sweep fail? | `sendAlert` from the cron route | `src/lib/cron-route.ts` |
| Is it fast for real users? | Vercel Speed Insights (Core Web Vitals) | `src/app/layout.tsx` |
| Who visits what? | Vercel Web Analytics (cookieless) | `src/app/layout.tsx` |
| Slow queries? | Supabase dashboard → Query Performance | Supabase |

---

### 4.4 Buyer Contact Initiation Flow

```mermaid
sequenceDiagram
    actor Buyer as Buyer
    participant Page as Product Detail (/listings/[slug])
    participant Action as recordContactTap Server Action
    participant WA as WhatsApp Application
    actor Seller as Seller's Phone

    Buyer->>Page: Views listing and taps "Chat on WhatsApp"
    Page->>Action: Invokes recordContactTap(listingId)
    Action->>Page: Records a contact_tapped event (max 3 per listing per IP per hour)
    Page->>WA: Opens wa.me/233XXXXXXXXX?text=Hello...
    WA->>Seller: Incoming WhatsApp message delivered directly
```

---

## 5. Caching & Performance Strategy

> **Actual behaviour (Dec 2026):** every public route reads the request
> (cookies for the viewer, `searchParams` for filters), so they render
> dynamically (`ƒ` in the build output), not via ISR. Speed comes from
> streaming: the page shell renders immediately and slow sections stream in
> behind Suspense boundaries with skeletons.

| Page Route | Strategy | Notes |
|---|---|---|
| `/` (Homepage) | Dynamic + Suspense streaming | Hero, storefront strip and feed stream independently; listings and storefronts queries start before the shell renders |
| `/categories/[slug]` | Dynamic + streaming | Category browsing |
| `/listings/[slug]` | Dynamic | `revalidatePath` runs after every seller edit |
| `/store/[storefront_slug]` | Dynamic | Public seller storefront |
| `/sitemap.xml` | Dynamic (`force-dynamic`) | Must reflect live listings; a build-time sitemap previously captured demo data |
| `/seller/*` | Dynamic (`no-store`) | Must always reflect real-time listing statuses |
| `/admin/*` | Dynamic (`no-store`) | Real-time moderation views |

**Database indexes that match the hot queries** (phase 9 migration):

| Query | Index |
|---|---|
| Default feed: featured first, then newest | `idx_listings_feed_recent (is_featured DESC, created_at DESC)` partial on active listings |
| Search: `title/description ILIKE '%term%'` | `pg_trgm` GIN indexes on `title` and `description` |
| Category feed | `idx_listings_marketplace_discovery` |

Featured listings are ordered first **in the database**, not just within the
fetched page, so a boost reaches the top of the feed regardless of the
listing's age.

---

## 6. Future Automation Extension Boundary

In V1, `src/lib/whatsapp.ts` only builds `wa.me` URLs (`buildWhatsAppUrl`,
`buildDirectStoreWhatsAppUrl`, `buildMultiItemOrderWhatsAppUrl`). Nothing is
sent by the server.

If WhatsApp Business API or automated messaging is introduced in V2, that is
the point to add a notification module with a send interface, so listing and
seller actions call it without knowing which provider is behind it.

---

## 7. Campus Multi-Hall Scalability Model

The database stores `halls` and `universities` as relational entities from day one:
- Listings are scoped to a hall through `seller_profiles.hall_id`.
- The pilot configures the active hall via `NEXT_PUBLIC_DEFAULT_HALL_SLUG=jean-nelson-aka-hall`.
- Expanding to additional halls at Legon (or KNUST) requires adding rows to `halls` without schema alterations or code refactoring.

---

## 8. Architecture Decision Records (ADRs)

### ADR-001: Modular Monolith Architecture
- **Decision:** Build a single deployable Next.js app with distinct domain modules rather than microservices.
- **Rationale:** Appropriate for pilot scale, zero inter-service network overhead, ACID transactions.

### ADR-002: Supabase Managed Platform
- **Decision:** Use Supabase for PostgreSQL, Auth, and Storage.
- **Rationale:** Native RLS, built-in connection pooler (PgBouncer), integrated authentication with zero server management.

### ADR-003: Email + Password Authentication for MVP
- **Decision:** Use email and password with email verification for sellers; keep buyers unauthenticated.
- **Rationale:** Zero per-message SMS costs, dependable on campus, avoids OTP failure modes in Ghana.

### ADR-004: Two-Phase Expiry Lifecycle
- **Decision:** Introduce `confirm_before` and `expires_at` with category defaults.
- **Rationale:** Automatically flags time-sensitive listings as `NEEDS_CONFIRMATION` before eventual expiry, preserving buyer trust.
- **Amended by ADR-008:** the status is derived from these timestamps at read time, not only by the sweep.

### ADR-005: WhatsApp Click-to-Chat over Business API
- **Decision:** Use `wa.me` links without API keys or webhooks in V1.
- **Rationale:** Free, instant, leverages student habits without business verification delays.

### ADR-006: Stay on Supabase rather than move the backend to Fastify (Dec 2026)
- **Decision:** Keep Supabase (Postgres, Auth, Storage, RLS) and Next.js server actions; do not introduce a separate Fastify server.
- **Rationale:** Fastify is an HTTP framework, not a replacement for a database, auth or storage. Migrating would mean re-implementing auth flows, 33 RLS policies and file storage, plus running an always-on server beside Vercel, for no new capability at pilot scale. Revisit if we need long-running background workers or a public API for other clients.

### ADR-007: Column-level privileges enforced by triggers (Dec 2026)
- **Decision:** Protect privileged columns (`is_featured`, `ug_student_verified`, approval and moderation fields) with `BEFORE INSERT/UPDATE` guard triggers, alongside RLS.
- **Rationale:** The anon key lets anyone call PostgREST directly. RLS restricts rows, not columns; triggers see `OLD` and `NEW` and list protected columns in one place. See `SECURITY.md` §12.

---

### ADR-008: Listing status is derived from timestamps at read time (Dec 2026)
- **Decision:** `getEffectiveAvailabilityStatus` (`src/lib/listing-availability.ts`) turns `AVAILABLE`/`NEEDS_CONFIRMATION` into `NEEDS_CONFIRMATION` or `EXPIRED` from `confirm_before`/`expires_at` whenever a listing is read (feed, storefront, detail page, seller dashboard). Seller and moderation states (`PAUSED`, `SOLD_OUT`, `REMOVED`) are never changed by the clock.
- **Context:** The Vercel cron runs daily at 00:00 UTC; a food listing's confirm window opens ~20h after posting. With the sweep alone, the "needs confirmation" badge appeared hours late or not at all, and storefronts and detail pages showed expired listings as available.
- **Rationale:** The timestamps are the source of truth; the status column is a cache of them. Deriving it removes the dependency on cron frequency without paying for a faster scheduler. The sweep stays, to persist the status and record `listing_events`.
- **Alternative considered:** an hourly `pg_cron` job. Still leaves up to an hour of drift and adds a second scheduler to operate.

### ADR-009: Remove the interim admin cookie and the admin demo mode (Dec 2026)
- **Decision:** Admin access is Supabase accounts with `profiles.is_admin` only. The HMAC-signed `campus_admin_session` cookie (`src/lib/admin-session.ts`) and the in-memory admin demo store (`src/lib/admin-demo-store.ts`) were deleted, along with `ADMIN_SESSION_SECRET` and `ADMIN_PORTAL_*`.
- **Context:** Nothing issued the cookie any more, but `proxy.ts`, `getCurrentViewer` and `verifyAdminUser` still accepted it, ahead of the Supabase check. It lasted 7 days, could not be revoked, defaulted to `super_admin`, and fell back to signing with the service role key. The demo store was reachable only through that cookie.
- **Rationale:** An unused authentication path is pure attack surface. Removing it also deleted about 1,300 lines of a second, in-memory implementation of every admin action. `tests/security.test.ts` fails if any source file reads the old cookie again.

*Architecture specification last updated 6 December 2026.*
