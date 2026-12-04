# Security & Privacy Specification — Campus Store

> **Campus Store — Product Discovery Platform (University of Ghana, Legon pilot)**  
> **Version:** v2.0 — Production-grade Defense-in-Depth, Canonical RLS Policies & Verification  
> **Stack:** Next.js (App Router) · TypeScript (strict) · Supabase (PostgreSQL, Auth, Storage, RLS) · Vercel

---

## Table of Contents

1. [Security Philosophy & Layered Defense](#1-security-philosophy--layered-defense)
2. [Authentication vs Authorization](#2-authentication-vs-authorization)
   - 2.1 [MVP Authentication Standard](#21-mvp-authentication-standard)
   - 2.2 [Authorization Architecture & Role Derivation](#22-authorization-architecture--role-derivation)
3. [API Key Management & Secret Isolation](#3-api-key-management--secret-isolation)
4. [Row Level Security (RLS) Policy Specifications](#4-row-level-security-rls-policy-specifications)
   - 4.1 [`profiles`](#41-profiles)
   - 4.2 [`seller_profiles`](#42-seller_profiles)
   - 4.3 [`listings`](#43-listings)
   - 4.4 [`listing_images`](#44-listing_images)
   - 4.5 [`listing_events`](#45-listing_events)
   - 4.6 [`reports`](#46-reports)
   - 4.7 [`categories`, `universities`, `halls`](#47-categories-universities-halls)
5. [Storage Security & File Upload Isolation](#5-storage-security--file-upload-isolation)
6. [Server-Side Input Validation & Sanitization](#6-server-side-input-validation--sanitization)
7. [Admin Route & Privilege Protection](#7-admin-route--privilege-protection)
8. [Environment Variable Configuration](#8-environment-variable-configuration)
9. [Privacy & WhatsApp Number Disclosure](#9-privacy--whatsapp-number-disclosure)
10. [Abuse Prevention & Rate Limiting](#10-abuse-prevention--rate-limiting)
11. [Pre-Flight Security Checklist](#11-pre-flight-security-checklist)
12. [Security Audit — December 2026](#12-security-audit--december-2026)

---

## 1. Security Philosophy & Layered Defense

Campus Store enforces a strict **defense-in-depth** model. Security controls operate across multiple architectural boundaries so that the compromise of any single layer does not expose private records or allow unauthorized alterations.

```
┌─────────────────────────────────────────────────────────────────┐
│                      LAYER 1 — CLIENT                           │
│  Zod pre-validation, client-side image compression              │
│  — Untrusted boundary; UX convenience only                      │
├─────────────────────────────────────────────────────────────────┤
│                   LAYER 2 — NEXT.JS MIDDLEWARE                  │
│  Route protection: session verification, httpOnly cookie check   │
│  Coarse access control for /seller/* and /admin/*               │
├─────────────────────────────────────────────────────────────────┤
│              LAYER 3 — SERVER ACTIONS & API ROUTES              │
│  Authoritative Zod validation, HTML sanitization, rate limits   │
│  Server-side ownership checks & service_role secret isolation   │
├─────────────────────────────────────────────────────────────────┤
│              LAYER 4 — POSTGRES ROW LEVEL SECURITY (RLS)        │
│  Mandatory on 100% of tables. Enforces least-privilege access.  │
│  Direct evaluation of auth.uid() against relational owners.     │
├─────────────────────────────────────────────────────────────────┤
│              LAYER 5 — STORAGE BUCKET POLICIES                  │
│  Path-scoped upload policies: sellers/{seller_id}/*             │
│  Magic-byte inspection, file size capping, MIME restrictions    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Authentication vs Authorization

| Concept | Question Answered | Implementation Layer | Failure Consequence |
|---|---|---|---|
| **Authentication** | *Who are you?* | Supabase Auth (Email + Password + Email Verification) | Unauthenticated → HTTP 401 / Redirect to `/seller/login` |
| **Authorization** | *What are you allowed to do?* | Supabase RLS Policies + Server Actions | Unauthorized → HTTP 403 / Empty Query Result |

### 2.1 MVP Authentication Standard

The definitive MVP decision across all documentation is:

1. **Seller & Admin Authentication:** **Email and password with email verification**, powered by **Supabase Auth**.
2. **Buyer Experience:** **100% unauthenticated / anonymous**. Buyers browse marketplace listings, filter by categories and halls, view storefronts, and open WhatsApp click-to-chat links without creating an account or signing in.
3. **No SMS / Phone OTP:** Phone OTP and SMS authentication are explicitly removed from MVP scope due to per-message SMS costs, third-party gateway dependencies, and friction.
4. **No Magic Links:** Passwordless magic links are omitted from MVP to eliminate email delivery deliverability edge cases on mobile clients.
5. **Session Management:** Stored strictly in `httpOnly`, `SameSite=Lax`, `Secure` cookies managed through `@supabase/ssr`. Tokens are never stored in client-side `localStorage`.

### 2.2 Authorization Architecture & Role Derivation

Supabase manages database roles directly:

- **`anon`:** Unauthenticated public visitors. Read-only access to approved public entities (`universities`, `halls`, `categories`, active approved `seller_profiles`, and `AVAILABLE` or `NEEDS_CONFIRMATION` listings). Write access is strictly limited to submitting moderation `reports`.
- **`authenticated`:** Logged-in users with a verified session (`auth.uid()`). A user is mapped to a `profiles` record. If they have an entry in `seller_profiles`, they act as a seller.
- **`is_admin`:** Controlled exclusively by `profiles.is_admin = TRUE`. Evaluated server-side in Server Actions and inside PostgreSQL RLS policies via `auth.uid()`.

---

## 3. API Key Management & Secret Isolation

```
┌─────────────────────────────────────────────────────────────┐
│ PUBLIC TO BROWSER CLIENT (NEXT_PUBLIC_)                     │
│ • NEXT_PUBLIC_SUPABASE_URL                                  │
│ • NEXT_PUBLIC_SUPABASE_ANON_KEY                             │
│   (Protected by PostgreSQL RLS policies at all times)       │
├─────────────────────────────────────────────────────────────┤
│ STRICTLY PRIVATE / SERVER-SIDE ONLY (NEVER IN BROWSER)      │
│ • SUPABASE_SERVICE_ROLE_KEY                                 │
│   (Bypasses RLS; used exclusively in Server Actions, Edge    │
│    Functions, and admin moderation routines)                │
└─────────────────────────────────────────────────────────────┘
```

> [!CAUTION]
> The `SUPABASE_SERVICE_ROLE_KEY` must never be prefixed with `NEXT_PUBLIC_` or imported into any Client Component. Bundling this key exposes the entire database to total compromise.

> [!IMPORTANT]
> **Two trust boundaries, not one.** Server actions run with the service role
> (`createServerDbClient()`), so RLS does not apply to them: every action must
> check ownership itself. Meanwhile the anon key lets *anyone* call PostgREST
> directly with their own session, skipping server actions entirely: for that
> path, RLS policies and the guard triggers in §12 are the only defense. A rule
> enforced in only one of these places is a rule that can be bypassed.

---

## 4. Row Level Security (RLS) Policy Specifications

RLS is enabled on all tables using `ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`.

### 4.1 `profiles`

```sql
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 1. Public can read non-sensitive profile columns for approved sellers
CREATE POLICY "profiles_public_read_approved_sellers"
  ON public.profiles FOR SELECT
  TO anon, authenticated
  USING (
    is_active = TRUE
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.user_id = profiles.id AND sp.is_approved = TRUE
    )
  );

-- 2. Authenticated user reads their own full row (including whatsapp_number)
CREATE POLICY "profiles_owner_read"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- 3. Authenticated user creates their own profile during registration
CREATE POLICY "profiles_owner_insert"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND is_admin = FALSE);

-- 4. Authenticated user updates their own profile (cannot escalate is_admin)
CREATE POLICY "profiles_owner_update"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND is_admin = (SELECT p.is_admin FROM public.profiles p WHERE p.id = auth.uid())
  );

-- 5. Admin full access
CREATE POLICY "profiles_admin_all"
  ON public.profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_admin = TRUE
    )
  );
```

---

### 4.2 `seller_profiles`

`seller_profiles.user_id` is a `UNIQUE` foreign key referencing `auth.users(id)`.

```sql
ALTER TABLE public.seller_profiles ENABLE ROW LEVEL SECURITY;

-- 1. Public can read approved storefront profiles
CREATE POLICY "seller_profiles_public_read_approved"
  ON public.seller_profiles FOR SELECT
  TO anon, authenticated
  USING (is_approved = TRUE);

-- 2. Seller reads their own storefront profile (regardless of approval)
CREATE POLICY "seller_profiles_owner_read"
  ON public.seller_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. Authenticated user registers a seller profile (must start unapproved)
CREATE POLICY "seller_profiles_owner_insert"
  ON public.seller_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND is_approved = FALSE);

-- 4. Seller updates their own profile details (cannot alter approval state)
CREATE POLICY "seller_profiles_owner_update"
  ON public.seller_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND is_approved = (SELECT sp.is_approved FROM public.seller_profiles sp WHERE sp.id = seller_profiles.id)
  );

-- 5. Admin manages all seller profiles (approval, suspensions)
CREATE POLICY "seller_profiles_admin_all"
  ON public.seller_profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_admin = TRUE
    )
  );
```

---

### 4.3 `listings`

Authoritative visibility:
- **`AVAILABLE`:** Publicly visible.
- **`NEEDS_CONFIRMATION`:** Publicly visible with warning badge.
- **`SOLD_OUT`, `EXPIRED`, `PAUSED`, `DRAFT`, `REMOVED`:** Strictly hidden from public discovery.

```sql
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

-- 1. Public marketplace discovery: only active, non-expired, approved listings
CREATE POLICY "listings_public_read"
  ON public.listings FOR SELECT
  TO anon, authenticated
  USING (
    deleted_at IS NULL
    AND availability_status IN ('AVAILABLE', 'NEEDS_CONFIRMATION')
    AND (expires_at IS NULL OR expires_at > now())
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id AND sp.is_approved = TRUE
    )
  );

-- 2. Seller reads all their own listings across all lifecycle states
CREATE POLICY "listings_seller_read_own"
  ON public.listings FOR SELECT
  TO authenticated
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id AND sp.user_id = auth.uid()
    )
  );

-- 3. Approved seller creates a listing under their own seller profile
CREATE POLICY "listings_seller_insert_own"
  ON public.listings FOR INSERT
  TO authenticated
  WITH CHECK (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id
        AND sp.user_id = auth.uid()
        AND sp.is_approved = TRUE
    )
  );

-- 4. Seller updates only their own listings
CREATE POLICY "listings_seller_update_own"
  ON public.listings FOR UPDATE
  TO authenticated
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id AND sp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id = listings.seller_id AND sp.user_id = auth.uid()
    )
  );

-- 5. Admin full access
CREATE POLICY "listings_admin_all"
  ON public.listings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_admin = TRUE
    )
  );
```

---

### 4.4 `listing_images`

```sql
ALTER TABLE public.listing_images ENABLE ROW LEVEL SECURITY;

-- 1. Public reads images for live, accessible listings
CREATE POLICY "listing_images_public_read"
  ON public.listing_images FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.seller_profiles sp ON sp.id = l.seller_id
      WHERE l.id = listing_images.listing_id
        AND l.deleted_at IS NULL
        AND l.availability_status IN ('AVAILABLE', 'NEEDS_CONFIRMATION')
        AND (l.expires_at IS NULL OR l.expires_at > now())
        AND sp.is_approved = TRUE
    )
  );

-- 2. Seller reads/inserts/deletes images on their own listings
CREATE POLICY "listing_images_seller_manage"
  ON public.listing_images FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.seller_profiles sp ON sp.id = l.seller_id
      WHERE l.id = listing_images.listing_id
        AND sp.user_id = auth.uid()
    )
  );

