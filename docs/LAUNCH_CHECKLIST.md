# Pilot Launch Checklist (Milestone 6)

Audit run on **2026-12-03** against production (Supabase project `rayaazhrgewxqbtsudsk`)
and the repo. Tick items off as you go and re-run the checks before inviting sellers.

Legend: ✅ done · ⚠️ needs action · 👤 founder decision

---

## 1. Database

| | Item | How to check |
|---|---|---|
| ✅ | All migrations applied; local and remote history match | `npx supabase migration list --remote`: same version on both sides |
| ✅ | Phase 11 RLS-recursion fix (2026-12-04) was applied outside `db push`, so production stamped it `20261204044307`; the local file was renamed to match (same SQL) | `migration list` shows both sides equal |
| ✅ | Same again for phase 12 and 13 (2026-12-04): applied outside `db push`, so production stamped them `20261204105415` / `20261204110436`. The SQL was compared and matches; the local files were renamed to those versions | `migration list` shows both sides equal |
| ✅ | Nothing pending | `npx supabase db push --remote --dry-run` → "Remote database is up to date" |
| ✅ | Privilege guard triggers live and passing | `npm run test:db` |
| ✅ | 1 university, 5 halls, 6 categories configured | read-only query below |
| ✅ | Super admin provisioned (2026-12-03); their old `mike-store` seller store deleted | see §3 |
| ⚠️ 👤 | **Demo seed data is still live**: 4 `@campusstore.test` accounts, 3 stores (`amas-kitchen`, `kofi-vintage`, `legon-tech-hub`) and all 6 listings. Founder chose to keep it until real sellers post | delete before the hall-group announcement (§5) |

```sql
-- Read-only health snapshot (npx supabase db query --remote --read-only "...")
select (select count(*) from halls) halls,
       (select count(*) from categories) cats,
       (select count(*) from profiles where is_admin) admins,
       (select count(*) from profiles where is_super_admin) super_admins,
       (select count(*) from seller_profiles) sellers,
       (select count(*) from listings) listings;
```

## 2. Vercel environment variables (Production)

Set these in **Vercel → Project → Settings → Environment Variables**, then redeploy.
`.env.example` is the template.

| | Variable | Notes |
|---|---|---|
| ✅ | `NEXT_PUBLIC_SITE_URL` | Set to `https://store-src-dun.vercel.app` (verified 2026-12-04: sitemap and robots.txt use it). Must be the live URL, **not** localhost, or password-reset links and the sitemap break |
| ✅ | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | From Supabase → Project Settings → API |
| ✅ | `CRON_SECRET` | Required; the nightly sweep rejects requests without it. `openssl rand -hex 32` |
| ✅ | ~~`ADMIN_SESSION_SECRET`~~ | **Removed from the code 2026-12-06** with the interim admin cookie (ADR-009). It was never set in Vercel (checked 2026-12-06), so there is nothing to delete |
| ✅ | `NEXT_PUBLIC_DEFAULT_HALL_SLUG` | Not set in Vercel (checked 2026-12-06); the code defaults to `jean-nelson-aka-hall`, the pilot hall. Set it only when the pilot hall changes |
| ⚠️ | `ALERT_WEBHOOK_URL` | Discord/Slack webhook so errors reach you. **Not set as of 2026-12-04**; mark it Sensitive |
| ✅ | ~~`ADMIN_PORTAL_EMAIL` / `ADMIN_PORTAL_PASSWORD` / `DISABLE_INTERIM_ADMIN_LOGIN`~~ | Code removed 2026-12-06; not set in Vercel |
| ✅ | `NEXT_PUBLIC_ADMIN_WHATSAPP` | Support number for ad booking and "Message Admin" links. Set in Vercel (2026-12-07); the hard-coded fallback was removed the same day, so if it is ever unset, admin links open WhatsApp's contact picker. Demo/seed data use the unroutable `DEMO_WHATSAPP_NUMBER` (+233000000000) |
| ⚠️ | `SMTP_USER`, `SMTP_PASS` (+ optional `SMTP_FROM`) | **Needed for UG verification codes** (sellers who signed up with a personal email). Same Gmail as Supabase's custom SMTP; `SMTP_PASS` is a Gmail **app password**. Mark both Sensitive. Without them no seller can get the UG badge (the dashboard says "Verification emails aren't set up yet") |

