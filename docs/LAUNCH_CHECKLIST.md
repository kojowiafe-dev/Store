# Pilot Launch Checklist (Milestone 6)

Audit run on **2026-12-03** against production (Supabase project `rayaazhrgewxqbtsudsk`)
and the repo. Tick items off as you go and re-run the checks before inviting sellers.

Legend: ✅ done · ⚠️ needs action · 👤 founder decision

---

## 1. Database

| | Item | How to check |
|---|---|---|
| ✅ | All migrations applied; local and remote history match | `npx supabase migration list --remote`: same version on both sides |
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
| ⚠️ | `NEXT_PUBLIC_SITE_URL` | Must be the live `https://…vercel.app` (or custom) URL, **not** localhost, or password-reset links and the sitemap break |
| ⚠️ | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | From Supabase → Project Settings → API |
| ⚠️ | `CRON_SECRET` | Required; the nightly sweep rejects requests without it. `openssl rand -hex 32` |
| ⚠️ | `ADMIN_SESSION_SECRET` | Required in production; the app throws without it. `openssl rand -hex 32` |
| ⚠️ | `NEXT_PUBLIC_DEFAULT_HALL_SLUG` | `jean-nelson-aka-hall` (pilot hall) |
| ⚠️ | `ALERT_WEBHOOK_URL` | Discord/Slack webhook so errors reach you |
| ⚠️ | `ADMIN_PORTAL_PASSWORD` **or** `DISABLE_INTERIM_ADMIN_LOGIN=true` | Production refuses the default password. Disable once §3 is done |
| ⚠️ | `NEXT_PUBLIC_ADMIN_WHATSAPP` | Optional support number; leave empty to hide |

## 3. Admin access & email (OD-07)

| | Item |
|---|---|
| ✅ | Super admin chosen by the founder and promoted on 2026-12-03 (only one is allowed by a unique index). It signs in at `/admin/login` with its Supabase password |
| ✅ | Password reset / change by **emailed one-time code**: "Forgot or change password?" on `/admin/login`, "Forgot password?" on `/seller/login` |
| ✅ | Hosted auth **site URL** set to `https://store-src-dun.vercel.app` (was `http://localhost:3000`, so email links pointed at localhost) and reset/verify redirect URLs allowed (2026-12-03, via `[remotes.production]` in `supabase/config.toml` + `supabase config push`) |
| ⚠️ | **Reset email template:** blocked until custom SMTP exists (Supabase refuses custom templates on the free tier's default sender). Then run `npx supabase config diff` (expect only `auth.email.template.recovery`) and `npx supabase config push`. Manual alternative: Supabase dashboard → Authentication → Emails → *Reset Password*. Subject `Your Campus Store password reset code`, body = `supabase/templates/recovery.html`. Without it the email only has a link, and no code |
| ⚠️ | **Set up custom SMTP** (Authentication → Emails → SMTP Settings, e.g. Resend or Brevo free tier). Supabase's built-in sender only delivers to the project's team members and a few emails per hour, so seller sign-up confirmations and reset codes **won't reach real users** without it |
| ⚠️ | After signing in as super admin once, set `DISABLE_INTERIM_ADMIN_LOGIN=true` in Vercel and redeploy |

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