-- 3. Admin full management
CREATE POLICY "listing_images_admin_all"
  ON public.listing_images FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_admin = TRUE
    )
  );
```

---

### 4.5 `listing_events`

```sql
ALTER TABLE public.listing_events ENABLE ROW LEVEL SECURITY;

-- 1. Seller reads events for their own listings
CREATE POLICY "listing_events_seller_read"
  ON public.listing_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.seller_profiles sp ON sp.id = l.seller_id
      WHERE l.id = listing_events.listing_id
        AND sp.user_id = auth.uid()
    )
  );

-- 2. Admin full management (inserts are written by server actions / service_role)
CREATE POLICY "listing_events_admin_all"
  ON public.listing_events FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_admin = TRUE
    )
  );
```

---

### 4.6 `reports`

```sql
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- 1. Anyone (anonymous buyer or authenticated user) can submit a report
CREATE POLICY "reports_anon_insert"
  ON public.reports FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

-- 2. Only administrators can inspect or resolve reports
CREATE POLICY "reports_admin_all"
  ON public.reports FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_admin = TRUE
    )
  );
```

---

### 4.7 `categories`, `universities`, `halls`

```sql
ALTER TABLE public.categories   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.halls        ENABLE ROW LEVEL SECURITY;

CREATE POLICY "categories_public_read"   ON public.categories   FOR SELECT TO anon, authenticated USING (is_active = TRUE);
CREATE POLICY "universities_public_read" ON public.universities FOR SELECT TO anon, authenticated USING (is_active = TRUE);
CREATE POLICY "halls_public_read"        ON public.halls        FOR SELECT TO anon, authenticated USING (is_active = TRUE);

