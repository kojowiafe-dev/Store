# Engineering Lessons — Learning from the Campus Store Codebase

> A study guide built from real changes made to this project. Each lesson
> names a concept, shows where it lives in the code, explains *why* it is done
> that way, lists the common mistakes, and ends with an exercise you can try in
> this repo.
>
> Read a lesson, open the files it points to, then do the exercise. The code is
> the textbook; this document is the lecture notes.

---

## Table of Contents

**Security**
1. [Trust boundaries: who is allowed to talk to the database?](#1-trust-boundaries-who-is-allowed-to-talk-to-the-database)
2. [Rows vs columns: what RLS can and cannot protect](#2-rows-vs-columns-what-rls-can-and-cannot-protect)
3. [Never trust the client: validating what you receive](#3-never-trust-the-client-validating-what-you-receive)
4. [Least privilege and safe error messages](#4-least-privilege-and-safe-error-messages)
5. [Timing attacks and constant-time comparison](#5-timing-attacks-and-constant-time-comparison)

**Reliability**
6. [Fail loudly: the silent fallback that lied to Google](#6-fail-loudly-the-silent-fallback-that-lied-to-google)
7. [Idempotency and "write the done-marker last"](#7-idempotency-and-write-the-done-marker-last)
8. [Rate limiting: the fixed-window algorithm](#8-rate-limiting-the-fixed-window-algorithm)

**Performance and scalability**
9. [Indexes: matching the index's shape to the query](#9-indexes-matching-the-indexs-shape-to-the-query)
10. [Sort before you paginate](#10-sort-before-you-paginate)
11. [Request waterfalls, streaming and per-request memoization](#11-request-waterfalls-streaming-and-per-request-memoization)

**Maintainability**
12. [Let the type system find the bugs for you](#12-let-the-type-system-find-the-bugs-for-you)
13. [One rule, one place (DRY done right)](#13-one-rule-one-place-dry-done-right)
14. [Tests that attack: security regression testing](#14-tests-that-attack-security-regression-testing)
15. [Architecture decisions: choosing boring technology](#15-architecture-decisions-choosing-boring-technology)
16. [Small, honest diffs](#16-small-honest-diffs)
17. [Design tokens: name colors by role, not by value](#17-design-tokens-name-colors-by-role-not-by-value)
18. [Observability: find out before your users tell you](#18-observability-find-out-before-your-users-tell-you)
19. [Migration history is a ledger: keep one source of truth](#19-migration-history-is-a-ledger-keep-one-source-of-truth)
20. [Password reset codes: proving inbox ownership safely](#20-password-reset-codes-proving-inbox-ownership-safely)
21. [Dead code that still opens a door: shrinking attack surface](#21-dead-code-that-still-opens-a-door-shrinking-attack-surface)
22. [Store facts, derive state: the timestamp is the truth](#22-store-facts-derive-state-the-timestamp-is-the-truth)
23. [The insert nobody checked: silent failures and CHECK constraints](#23-the-insert-nobody-checked-silent-failures-and-check-constraints)

---

## 1. Trust boundaries: who is allowed to talk to the database?

**Concept.** A *trust boundary* is any line that data or requests cross where
the level of trust changes: browser → server, server → database, cron →
your API. Security bugs cluster at these lines, so the first step of any
security review is to draw them.

**In this codebase there are two paths into Postgres:**

```
Path A (normal):   Browser ──► Next.js server action ──► Postgres (service role: bypasses RLS)
Path B (direct):   Browser ──────────────────────────► PostgREST ──► Postgres (anon/authenticated: RLS applies)
```

Path B exists because `NEXT_PUBLIC_SUPABASE_ANON_KEY` is shipped to every
browser. Anyone can copy it and call the REST API with their own login
session. They don't need to touch your UI at all.

**Why it matters.** On Path A, row-level security is *off* (the service role
bypasses it), so every server action must check ownership itself. See
`getAuthenticatedOwnedListing` in `src/actions/listing.actions.ts`. On Path B,
your app code never runs, so **only** database rules protect you. A rule
enforced in only one place is a rule with a bypass.

**Common mistake.** Thinking "the UI doesn't have a button for that, so users
can't do it." Attackers don't use your UI.

**Exercise.** List every server action in `src/actions/` and, for each one,
write down: who may call it, and which line enforces that. Then ask: if
someone skipped this action and called PostgREST directly, which RLS policy
would stop them?

---

## 2. Rows vs columns: what RLS can and cannot protect

**Concept.** Row-level security answers *"may this user touch this row?"* It
does **not** naturally answer *"may this user change this particular column
of a row they own?"*

**The bug we found.** The policy for sellers updating their store was:

```sql
-- "you may update a row if it is yours"
USING ((SELECT auth.uid()) = user_id)
```

That's correct about *rows*. But a seller's own row contains `is_featured`
(a paid boost), `ug_student_verified` (a trust badge) and moderation fields.
The policy let sellers change all of them. Free advertising and fake badges,
one HTTP request away.

**The fix: a guard trigger.** See
`supabase/migrations/20261202151241_phase10_privileged_column_guards.sql`.
A `BEFORE UPDATE` trigger sees both the old row (`OLD`) and the proposed new
row (`NEW`), so it can say exactly which columns are off-limits:

```sql
IF NEW.is_featured IS DISTINCT FROM OLD.is_featured
   OR NEW.ug_student_verified IS DISTINCT FROM OLD.ug_student_verified
   ... THEN
  RAISE EXCEPTION '...' USING ERRCODE = '42501';
END IF;
```

Two details worth learning:

- **`IS DISTINCT FROM`, not `<>`.** In SQL, `NULL <> 'x'` is `NULL` (unknown),
  not `TRUE`, so `<>` silently lets NULL changes through. `IS DISTINCT FROM`
  treats NULL as a normal value.
- **`SECURITY DEFINER` + `SET search_path = ''`.** The function runs with its
  owner's rights (so it can read `profiles` to check for admins), and the
  empty search path stops anyone from planting a fake function with the same
  name in another schema.

**Rule of thumb.** Whenever you add a column that only admins or the system
should change, add it to the guard trigger *in the same migration*.

**Exercise.** `seller_profiles` has a `store_status` column. Should sellers be
able to change it? (Yes: it's their opening hours.) Now find a column on
`listings` that you think *should* be guarded but isn't, and argue for or
against adding it.

---

## 3. Never trust the client: validating what you receive

**Concept.** Everything that arrives from a browser is a *claim*, not a fact:
form fields, file names, MIME types, hidden inputs, even the URL. Validate
the claim against something the client can't easily forge.

**Example 1: file uploads** (`src/lib/image-signature.ts`). The old code
checked `file.type === 'image/png'`. But `file.type` is set by the client;
a script can label an HTML file "image/png". Real image formats start with
fixed bytes called **magic numbers**:

| Format | First bytes |
|---|---|
| JPEG | `FF D8 FF` |
| PNG | `89 50 4E 47 0D 0A 1A 0A` (`\x89PNG\r\n\x1a\n`) |
| WebP | `RIFF` + 4 size bytes + `WEBP` |

`detectImageType` reads those bytes and *derives* the content type and file
extension from them. The client's label is ignored completely. Notice the
WebP check needs **two** matches: `RIFF` alone would also accept WAV audio
files, and there's a test for exactly that case in `tests/utils.test.ts`.

**Example 2: allow-lists for URLs** (`src/schemas/seller.schema.ts`). Profile
image URLs must point at our storage bucket or the seed CDN. Two reasons:
`next/image` throws on hosts not in `next.config.ts` (so one bad URL could
crash every page that renders that store), and arbitrary URLs let a seller
make buyers' browsers request a server the seller controls.

**Allow-list vs deny-list.** Always prefer listing what's allowed
(`jpeg, png, webp`) over listing what's forbidden (`html, svg, exe, ...`).
A deny-list fails open: anything you forgot gets through.

**Exercise.** Add GIF support. You'll need its magic number (`GIF87a` or
`GIF89a`), an entry in `IMAGE_EXTENSIONS`, the bucket's allowed MIME types
(a migration), and a test. Notice how many places one "small" format touches.
That's why the rules live in one module.

---

## 4. Least privilege and safe error messages

**Concept: least privilege.** Give each role the minimum access it needs.
Anonymous visitors need a seller's name, photo and WhatsApp number. They
don't need to know which accounts are admins. So the phase 10 migration
narrows `anon` to specific columns:

```sql
REVOKE SELECT ON public.profiles FROM anon;
GRANT SELECT (id, display_name, whatsapp_number, avatar_url, bio, is_active)
  ON public.profiles TO anon;
```

RLS still decides *which rows*; column grants decide *which columns*. They
compose.

**Concept: errors are information.** A raw Postgres error like
`duplicate key value violates unique constraint "seller_profiles_hall_store_name_unique"`
tells an attacker your table name, column names and constraint names: a free
map of your schema. `toUserFacingError` in `src/lib/db-errors.ts`:

1. logs the full error on the server (for you),
2. returns a generic message to the user,
3. translates only the few codes a user can act on (`23505` → "already
   taken", `42501` → "no permission").

Those five-character codes are **SQLSTATE** codes, a standard across SQL
databases. Learning the common ones (`23505` unique violation, `23503`
foreign key, `42501` insufficient privilege, `57014` query cancelled/timeout)
makes debugging much faster.

---

## 5. Timing attacks and constant-time comparison

**Concept.** `a === b` on strings stops at the first character that
differs. Comparing a wrong guess that starts with the right characters takes
slightly longer than one that's wrong from the first character. Over
thousands of requests, an attacker can measure that difference and recover a
secret one character at a time. This is a **timing side channel**.

**Fix** (`src/lib/cron-auth.ts`): compare every character no matter what,
and combine the results with bitwise OR so there's no early exit:

```ts
let diff = a.length ^ b.length;          // non-zero if lengths differ
for (let i = 0; i < b.length; i += 1) {
  diff |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);   // XOR is 0 only when equal
}
return diff === 0;
```

**Honest caveat.** Over the internet, network jitter makes this attack hard,
and it's harder still against a long random secret. You use constant-time
comparison anyway because it costs nothing and removes a whole class of bug.
In Node you can also use `crypto.timingSafeEqual` on equal-length buffers.

---

## 6. Fail loudly: the silent fallback that lied to Google

**Concept.** When something fails, the worst outcome isn't an error page.
It's a *wrong answer that looks right*.

**What happened.** The repositories had this shape:

```ts
try {
  const { data, error } = await db.from('listings')...;
  if (error) return FALLBACK_LISTINGS;      // demo data
} catch {
  return FALLBACK_LISTINGS;                 // demo data
}
```

It was meant for local development without a database. But in production,
*any* database hiccup quietly showed buyers fake stores with a hard-coded
phone number, and nobody was alerted.

The moment we replaced it with logging (`logRepositoryError`), the very
next build printed:

```
[repository] getMarketplaceListings failed: Dynamic server usage: Route /sitemap.xml
couldn't be rendered statically because it used `cookies`
```

The sitemap is generated at build time, where reading cookies isn't allowed.
The query failed, the catch-all returned demo data, and **the live sitemap had
been telling search engines about products that don't exist**. The bug had
been there all along; the silent fallback hid it.

**Rules to take away:**

- An empty `catch {}` is a decision to never find out about a bug. If you
  truly want to ignore an error, write *why* in a comment.
- Distinguish **expected absence** from **failure**. `PGRST116` ("no rows")
  is a normal not-found and returns `null` quietly; a timeout is a failure
  and gets logged. See `isNoRowsError`.
- Log with a **searchable prefix** (`[repository]`, `[cron-expiry]`,
  `[db]`), so one search in your log dashboard finds a whole category.

---

## 7. Idempotency and "write the done-marker last"

**Concept: idempotency.** An operation is *idempotent* if doing it twice has
the same effect as doing it once. "Set `is_featured = true`" is idempotent.
"Add 1 to the view count" is not. Jobs that run on a schedule, or that might
be retried, should be built from idempotent steps, because sooner or later
they *will* run twice (a manual run overlapping the cron, a retry after a
timeout, two deploys).

**The bug** (`syncAdCampaignStatuses` in `src/lib/cron-expiry.ts`).
Activating a paid ad campaign takes two writes, with no transaction
around them:

```
1. ad_campaigns.status = 'active'        ← "done" marker
2. listings.is_featured = true           ← the actual work
```

If step 2 failed, the campaign was already marked `active`. The next run only
looks for `scheduled` campaigns, so it **never retried**. The seller paid and
the boost never happened, and nothing was logged.

**The fix: reverse the order.**

```
1. listings.is_featured = true           ← do the work (idempotent)
2. ad_campaigns.status = 'active'        ← only now mark it done
```

Now a crash between the steps leaves the campaign `scheduled`, and the next
run redoes step 1 (harmless, because it's idempotent) and then step 2. This
pattern is everywhere in distributed systems: in payment processing, message
queues ("acknowledge after processing, not before"), and database migrations.

**When you *can* use a transaction, do.** The SQL function
`process_listing_expiry_transitions` runs inside one transaction, so its
steps succeed or fail together. The ad sweep goes through the REST API,
which can't span a transaction across calls; that's exactly when ordering
matters.

**Exercise.** Look at `purgeExpiredDeletedStorefronts`. It deletes listings,
then ad campaigns, then the store. If it crashes after deleting listings, what
state is the store in, and does the next run fix it? (Hint: what does the
next run's `select` look for?)

---

## 8. Rate limiting: the fixed-window algorithm

**Concept.** A rate limiter caps how often an identity (an IP, a user, an
email) can do something in a time window. It's your defense against password
guessing, spam and accidental cost explosions.

**The algorithm used here: fixed window**
(`supabase/migrations/20261202151030_phase8_rate_limits.sql`). Each key gets
a counter and the time its window started:

```
hit arrives for key K:
  if no row for K               → create {hits: 1, window_start: now}
  elif window_start is too old  → reset {hits: 1, window_start: now}
  else                          → hits += 1
  allowed = hits <= limit
```

Three engineering details:

1. **Atomicity.** It's a single `INSERT ... ON CONFLICT DO UPDATE` statement,
   so two requests arriving at the same instant can't both read `hits = 4`
   and both write `5`. A "read, then write" version in JavaScript would have
   that **race condition**.
2. **Shared state.** Vercel runs many short-lived server instances. A counter
   in one instance's memory would let an attacker spread requests across
   instances. The counter lives in Postgres, which all instances share. The
   in-memory limiter is only a fallback.
3. **Privacy.** Keys are SHA-256 hashes of `action:identifier`
   (`rateLimitKey`), so raw IPs and emails are never stored.

**Trade-offs, and other algorithms to know:**

| Algorithm | Idea | Weakness |
|---|---|---|
| Fixed window (used here) | Count per clock window | Burst at a boundary: `limit` hits at 0:59 and `limit` more at 1:00 |
| Sliding window log | Store each hit's timestamp | Memory grows with traffic |
| Sliding window counter | Weighted blend of current + previous window | Approximate |
| Token bucket | Tokens refill at a steady rate; each request spends one | Slightly more state; allows controlled bursts |

For login attempts and report spam, fixed window's weakness doesn't matter,
and its simplicity does. **Pick the simplest algorithm whose weakness you can
live with.**

**Ordering detail.** In `createListing` the rate-limit check comes *after*
all the cheap validation. Otherwise a seller who mistypes a price five times
uses up five of their ten daily listings.

---

## 9. Indexes: matching the index's shape to the query

**Concept.** An index is a sorted copy of some columns that lets the database
jump to rows instead of reading the whole table (a *sequential scan*). But an
index only helps a query whose **shape** it matches.

**Lesson A: the leading column matters.** The existing index was:

```sql
(category_id, availability_status, created_at DESC)
```

Like a phone book sorted by surname then first name, it's great for "everyone
named Mensah" but useless for "everyone named Kofi". The homepage query has
*no* category filter, so this index couldn't help it. The phase 9 migration
adds one shaped like the homepage query:

```sql
CREATE INDEX idx_listings_feed_recent
  ON listings (is_featured DESC, created_at DESC)
  WHERE deleted_at IS NULL AND availability_status IN ('AVAILABLE','NEEDS_CONFIRMATION');
```

The `WHERE` makes it a **partial index**: it only stores active listings, so
it's smaller and faster.

**Lesson B: B-trees can't do `LIKE '%term%'`.** A B-tree can find
`title LIKE 'jollof%'` (a known prefix) but not `'%jollof%'` (could be
anywhere). The fix is a **trigram index** (`pg_trgm`). It splits text into
3-character chunks (`jol`, `oll`, `llo`, ...) and indexes those, so any
substring search can use it. In a 200,000-row test, the search query went from
a full table scan to ~24 ms using the trigram indexes.

**Lesson C: indexes aren't free.** Every index must be updated on every
insert and update. The migration dropped three indexes that duplicated the
ones `UNIQUE` constraints already create automatically.

**Lesson D: verify with `EXPLAIN`.** Never assume an index is used. Run
`EXPLAIN ANALYZE <query>` and look for `Index Scan` / `Bitmap Index Scan`
versus `Seq Scan`. Also note: on a tiny table, Postgres will *correctly*
choose a sequential scan because reading 50 rows is faster than using an
index. Test with realistic data volumes.

**Exercise.** Write the query for "cheapest listings first in one hall" and
decide what index (if any) would serve it. Check your reasoning with
`EXPLAIN` in a local Postgres.

---

## 10. Sort before you paginate

**Concept.** If results are ordered by a rule, the *database* must apply
that rule **before** taking the page. Otherwise, each page is sorted
internally but the overall order is wrong.

**The bug.** Featured (paid) listings were promoted like this:

```ts
const page = await db...order('created_at').range(0, 23);  // newest 24
return promoteFeaturedListings(page);                       // featured first *within these 24*
```

A featured listing that wasn't among the newest 24 could never reach the
top of the homepage, even though the seller paid for exactly that.

**The fix** (`getMarketplaceListings`): order by `is_featured DESC` in SQL,
then `created_at`. The in-memory promotion stays as a second pass, to demote
boosts that expired since the last nightly sweep.

**General rule.** Ordering, filtering and counting belong *before*
`LIMIT/OFFSET`. Anything you do in application code after pagination only
affects that one page.

---

## 11. Request waterfalls, streaming and per-request memoization

**Concept: waterfalls.** If request B waits for request A even though it
doesn't need A's result, you've built a *waterfall*: total time = A + B
instead of max(A, B).

**In the homepage** (`src/app/(public)/(home)/page.tsx`), the slow queries
are *started* first and only awaited where they're needed:

```ts
const listingsPromise = getMarketplaceListings({...});   // starts now
const storefrontsPromise = getApprovedStorefronts(10, hall);
const [categories, halls, viewer] = await Promise.all([...]);  // small, needed for the shell
// ...listingsPromise is passed to components inside <Suspense>
```

The page shell (header, search, chips) renders as soon as the small queries
finish. The feed streams in when its query finishes, behind a skeleton.

**Concept: per-request memoization.** The root layout and the homepage both
called `getCurrentViewer()`, so each page view ran the auth check and two
profile queries twice. Wrapping it in React's `cache()` (`src/lib/viewer.ts`)
makes the second call within the same request reuse the first result. The
cache lives for **one request**, so there's no risk of showing one user
another user's data, which is the classic danger of global caches.

---

## 12. Let the type system find the bugs for you

**Concept.** "Make illegal states unrepresentable." If a value can be
missing, its type should say so, and the compiler will force every user of it
to handle that case.

**Example.** Listings used to fall back to a hard-coded number when a
seller's WhatsApp number was missing:

```ts
whatsapp_number: item.profiles?.whatsapp_number ?? DEMO_WHATSAPP_NUMBER,
```

The type said `string`, so every caller assumed a number existed. Buyers
would have messaged a stranger. We changed the type to `string | null` and
ran `tsc`. The compiler listed **all six** places that built a WhatsApp link,
and each one got an explicit "no number" path ("Contact unavailable"). No
searching, no guessing.

**Takeaway.** When you're about to change a behaviour that many places
depend on, change the *type* first and let the compiler hand you the to-do
list.

---

## 13. One rule, one place (DRY done right)

**Concept.** *Don't Repeat Yourself* isn't about avoiding similar-looking
lines. It's about every **rule** having one authoritative home. If the same
rule is written in two places, they'll eventually disagree.

**Example.** `uploadListingPhotos` and `uploadSellerImage` each had their own
copy of "check type, check size, build a path, upload". Adding magic-byte
checks to one and forgetting the other would have left a hole. Now both call
`storeValidatedImage` in `src/actions/storage.actions.ts`.

**Counter-example: when *not* to DRY.** Two pieces of code that look alike
but change for different reasons should stay separate. Merging them couples
things that will want to diverge. Ask "if this rule changes, must the other
one change too?" If yes, share it; if not, duplication is fine.

The same idea applies to config: every rate limit is defined in one object,
`RATE_LIMITS` (`src/lib/rate-limit.ts`), so `SECURITY.md` §10 can be checked
against a single source.

---

## 14. Tests that attack: security regression testing

**Concept.** A security fix without a test is a fix that the next migration
can quietly undo. Write the *attack* as a test.

`supabase/tests/privilege-guards/run.sh` (run with `npm run test:db`):

1. starts a disposable Postgres in Docker that mimics Supabase's roles,
2. runs each attack **as the same database role PostgREST uses**
   (`authenticator` → `authenticated`),
3. applies the migration,
4. fails if any attack succeeds **or** any legitimate action is blocked.

That last point matters: a security test must also check you didn't break
the real product. "Block everything" passes a naive security test.

**A lesson from writing it.** The first version connected as the `postgres`
superuser, and every attack "succeeded" even after the fix, because the guard
deliberately trusts superuser sessions (that's how migrations run). The
harness was wrong, not the migration. **Test through the same path an
attacker would use**, or your test measures something else.

Also see `tests/utils.test.ts` for unit tests of the pure functions
(`detectImageType`, `validateCronAuthorization`, `toUserFacingError`). Pure
functions with no I/O are the cheapest code to test, which is one reason to
pull logic out of handlers into small functions.

---

## 15. Architecture decisions: choosing boring technology

**The question asked:** "Should we move the backend from Supabase to Fastify?"

**How to reason about it:**

1. **What does each thing actually do?** Fastify is a Node HTTP framework.
   Supabase is Postgres + Auth + Storage + RLS. They aren't substitutes;
   replacing Supabase means rebuilding auth, file storage and 33 security
   policies, not swapping a framework.
2. **What problem would it solve?** None we had. The pain points were
   security rules, error handling and indexes, all fixable in place.
3. **What does it cost?** Weeks of migration, a separate always-on server to
   host and monitor, and new bugs in rewritten auth code.
4. **When would the answer change?** Long-running background workers, or a
   public API consumed by other clients.

This reasoning is recorded as **ADR-006** in `ARCHITECTURE.md`. An
*Architecture Decision Record* captures the decision, the context and the
"revisit when" condition, so future-you doesn't re-argue it from scratch.

**Principle: "choose boring technology."** Every new technology spends
some of a small team's limited capacity for operational risk. Spend it where
it buys something users notice.

---

## 16. Small, honest diffs

**Concept.** A pull request is communication. The reviewer's attention is
the scarcest resource in the process.

**What happened.** Running a code formatter on whole files during the
security fix turned a ~100-line change into ~450 lines, because those files
had never been formatted. The real security changes were buried. We restored
the files and re-applied only the intended edits.

**Habits:**

- Formatting changes go in their **own** commit ("chore: format with
  prettier"), never mixed with logic changes.
- One concern per commit where possible (security fix ≠ refactor ≠ feature).
- Report what you verified *and what you couldn't* (for example, "couldn't
  read production row counts, so index gains at current size are unknown").

## 17. Design tokens: name colors by role, not by value

**Concept.** A *design token* is a named design decision, like `surface`
(the color cards sit on) or `ink-muted` (secondary text). Components use the
name, and one central file decides what the name means. Changing the meaning
in that one place restyles the whole app.

**What happened.** The UI had about 1,500 hard-coded colors like
`bg-white`, `text-[#141413]` and `border-[#E7E3DA]` across 73 files. Adding
dark mode would have meant editing every one of them by hand, twice. Instead
we:

1. Defined tokens as CSS variables in `src/app/globals.css` (light values
   on `:root`, dark values inside `@media (prefers-color-scheme: dark)`).
2. Registered them in `tailwind.config.ts`, so `bg-surface`, `text-ink` and
   so on work like any Tailwind color, including opacity (`bg-surface/80`).
3. Rewrote the old hex classes to tokens with a one-off script, then
   reviewed the edge cases by eye.

**Things that needed thought:**

- **Inverted controls.** A black button with white text (`bg-ink
  text-on-ink`) becomes a light button with dark text in dark mode. Both
  halves must be tokens, or you get white-on-white.
- **Always-dark panels.** The mobile bottom bar and the admin sidebar should
  stay dark in both themes, so they use `bg-night` instead of `bg-ink`.
- **Status tints** (green/amber/red badges) keep Tailwind's palette and add
  a `dark:` twin, for example `bg-emerald-50 dark:bg-emerald-400/10`.

- **Buttons** get their color from one of three classes in `globals.css`:
  `btn-primary`, `btn-secondary` or `btn-green`. Size and shape stay on the
  button itself, so recoloring every button is a one-line change.

**Habit:** when you write a new component, reach for `canvas`, `surface`,
`line`, `ink`, `accent` and so on, never a raw hex value. If you need a
color that has no token, add a token.

---

## 18. Observability: find out before your users tell you

**Concept.** *Observability* means being able to tell what your running
system is doing from the outside. Its three everyday questions are:

1. **Is it up?** An uptime monitor calls `/api/health` every few minutes from
   outside, and alerts you if the call fails. It has to be external, because
   a dead server can't report that it's dead.
2. **Is it broken?** Unhandled server errors go to the alert webhook through
   Next's `onRequestError` hook (`src/instrumentation.ts`).
3. **Is it slow, and is anyone using it?** Vercel Speed Insights measures
   real visitors' page speed (Core Web Vitals). Vercel Web Analytics counts
   visits and top pages without cookies.

**What happened.** A commit was pushed, CI went green, and production still
served the previous version: Vercel never started the deploy. Nothing
noticed, because "CI passed" and "it's live" are different facts.
`/api/health` now returns `version` (the deployed commit), so checking takes
one request: compare it with `git log -1`.

**Design rules we followed:**

- **Alert on symptoms people feel, and keep alerts rare.** Each distinct
  error alerts once per 15 minutes (`createErrorThrottle`). Fifty identical
  alerts teach you to mute the channel, and a muted channel is no alerting.
- **Never leak secrets into alerts.** Alerts carry the path, not headers
  (cookies) or the query string (reset tokens).
- **Reporting must never cause a second failure.** Every alert path catches
  its own errors and times out.


## 19. Migration history is a ledger: keep one source of truth

**Concept.** Supabase decides which migrations still need running by comparing
**version numbers** (the timestamp prefix of each file) with the rows in
`supabase_migrations.schema_migrations` on the database. It doesn't look at
names or at what the SQL does. The history table is a ledger of what ran, and
it's only useful if every change goes through it.

**What happened.** Production had every table, trigger and index. But the
early migrations had been pasted into the SQL editor (so nothing was
recorded), and phases 5–10 had been applied through the dashboard/MCP (so
they were recorded under new timestamps such as `20261202151241`, not
`20261202000003`). `supabase migration list --remote` showed **no** matching
versions. The next `supabase db push` would have tried to rerun everything,
and failed on statements that aren't idempotent, like `CREATE TRIGGER`.

**How we fixed it (2026-12-03):**

1. **Verify before you record.** Read-only queries checked that each early
   migration's objects really exist on production. Marking a migration as
   applied when it never ran would hide missing schema forever.
2. Renamed the local phase 5–10 files to the versions production recorded.
3. Ran `supabase migration repair --status applied <versions>` for the early
   files. This writes only to the history table, never to your schema or data.
4. Confirmed `migration list --remote` matches row for row, and
   `db push --remote --dry-run` reports "Remote database is up to date".

**Rule:** change production only with `supabase db push --remote`, and run
`--dry-run` first. The same idea applies to Terraform state and to Git
itself: when tools disagree about what happened, the tool that keeps the
ledger loses track and fixing it becomes manual.

## 20. Password reset codes: proving inbox ownership safely

**Concept.** A password reset says "whoever controls this email inbox may
choose a new password". A **one-time code** (OTP) proves that just as a link
does, and it also works when the email is opened on a different device from
the reset page.

**How it works here** (`resetPasswordWithCode` in `src/actions/auth.actions.ts`):

1. `requestPasswordReset` asks Supabase to send the *Reset Password* email.
   Our template (`supabase/templates/recovery.html`) includes `{{ .Token }}`
   (the code) and `{{ .ConfirmationURL }}` (the old link).
2. `verifyOtp({ email, token, type: 'recovery' })` checks the code and opens a
   short-lived session. The code is single-use and expires in an hour.
3. `updateUser({ password })` changes the password inside that session.
4. `signOut({ scope: 'global' })` revokes **every** session for the account.
   If the reset happened because the password leaked, an attacker who's already
   logged in gets kicked out too.

**Design rules we followed:**

- **Limit guesses.** Our 8-digit code (`otp_length = 8`) has 100,000,000
  possibilities. Five tries per email per 15 minutes allows at most 20
  guesses during the code's one-hour life: a 0.00002% chance (20 in 100,000,000).
- **Same error for every failure.** "Wrong code", "expired code" and "no such
  account" all return one message, so the form can't reveal who is registered.
- **Check the email path end to end.** Supabase's built-in sender only
  reaches team members, so a reset flow that works in testing can fail for
  every real user until custom SMTP is configured. Check the hosted **site
  URL** too: ours was still `http://localhost:3000`, so every email link sent
  users to localhost.

---

## 21. Dead code that still opens a door: shrinking attack surface

**Concept.** Your **attack surface** is every way someone can get into the
system. Each login path counts, *including ones nobody uses any more*. An
attacker doesn't care whether a feature is "deprecated"; they care whether
the code still accepts their request.

**What we found.** The early "interim" admin login signed a cookie
(`campus_admin_session`) with HMAC. The login form that issued it was removed,
but three places still *accepted* it, and checked it **before** Supabase:
`src/proxy.ts`, `getCurrentViewer` and `verifyAdminUser`. The cookie:

- lasted 7 days and could not be revoked (stateless: there is no session
  table to delete a row from);
- defaulted to `super_admin`;
- fell back to signing with `SUPABASE_SERVICE_ROLE_KEY` when
  `ADMIN_SESSION_SECRET` wasn't set: one secret doing two jobs, so leaking
  it for one purpose leaks it for both.

**The fix** (ARCHITECTURE.md ADR-009): delete the verifier, not just the
issuer. That also made the 688-line in-memory admin demo store unreachable,
so it went too: about 1,300 lines of a second implementation of every admin
action that had to be kept in step with the real one.

**Design rules:**

- **When you retire a feature, remove the code that *reads* its data, not
  only the code that writes it.** Search for the cookie, header or token name.
- **One way in.** Two auth mechanisms means two things to audit, and the
  weaker one decides your security.
- **Pin it with a test.** `tests/security.test.ts` scans `src/` and fails if
  the old cookie name reappears. It's a crude test, and that's fine: it's
  cheap and it catches the regression that matters.

---

## 22. Store facts, derive state: the timestamp is the truth

**Concept.** If a value can be *computed* from other data, storing it creates
two sources of truth that can disagree. When they disagree, users see
whichever one you happened to read.

**What we found.** A listing has `confirm_before` and `expires_at` (facts set
when it's posted) and `availability_status` (state). Only the expiry sweep
moved the status, and Vercel's plan runs it **once a day**. A jollof listing
posted at noon should show "needs confirmation" at 8 AM the next day, but the
status column didn't change until midnight. Storefronts and detail pages also
showed expired listings as available until then.

**The fix** (`src/lib/listing-availability.ts`, ADR-008): a pure function
`getEffectiveAvailabilityStatus(status, confirmBefore, expiresAt, now)` that
every read goes through. The stored status is now treated as a *cache*: the
sweep keeps it roughly in line and records `listing_events`, but it no
longer decides what anyone sees.

**Design rules:**

- **Only derive the states the clock controls.** `PAUSED`, `SOLD_OUT` and
  `REMOVED` are human decisions; the function never overrides them.
- **Keep it pure and inject `now`.** Passing the time in makes the boundary
  cases testable (`tests/listing-availability.test.ts` checks the exact
  expiry instant).
- **Filter in the query, derive in the mapper.** Lists still filter on
  `expires_at` in SQL (so pagination counts are right); the mapper fixes the
  badge for whatever comes back.
- **Faster cron is the tempting fix, and the weaker one.** Hourly still
  drifts by up to an hour and costs a paid plan or a second scheduler.

---

## 23. The insert nobody checked: silent failures and CHECK constraints

**What happened.** Confirming or deleting a listing writes a row to
`listing_events`, the audit trail. The code used the event types
`'confirmed_available'` and `'deleted'`, but the table's CHECK constraint
only allows `'availability_confirmed'` and `'removed'`. Postgres rejected
every one of those inserts, and nobody noticed for weeks.

**Why it stayed hidden.** supabase-js does not throw on a database error;
it returns `{ error }`. The code did `await db.from(...).insert(...)` and
never looked at the result. The listing update itself worked, so the
feature *looked* fine. Only querying the table during an end-to-end test
showed it was empty.

**Lessons:**

- **The database is your last validator, but only if you listen.** The
  constraint did its job; the app ignored the answer. For "best effort"
  writes, at least log `error` so a mistake shows up in the logs.
- **Make the type system know the allowed values.** A string-literal union
  (`type ListingEventType = 'created' | 'availability_confirmed' | ...`)
  for `event_type` would have turned this into a compile error.
- **Test the side effects, not just the screen.** The UI test passed both
  times; checking the rows the action should have written caught the bug.

---

## 24. Animating a server-rendered page: the about page

**What we built.** `/about` is a marketing page with scroll-driven motion
(GSAP). The page itself is a Server Component; one Client Component,
`AboutMotion`, wraps it and animates elements it finds by `data-*`
attributes (`data-reveal`, `data-split`, `data-tilt`...).

**The bug that hid every photo.** The hero's floating photos rendered at
zero size. Their Tailwind classes (`w-[36%] aspect-[4/5]`...) lived in
`src/lib/about-content.ts`, but Tailwind only generates CSS for class names
it finds in the files listed under `content` in `tailwind.config.ts`, and
`src/lib` wasn't listed. No CSS, no width. Fix: add the folder to `content`.

**Lessons:**

- **Tailwind is a text scanner, not a runtime.** It reads your files at build
  time looking for class names. A class built at runtime
  (`` `w-[${n}%]` ``) or kept in an unscanned folder never gets CSS. Write
  full class names, in scanned files.
- **Keep the markup on the server, the motion on the client.** Data
  attributes let a single client wrapper animate server-rendered HTML, so
  the page stays fast and readable, and only the animation code ships as
  JavaScript.
- **Clean up after yourself.** In Next.js, client navigation unmounts pages
  without a reload. `useGSAP` reverts every tween and ScrollTrigger when the
  component unmounts; event listeners we add by hand are removed in the
  cleanup function `gsap.matchMedia()` runs.
- **Don't flash, and don't trap.** Elements that animate in are hidden by
  CSS until GSAP takes over, so the server HTML never flickers. A CSS
  failsafe reveals them after 2.5 s if JavaScript never arrives.
- **Motion is optional.** `gsap.matchMedia()` with
  `(prefers-reduced-motion: no-preference)` runs the animations only for
  people who haven't asked their device for less motion. Everyone else gets
  the same content, still.

---

## 25. Three traps building /about-v2

1. **A `'use client'` file exports references, not values.** The theme boot
   script was a string exported from a client component file. Imported into
   the (server) page, it would arrive as a client reference, not the text.
   Constants that both sides need go in a plain module (`v2-boot.ts`).
2. **`position: fixed` breaks inside a transformed parent.** ScrollSmoother
   scrolls the page by transforming a content wrapper, and a fixed element
   inside it is positioned against that wrapper, so it scrolls away. The
   header and intro curtain sit outside `#smooth-wrapper`.
3. **Fix the theme before the first paint.** The server can't know a saved
   theme. Setting it in `useEffect` flashes the default first; an inline
   script (`InlineScript`, from Next's "Preventing flash before hydration"
   guide) sets `data-theme` while the HTML is still being parsed. Both
   theme icons are rendered and CSS shows the right one, so React's
   hydration never disagrees with the DOM.

**And two from the link preview image** (`scripts/og/about-og-image.tsx`):

4. **"Failed to pipe response" hid a font problem.** `next/og` reads fonts
   with a simple parser that can't handle *variable* fonts (one file with
   every weight). Rendering the file outside Next showed the real error;
   freezing each font at one weight (fontTools `instancer`) fixed it. Also:
   two fonts registered under the same name aren't both searched for a
   missing glyph (the ₵ sign), so the extra subset gets its own name.
5. **Check the size the channel accepts.** The generated PNG was ~390 KB;
   WhatsApp skips previews over ~300 KB. A static 122 KB JPEG
   (`opengraph-image.jpg`) works everywhere, and Next serves it with the
   same tags.

---

*Written December 2026 alongside the backend hardening work. See
[RECOMMENDED_READING.md](./RECOMMENDED_READING.md) for books that go deeper
on each topic.*