## 3. Admin access & email (OD-07)

| | Item |
|---|---|
| ✅ | Super admin chosen by the founder and promoted on 2026-12-03 (only one is allowed by a unique index). It signs in at `/admin/login` with its Supabase password |
| ✅ | Password reset / change by **emailed one-time code**: "Forgot or change password?" on `/admin/login`, "Forgot password?" on `/seller/login` |
| ✅ | Hosted auth **site URL** set to `https://store-src-dun.vercel.app` (was `http://localhost:3000`, so email links pointed at localhost) and reset/verify redirect URLs allowed (2026-12-03, via `[remotes.production]` in `supabase/config.toml` + `supabase config push`) |
| ✅ | **Reset email template** pushed to production on 2026-12-04 (`npx supabase config push`) and tested end to end by the founder: subject `Your Campus Store password reset code`, body = `supabase/templates/recovery.html` with the code. To change it later, edit those files, then `config diff` and `config push` |
| ⚠️ | **Sign-up code email** (2026-12-07): `supabase/templates/confirmation.html` (code only) and the code-only `recovery.html` must be pushed: `npx supabase config diff` (check only the email templates change), then `npx supabase config push`. Until then, sign-up emails use Supabase's default "confirm your email" link email, which has no code |
| ⚠️ | **Email sending limit**: hosted Supabase caps auth emails per hour (sign-up and reset codes). Check Authentication → Rate Limits → "emails sent"; with Gmail SMTP (about 500/day) a value around 100/hour suits the pilot |
| ✅ | **Custom SMTP** set (Gmail, `smtp.gmail.com:465`, sender "Campus Store"). Gmail allows about 500 emails a day, enough for the pilot; move to Resend/Brevo if sign-ups grow |
| ✅ | Interim shared-password admin login and its session cookie are deleted from the code (2026-12-06). Admin sign-in is Supabase only |

To promote a different account later (privileged session only; the guard triggers block app users):
```sql
update public.profiles p set is_admin = true, is_super_admin = true
from auth.users u where p.id = u.id and lower(u.email) = '<email>';
```

## 4. Product & legal

| | Item |
|---|---|
| ✅ | Buyer disclaimer (OD-04) on listing pages and storefronts |
| ✅ | Pilot hall decided: Jean Nelson AKA Hall (OD-02) |
| 👤 | OD-01 brand/domain · OD-03 seller verification depth · OD-05 sold-out display · OD-06 bulk "selling today": still open in [ASSUMPTIONS_AND_OPEN_QUESTIONS.md](./ASSUMPTIONS_AND_OPEN_QUESTIONS.md) |

## 5. Go-live day

1. CI is green on `main` and Vercel has deployed that commit: `curl https://<site>/api/health` and compare `version` with `git rev-parse HEAD`.
2. An external uptime monitor (e.g. UptimeRobot, free) checks `/api/health` every 5 minutes.
3. Vercel → Crons shows `/api/cron/expire-listings` (daily, 00:00 UTC); trigger it once by hand and check the logs.
4. Vercel Web Analytics and Speed Insights are switched on in the dashboard.
5. Onboard the ~10 pilot sellers with [SELLER_ONBOARDING_GUIDE.md](./SELLER_ONBOARDING_GUIDE.md); approve each in `/admin/sellers`.
6. Once at least a few real listings are live, **delete the demo data** (§1), then post the link in hall groups.
7. Start the 14-day engagement audit ([IMPLEMENTATION_ROADMAP.md §3](./IMPLEMENTATION_ROADMAP.md)).
