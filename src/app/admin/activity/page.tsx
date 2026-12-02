import React from 'react';
import Link from 'next/link';
import { Activity, Clock } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary, isLiveAdminBackend } from '@/lib/admin-data';
import { getAdminDemoState } from '@/lib/admin-demo-store';
import { formatAdminDateTime } from '@/lib/ad-lifecycle';
import { AdminShell } from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

type ActivityCategory = 'all' | 'moderation' | 'listings' | 'ads' | 'stores' | 'system';

interface TimelineEntry {
  id: string;
  category: Exclude<ActivityCategory, 'all'>;
  eventType: string;
  summary: string;
  actor: string;
  href?: string;
  createdAt: string;
}

const VALID_TABS: ActivityCategory[] = [
  'all',
  'moderation',
  'listings',
  'ads',
  'stores',
  'system',
];

function classifyListingEvent(eventType: string): TimelineEntry['category'] {
  if (eventType === 'reported' || eventType === 'removed') {
    return 'moderation';
  }
  return 'listings';
}

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const resolved = await searchParams;
  const activeType: ActivityCategory = VALID_TABS.includes(resolved.type as ActivityCategory)
    ? (resolved.type as ActivityCategory)
    : 'all';

  const shell = await getAdminShellSummary();
  let entries: TimelineEntry[] = [];

  if (isLiveAdminBackend()) {
    try {
      const admin = createAdminClient();
      const [eventsRes, sellersRes, adsRes] = await Promise.all([
        admin
          .from('listing_events')
          .select('id, event_type, created_at, listings(title, slug)')
          .order('created_at', { ascending: false })
          .limit(30),
        admin
          .from('seller_profiles')
          .select('id, store_name, storefront_slug, is_approved, created_at')
          .order('created_at', { ascending: false })
          .limit(15),
        admin
          .from('ad_campaigns')
          .select(
            'id, package_name, amount_ghs, status, created_at, seller_profiles(store_name, storefront_slug)'
          )
          .order('created_at', { ascending: false })
          .limit(15),
      ]);

      const rawEvents = (eventsRes.data ?? []) as unknown as Array<{
        id: string;
        event_type: string;
        created_at: string;
        listings: { title: string; slug: string } | null;
      }>;

      for (const ev of rawEvents) {
        entries.push({
          id: `ev-${ev.id}`,
          category: classifyListingEvent(ev.event_type),
          eventType: ev.event_type.replaceAll('_', ' '),
          summary: `${ev.event_type.replaceAll('_', ' ')}: ${ev.listings?.title ?? 'Listing'}`,
          actor: 'Marketplace',
          href: ev.listings?.slug ? `/listings/${ev.listings.slug}` : undefined,
          createdAt: ev.created_at,
        });
      }

      for (const s of sellersRes.data ?? []) {
        entries.push({
          id: `store-${s.id}`,
          category: 'stores',
          eventType: s.is_approved ? 'storefront approved' : 'storefront pending',
          summary: `Storefront "${s.store_name}" (${s.is_approved ? 'approved' : 'pending approval'})`,
          actor: s.store_name,
          href: `/store/${s.storefront_slug}`,
          createdAt: s.created_at,
        });
      }

      if (!adsRes.error && adsRes.data) {
        const rawAds = adsRes.data as unknown as Array<{
          id: string;
          package_name: string;
          amount_ghs: number;
          status: string;
          created_at: string;
          seller_profiles: { store_name: string; storefront_slug: string } | null;
        }>;

        for (const ad of rawAds) {
          entries.push({
            id: `ad-${ad.id}`,
            category: 'ads',
            eventType: `ad ${ad.status}`,
            summary: `${ad.package_name} (GH₵${Number(ad.amount_ghs || 0).toFixed(0)}) for ${
              ad.seller_profiles?.store_name ?? 'Storefront'
            }`,
            actor: 'Admin Billing',
            href: '/admin/ads',
            createdAt: ad.created_at,
          });
        }
      }

      entries.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      entries = entries.slice(0, 60);
    } catch {
      entries = [];
    }
  } else {
    const state = getAdminDemoState();
    entries = state.activities.map((a) => ({
      id: a.id,
      category: a.category,
      eventType: a.event_type.replaceAll('_', ' '),
      summary: a.summary,
      actor: a.actor,
      createdAt: a.created_at,
    }));
  }

  const filtered =
    activeType === 'all' ? entries : entries.filter((e) => e.category === activeType);

  const tabs: Array<{ key: ActivityCategory; label: string }> = [
    { key: 'all', label: `All (${entries.length})` },
    { key: 'stores', label: 'Stores' },
    { key: 'ads', label: 'Ads' },
    { key: 'listings', label: 'Listings' },
    { key: 'moderation', label: 'Moderation' },
    { key: 'system', label: 'System' },
  ];

  const badgeTone = (category: TimelineEntry['category']) => {
    switch (category) {
      case 'moderation':
        return 'bg-rose-50 dark:bg-rose-400/10 text-rose-700 dark:text-rose-300';
      case 'ads':
        return 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300';
      case 'stores':
        return 'bg-emerald-50 dark:bg-emerald-400/10 text-accent';
      default:
        return 'bg-canvas text-ink-muted border border-line';
    }
  };

  return (
    <AdminShell
      active="activity"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isLiveBackend={shell.isLiveBackend}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      <section className="surface-card p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-line">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-ink text-on-ink flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
                Marketplace Activity &amp; Audit Log
              </h1>
              <p className="text-xs text-ink-subtle">
                Chronological feed of store registrations, paid ads, listing events, and moderation actions.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar max-w-full">
          {tabs.map((tab) => {
            const active = activeType === tab.key;
            const href =
              tab.key === 'all' ? '/admin/activity' : `/admin/activity?type=${tab.key}`;
            return (
              <Link
                key={tab.key}
                href={href}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-ink text-on-ink border-ink'
                    : 'bg-canvas text-ink-muted border-line hover:text-ink'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <p className="text-xs text-ink-subtle py-8 text-center">
            No activity recorded yet in this category.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${badgeTone(
                        item.category
                      )}`}
                    >
                      {item.eventType}
                    </span>
                    <span className="text-xs font-medium text-ink">
                      {item.summary}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-subtle inline-flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    <span>{formatAdminDateTime(item.createdAt)}</span>
                    <span>&middot;</span>
                    <span>{item.actor}</span>
                  </p>
                </div>

                {item.href && (
                  <Link
                    href={item.href}
                    target={item.href.startsWith('/admin') ? undefined : '_blank'}
                    className="text-xs font-semibold text-accent hover:underline shrink-0"
                  >
                    Inspect &rarr;
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