CREATE POLICY "categories_admin_all"   ON public.categories   FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE));
CREATE POLICY "universities_admin_all" ON public.universities FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE));
CREATE POLICY "halls_admin_all"        ON public.halls        FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE));
```

---

## 5. Storage Security & File Upload Isolation

### Bucket Specifications: `product-images`

- **Public Access:** Public CDN read enabled for displaying images.
- **Max File Size:** 2 MB per image. Client-side compression is applied before upload; server-side enforcement rejects files exceeding 2 MB.
- **Allowed Types:** `image/jpeg`, `image/png`, `image/webp`, identified from the file's **leading bytes** (`src/lib/image-signature.ts`), never from the browser-supplied `File.type` or file name. The stored content type and extension come from the detected type.
- **Maximum Count:** 3 images per listing; 40 upload requests per user per hour.
- **Storage Path Pattern:** `{auth_user_id}/{prefix}{uuid}.{ext}`: the storage RLS policies require the first folder to equal `auth.uid()`, and the UUID name is unguessable.
- **Image URLs on profiles:** `storefront_image_url` and `avatar_url` must point at our storage bucket or the seed CDN (`isAllowedListingImagePath`), because `next/image` throws on unconfigured hosts and a single bad URL would break every page that renders it.

### Supabase Storage RLS Policies

```sql
-- 1. Public read access from CDN
CREATE POLICY "storage_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

