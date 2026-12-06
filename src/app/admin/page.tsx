import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Megaphone,
  MessageCircle,
  Store,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary } from '@/lib/admin-data';
import {
  purgeExpiredDeletedStorefronts,
  syncAdCampaignStatuses,
} from '@/lib/cron-expiry';
import { buildStaleSellerQueue, type QueueListingRow } from '@/lib/admin-queue';
import { getEffectiveAvailabilityStatus } from '@/lib/listing-availability';
import { getSiteUrl, PILOT_HALL } from '@/lib/constants';
import { isAdsEnabled } from '@/lib/platform-settings';
import { formatRelativeDate } from '@/lib/utils';
import { buildSellerNudgeWhatsAppUrl } from '@/lib/whatsapp';
import { AdminPageHeader, AdminShell } from '@/components/admin/AdminShell';
import { AdminAdsToggle } from '@/components/admin/AdminAdsToggle';
import { ApproveSellerButton } from '@/components/admin/ApproveSellerButton';
import { RunExpirySweepButton } from '@/components/admin/AdminActionControls';
import type { ReportReason } from '@/types/database.types';

export const dynamic = 'force-dynamic';

const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  spam: 'Spam',
  misleading: 'Misleading',
  inappropriate: 'Inappropriate',
  already_sold: 'Already sold',
  wrong_price: 'Wrong price',
  prohibited_item: 'Prohibited item',
  other: 'Other',
};

interface PendingSellerRow {
  id: string;
  store_name: string;
  created_at: string;
  halls: { name: string } | null;
}

interface OpenReportRow {
  id: string;
  reason: ReportReason;
  created_at: string;
  listings: { title: string; slug: string } | null;
}

interface NudgeRow {
  sellerId: string;
  storeName: string;
  storefrontSlug: string;
  needsConfirmation: string[];
  expired: string[];
  nudgeUrl: string | null;
}

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const resolvedSearch = await searchParams;
  await Promise.all([syncAdCampaignStatuses(), purgeExpiredDeletedStorefronts()]);
  const [shell, adsEnabled] = await Promise.all([getAdminShellSummary(), isAdsEnabled()]);

  const nowMs = Date.now();
  let pendingSellers: PendingSellerRow[] = [];
  let openReports: OpenReportRow[] = [];
  let nudges: NudgeRow[] = [];
  let liveCount = 0;
  let needsConfirmCount = 0;
  let approvedSellersCount = 0;
  let tapsLast7Days = 0;
  let activeHallsCount = 0;
  let adRevenueGhs = 0;
  let loadFailed = false;

  try {
    const admin = createAdminClient();
    const sevenDaysAgo = new Date(nowMs - 7 * 86_400_000).toISOString();

    const [pendingRes, reportsRes, listingsRes, approvedRes, tapsRes, hallsRes, revenueRes] =
      await Promise.all([
        admin
          .from('seller_profiles')
          .select('id, store_name, created_at, halls(name)')
          .eq('is_approved', false)
          .is('deleted_at', null)
          .order('created_at', { ascending: true })
          .limit(5),
        admin
          .from('reports')
          .select('id, reason, created_at, listings(title, slug)')
          .eq('status', 'pending')
          .order('created_at', { ascending: false })
          .limit(5),
        // Small at pilot scale; statuses are derived from the timestamps below.
        admin
          .from('listings')
          .select('id, title, seller_id, availability_status, confirm_before, expires_at')
          .is('deleted_at', null)
          .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION', 'EXPIRED'])
          .limit(2000),
        admin
          .from('seller_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('is_approved', true)
          .is('deleted_at', null),
        admin
          .from('listing_events')
          .select('id', { count: 'exact', head: true })
          .eq('event_type', 'contact_tapped')
          .gte('created_at', sevenDaysAgo),
        admin.from('halls').select('id', { count: 'exact', head: true }).eq('is_active', true),
        adsEnabled
          ? admin.from('ad_campaigns').select('amount_ghs, status')
          : Promise.resolve({ data: [] as Array<{ amount_ghs: number; status: string }> }),
      ]);

    pendingSellers = (pendingRes.data ?? []) as unknown as PendingSellerRow[];
    openReports = (reportsRes.data ?? []) as unknown as OpenReportRow[];
    approvedSellersCount = approvedRes.count ?? 0;
    tapsLast7Days = tapsRes.count ?? 0;
    activeHallsCount = hallsRes.count ?? 0;
    adRevenueGhs = (revenueRes.data ?? [])
      .filter((r) => r.status !== 'reverted')
      .reduce((sum, r) => sum + Number(r.amount_ghs || 0), 0);

    const listingRows = (listingsRes.data ?? []) as unknown as QueueListingRow[];
    for (const row of listingRows) {
      const status = getEffectiveAvailabilityStatus(
        row.availability_status,
        row.confirm_before,
        row.expires_at,
        nowMs
      );
      if (status === 'AVAILABLE' || status === 'NEEDS_CONFIRMATION') liveCount += 1;
      if (status === 'NEEDS_CONFIRMATION') needsConfirmCount += 1;
    }

    const queue = buildStaleSellerQueue(listingRows, nowMs).slice(0, 8);
    if (queue.length > 0) {
      const { data: sellerRows } = await admin
        .from('seller_profiles')
        .select('id, store_name, storefront_slug, user_id')
        .in('id', queue.map((q) => q.sellerId));
      const sellers = sellerRows ?? [];
      const { data: profileRows } = await admin
        .from('profiles')
        .select('id, whatsapp_number')
        .in('id', sellers.map((s) => s.user_id));
      const phoneByUser = new Map((profileRows ?? []).map((p) => [p.id, p.whatsapp_number]));
      const sellerById = new Map(sellers.map((s) => [s.id, s]));
      const siteUrl = getSiteUrl();

      nudges = queue.flatMap((q) => {
        const seller = sellerById.get(q.sellerId);
        if (!seller) return [];
        const phone = phoneByUser.get(seller.user_id);
        return [
          {
            sellerId: q.sellerId,
            storeName: seller.store_name,
            storefrontSlug: seller.storefront_slug,
            needsConfirmation: q.needsConfirmation,
            expired: q.expired,
            nudgeUrl: phone
              ? buildSellerNudgeWhatsAppUrl({
                  whatsappNumber: phone,
                  storeName: seller.store_name,
                  needsConfirmation: q.needsConfirmation,
                  expired: q.expired,
                  siteUrl,
                })
              : null,
          },
        ];
      });
    }

    loadFailed = [pendingRes, reportsRes, listingsRes].some((r) => r.error);
    if (loadFailed) {
      console.error('[admin-overview] query failed', {
        pending: pendingRes.error,
        reports: reportsRes.error,
        listings: listingsRes.error,
      });
    }
  } catch (err) {
    console.error('[admin-overview] failed to load', err);
    loadFailed = true;
  }

  const queueIsEmpty =
    pendingSellers.length === 0 && openReports.length === 0 && nudges.length === 0;

  const stats = [
    {
      label: 'Live listings',
      value: liveCount,
      hint: needsConfirmCount > 0 ? `${needsConfirmCount} need confirming` : 'All confirmed',
      href: '/admin/listings',
    },
    {
      label: 'Approved stores',
      value: approvedSellersCount,
      hint: shell.pendingSellersCount > 0 ? `${shell.pendingSellersCount} waiting for approval` : 'No one waiting',
      href: '/admin/sellers',
    },
    {
      label: 'WhatsApp taps',
      value: tapsLast7Days,
      hint: 'Last 7 days',
      href: '/admin/activity',
    },
    {
      label: 'Open reports',
      value: shell.pendingReportsCount,
      hint: shell.pendingReportsCount > 0 ? 'Needs review' : 'Queue clear',
      href: '/admin/reports',
      alert: shell.pendingReportsCount > 0,
    },
  ];

  return (
    <AdminShell
      active="overview"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      {resolvedSearch.error === 'super_admin_required' && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 text-sm text-amber-900 dark:text-amber-300">
          That page is for super admins only.
        </div>
      )}

      <AdminPageHeader
        title="Overview"
        description={`${PILOT_HALL.name} pilot · ${activeHallsCount} active ${activeHallsCount === 1 ? 'hall' : 'halls'}`}
        actions={<RunExpirySweepButton />}
      />

      {loadFailed && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-400/10 border border-rose-200 dark:border-rose-400/25 text-sm text-rose-800 dark:text-rose-300">
          Some data could not be loaded. Numbers below may be incomplete; check the server logs for{' '}
          <code className="font-mono">[admin-overview]</code>.
        </div>
      )}

      {/* Pilot numbers */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="surface-card px-4 py-3.5 hover:border-ink/25 transition-colors"
          >
            <dt className="text-sm text-ink-muted">{stat.label}</dt>
            <dd
              className={`font-display text-3xl font-bold tabular-nums mt-0.5 ${
                stat.alert ? 'text-rose-600 dark:text-rose-400' : 'text-ink'
              }`}
            >
              {stat.value}
            </dd>
            <dd className="text-xs text-ink-subtle mt-0.5">{stat.hint}</dd>
          </Link>
        ))}
      </dl>

      {/* Action queue */}
      <section aria-labelledby="queue-heading" className="surface-card overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h2 id="queue-heading" className="font-display text-base font-bold text-ink">
            Needs your attention
          </h2>
          <p className="text-sm text-ink-muted">Work through these top to bottom.</p>
        </div>

        {queueIsEmpty ? (
          <div className="px-5 py-10 text-center">
            <CheckCircle2 className="w-8 h-8 mx-auto text-accent mb-2" strokeWidth={1.6} />
            <p className="text-sm font-medium text-ink">All clear</p>
            <p className="text-sm text-ink-muted">
              No sellers waiting, no open reports, and every listing is confirmed.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {pendingSellers.length > 0 && (
              <QueueGroup
                icon={Store}
                title="Sellers waiting for approval"
                count={shell.pendingSellersCount}
                href="/admin/sellers"
                linkLabel="All sellers"
              >
                {pendingSellers.map((seller) => (
                  <li key={seller.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{seller.store_name}</p>
                      <p className="text-xs text-ink-subtle">
                        {seller.halls?.name ?? 'No hall'} · applied {formatRelativeDate(seller.created_at, nowMs)}
                      </p>
                    </div>
                    <ApproveSellerButton sellerId={seller.id} />
                  </li>
                ))}
              </QueueGroup>
            )}

            {openReports.length > 0 && (
              <QueueGroup
                icon={Flag}
                title="Buyer reports to review"
                count={shell.pendingReportsCount}
                href="/admin/reports"
                linkLabel="Review reports"
                tone="rose"
              >
                {openReports.map((report) => (
                  <li key={report.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        {report.listings?.title ?? 'Deleted listing'}
                      </p>
                      <p className="text-xs text-ink-subtle">
                        {REPORT_REASON_LABEL[report.reason] ?? report.reason} · {formatRelativeDate(report.created_at, nowMs)}
                      </p>
                    </div>
                    {report.listings && (
                      <Link
                        href={`/listings/${report.listings.slug}`}
                        target="_blank"
                        className="text-xs font-medium text-ink-muted hover:text-ink shrink-0"
                      >
                        View listing
                      </Link>
                    )}
                  </li>
                ))}
              </QueueGroup>
            )}

            {nudges.length > 0 && (
              <QueueGroup
                icon={Clock}
                title="Sellers with stale listings"
                count={nudges.length}
                href="/admin/listings?status=NEEDS_CONFIRMATION"
                linkLabel="See listings"
                tone="amber"
                description="Send a reminder on WhatsApp. The message lists their items and links to the dashboard."
              >
                {nudges.map((n) => (
                  <li key={n.sellerId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{n.storeName}</p>
                      <p className="text-xs text-ink-subtle">
                        {[
                          n.needsConfirmation.length > 0 && `${n.needsConfirmation.length} need confirming`,
                          n.expired.length > 0 && `${n.expired.length} expired this week`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    {n.nudgeUrl ? (
                      <a
                        href={n.nudgeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-green inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Nudge on WhatsApp</span>
                      </a>
                    ) : (
                      <span className="text-xs text-ink-subtle shrink-0">No WhatsApp number</span>
                    )}
                  </li>
                ))}
              </QueueGroup>
            )}
          </div>
        )}
      </section>

      {/* Ads: the switch always, the numbers only when ads are on */}
      <section aria-label="Advertising" className="space-y-3">
        <AdminAdsToggle initialEnabled={adsEnabled} />
        {adsEnabled && (
          <Link
            href="/admin/ads"
            className="surface-card px-5 py-4 flex items-center justify-between gap-3 hover:border-ink/25 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Megaphone className="w-5 h-5 text-accent" />
              <div>
                <p className="text-sm font-medium text-ink">
                  GH₵{adRevenueGhs.toFixed(0)} ad revenue · {shell.activeAdsCount} running
                </p>
                <p className="text-xs text-ink-subtle">Record payments, boosts and banner campaigns</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-ink-subtle" />
          </Link>
        )}
      </section>
    </AdminShell>
  );
}

function QueueGroup({
  icon: Icon,
  title,
  count,
  href,
  linkLabel,
  description,
  tone = 'default',
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  count: number;
  href: string;
  linkLabel: string;
  description?: string;
  tone?: 'default' | 'rose' | 'amber';
  children: React.ReactNode;
}) {
  const toneClass =
    tone === 'rose'
      ? 'bg-rose-100 dark:bg-rose-400/15 text-rose-700 dark:text-rose-300'
      : tone === 'amber'
        ? 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300'
        : 'bg-surface-muted text-ink';
  return (
    <div className="px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Icon className="w-4 h-4 text-ink-muted" />
          <span>{title}</span>
          <span className={`inline-flex min-w-[22px] h-5 px-1.5 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${toneClass}`}>
            {count}
          </span>
        </h3>
        <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink shrink-0">
          <span>{linkLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      {description && <p className="text-xs text-ink-subtle mt-1">{description}</p>}
      <ul className="mt-1">{children}</ul>
    </div>
  );
}