-- 2. Authenticated seller upload strictly to their own seller folder
CREATE POLICY "storage_seller_upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] = 'sellers'
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id::text = (storage.foldername(name))[2]
        AND sp.user_id = auth.uid()
    )
  );

-- 3. Authenticated seller deletion of their own images
CREATE POLICY "storage_seller_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] = 'sellers'
    AND EXISTS (
      SELECT 1 FROM public.seller_profiles sp
      WHERE sp.id::text = (storage.foldername(name))[2]
        AND sp.user_id = auth.uid()
    )
  );
```

---

## 6. Server-Side Input Validation & Sanitization

All user input is parsed and sanitized server-side in Server Actions via Zod:

```typescript
import { z } from 'zod';

const stripHtml = (val: string) => val.replace(/<[^>]*>/g, '').trim();

export const CreateListingSchema = z.object({
  title: z
    .string()
    .min(2, 'Title must have at least 2 characters.')
    .max(120, 'Title cannot exceed 120 characters.')
    .transform(stripHtml),
  description: z
    .string()
    .max(500, 'Description cannot exceed 500 characters.')
    .transform(stripHtml)
    .optional(),
  price: z
    .number({ invalid_type_error: 'Price must be a valid number.' })
    .min(0, 'Price cannot be negative.')
    .nullable()
    .optional(),
  price_negotiable: z.boolean().default(false),
  category_id: z.string().uuid('Invalid category identifier.'),
});
```

---

## 7. Admin Route & Privilege Protection

### Middleware Route Enforcement
[`middleware.ts`](file:///c:/Users/pc/Desktop/Campus%20Store/middleware.ts) inspects session cookies for `/seller/*` and `/admin/*`:

1. Unauthenticated users visiting `/seller/*` or `/admin/*` are redirected to `/seller/login`.
2. Users accessing `/admin/*` have their `profiles.is_admin` attribute verified. Non-admin users are immediately redirected to `/` without leaking route existence.

### Database Trigger Preventing Self-Escalation

```sql
CREATE OR REPLACE FUNCTION public.prevent_is_admin_self_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.is_admin IS DISTINCT FROM OLD.is_admin
     AND current_setting('role') != 'service_role' THEN
    RAISE EXCEPTION 'is_admin may only be altered by an administrative migration or service_role routine.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_is_admin_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_is_admin_self_update();
```

---

## 8. Environment Variable Configuration

| Variable | Client-Safe? | Location | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ Yes | `.env.local` / Vercel | Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ Yes | `.env.local` / Vercel | Supabase Anon Key (gated by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | ❌ **NO** | Vercel (Encrypted) | Admin actions & cron routines |
| `NEXT_PUBLIC_CAMPUS_NAME` | ✅ Yes | `.env.local` / Vercel | Display label (e.g. "University of Ghana") |
| `NEXT_PUBLIC_DEFAULT_HALL_SLUG` | ✅ Yes | `.env.local` / Vercel | Pilot hall slug (e.g. "commonwealth") |
| `CRON_SECRET` | ❌ **NO** | Vercel (Encrypted) | Bearer token required by `/api/cron/*` (compared in constant time) |
| `ADMIN_SESSION_SECRET` | ❌ **NO** | Vercel (Encrypted) | HMAC key for the interim admin session cookie; required in production |
| `ADMIN_PORTAL_EMAIL` / `ADMIN_PORTAL_PASSWORD` | ❌ **NO** | Vercel (Encrypted) | Interim admin login; disabled in production unless a non-default password of 10+ characters is set |

---

## 9. Privacy & WhatsApp Number Disclosure

### Transparent Disclosure
- **Privacy Reality:** The seller's WhatsApp number is directly embedded in the `wa.me/<E.164>?text=...` click-to-chat hyperlink. Anyone inspecting the link or tapping "Chat on WhatsApp" will obtain the seller's phone number.
- **Database Exposure:** Approved sellers' `whatsapp_number` is public by design (it powers every contact button) and is readable by `anon`. Anonymous users can read only a seller's public card columns (`id, display_name, whatsapp_number, avatar_url, bio, is_active`); admin flags are not granted to `anon`.
- **Missing number:** if a seller's number cannot be read, the UI shows "Contact unavailable" rather than falling back to any other number.
- **Disclaimer Copy:** Displayed on every listing detail page:
  > *"Campus Store connects buyers and sellers across campus. We do not handle payments, guarantee transactions, or arrange delivery. All arrangements and payments are made directly between you and the seller."*

  Shown on listing pages and storefronts by `MarketplaceDisclaimer`.

---

## 10. Abuse Prevention & Rate Limiting

All limits live in `RATE_LIMITS` (`src/lib/rate-limit.ts`) and are counted in Postgres (`consume_rate_limit`), so they hold across every serverless instance. Identifiers are SHA-256 hashed before storage.

| Action | Limit |
|---|---|
| Seller / admin login | 20 per IP and 8 per email, per 15 min |
| Registration | 5 per IP per hour |
| Password reset email | 10 per IP and 3 per email, per hour |
| Password reset code attempts | 20 per IP and 5 per email, per 15 min |
| Listing creation | 10 per seller per 24 h |
| Image upload requests | 40 per user per hour |
| Reports | 10 per IP per hour, 2 per listing per IP per day |
| Contact-tap analytics | 3 per listing per IP per hour (extra taps are not recorded) |
| UG verification emails | 3 per user per hour |

**Password reset by email code.** `resetPasswordWithCode` verifies the one-time code from the Reset Password email (`verifyOtp`, type `recovery`), sets the new password, then signs the account out **everywhere** (`signOut({ scope: 'global' })`). A wrong, expired or unknown-email code all return the same message, so the form can't reveal which emails are registered. Five guesses per 15 minutes against an 8-digit code (`otp_length = 8`, 100,000,000 options) makes guessing impractical before the code expires.

**Admins don't own stores.** `ensureSellerProfileForAuthUser` never auto-creates a store for an admin account, and `/seller` sends admins to `/admin`, because an admin-owned store would pass the privileged-column guards.

Reports can **only** be submitted through `submitReport`: the open `reports_submit` policy was removed so the limits above cannot be skipped via the REST API.

---

## 11. Pre-Flight Security Checklist

- [ ] Email + password with email confirmation enabled in Supabase Auth settings.
- [ ] Phone OTP / SMS authentication completely disabled and references removed.
- [ ] `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` verified on all 9 tables.
- [ ] `listings_public_read` verified: returns only `AVAILABLE` and `NEEDS_CONFIRMATION` listings where `expires_at > now()`.
- [ ] `SOLD_OUT`, `PAUSED`, `EXPIRED`, `DRAFT`, and `REMOVED` listings are verified hidden from anon queries.
- [ ] `seller_profiles.user_id` foreign key verified pointing to `auth.users(id)`.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` confirmed absent from all frontend bundles and client-side code.
- [x] Image upload validation enforces magic-byte verification and 2 MB limit.
- [x] Contact tap event logging validates the listing ID and is rate limited (it is intentionally public: buyers are anonymous).
- [ ] Phase 10 migration applied, and `npm run test:db` passes (all direct-API attacks blocked).
- [ ] `CRON_SECRET` and `ADMIN_SESSION_SECRET` set in Vercel.

---

## 12. Security Audit — December 2026

A review of the backend and the direct-API surface found privilege holes that
RLS alone could not close. All fixes below are implemented.

### 12.1 Findings and fixes

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Critical | Sellers could update their own `seller_profiles` row via PostgREST and set `is_featured` (free paid boost), `ug_student_verified` (fake badge) or moderation fields. The update policy only pinned `is_approved`. | Column-guard trigger `guard_seller_profile_privileged_columns` (phase 10) |
| 2 | Critical | Same for `listings`: self-featuring, changing `seller_id`, reviving admin-removed listings. | Column-guard trigger `guard_listing_privileged_columns` |
| 3 | High | `profiles` INSERT policy checked `is_admin` but not `is_super_admin`; the escalation trigger only covered UPDATE. | INSERT trigger + policy pins both flags |
| 4 | High | `reports_submit` allowed any insert from `anon`, skipping validation and rate limits. | Policy dropped; reports go through `submitReport` only |
| 5 | Medium | Public read policies exposed admin-deleted stores and their listings; `anon` could read admin flags. | Policies require `sp.deleted_at IS NULL`; column-level `GRANT` for `anon` on `profiles` |
| 6 | Medium | Uploads trusted the client's MIME type; no per-user upload limit. | Magic-byte detection, UUID object names, upload rate limit |
| 7 | Medium | Profile image URLs accepted any host, so one seller could crash shared pages via `next/image`. | Host allow-list in `seller.schema.ts` |
| 8 | Medium | Seller-facing actions returned raw Postgres messages (table and constraint names). | `toUserFacingError` logs the real error, returns a safe message |
| 9 | Low | No HSTS/CSP; cron secret compared with `!==`; deleted stores still editable by their owner; documented listing limit not enforced. | Headers in `next.config.ts`, constant-time compare, `deleted_at` checks, `listingCreatePerUser` |
| 10 | Reliability | DB errors silently served demo data in production (including the live sitemap). | Demo data only when Supabase is unconfigured; errors logged |

### 12.2 Why triggers, not just policies

RLS decides **which rows** a role may touch; it cannot express **which
columns** of that row may change. A policy's `WITH CHECK` can compare a column
to its old value only through a self-subquery, which is easy to forget for
every new privileged column. A `BEFORE UPDATE` trigger sees `OLD` and `NEW`
directly and lists the protected columns in one place:

```sql
IF NEW.is_featured IS DISTINCT FROM OLD.is_featured
   OR NEW.ug_student_verified IS DISTINCT FROM OLD.ug_student_verified ... THEN
  RAISE EXCEPTION '...' USING ERRCODE = '42501';
END IF;
```

`is_privileged_writer()` lets the service role, direct database sessions and
admins through. **When you add a privileged column, add it to the guard
trigger in the same migration.**

### 12.3 Regression test

`npm run test:db` (needs Docker) starts a throwaway Postgres with Supabase's
roles, runs every attack above as the `authenticator` role that PostgREST
uses, applies the migration, and fails if any attack still succeeds or any
legitimate action is blocked. Results at the time of the audit:

```
seller: feature own store                 BLOCKED
seller: fake UG verified badge            BLOCKED
seller: tamper with purge schedule        BLOCKED
seller: feature own listing               BLOCKED
seller: revive admin-removed listing      BLOCKED
seller: insert pre-featured listing       BLOCKED
new user: insert self as super admin      BLOCKED
anon: insert report directly              BLOCKED
anon: read admin flags                    BLOCKED
--- legitimate (must stay allowed) ---
seller: rename own store                  ALLOWED
seller: mark own listing sold out         ALLOWED
service_role: feature listing             ALLOWED
anon: read seller public card             ALLOWED
```

### 12.4 Known residual risks

- **Interim admin sessions** are stateless HMAC cookies valid for 7 days and
  cannot be revoked individually; rotate `ADMIN_SESSION_SECRET` to log every
  interim session out. Prefer Supabase-account admins.
- **Admin-only actions** still return raw database messages (only admins see
  them; useful for debugging).
- **CSP** is a baseline (`frame-ancestors`, `base-uri`, `form-action`,
  `object-src`). A script-restricting CSP needs per-request nonces.
- **Ad activation is daily.** Campaigns start at the next midnight sweep;
  hourly crons require a paid Vercel plan.

---

*Security specification last updated December 2026.*
