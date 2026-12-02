import React from 'react';
import Link from 'next/link';
import { Flag, CheckCircle2, History } from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary, isLiveAdminBackend } from '@/lib/admin-data';
import { getAdminDemoState } from '@/lib/admin-demo-store';
import { AdminShell } from '@/components/admin/AdminShell';
import { DismissReportButton } from '@/components/admin/AdminActionControls';
import { TakedownButton } from '@/components/admin/TakedownButton';

export const dynamic = 'force-dynamic';

interface ReportRow {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  reviewed_at: string | null;
  listings: {
    id: string;
    title: string;
    slug: string;
    availability_status: string;
  } | null;
}

export default async function AdminReportsPage() {
  const shell = await getAdminShellSummary();
  let pendingReports: ReportRow[] = [];
  let resolvedReports: ReportRow[] = [];

  if (isLiveAdminBackend()) {
    try {
      const adminClient = createAdminClient();
      const [pendingRes, resolvedRes] = await Promise.all([
        adminClient
          .from('reports')
          .select(`
            id,
            reason,
            details,
            status,
            created_at,
            reviewed_at,
            listings (
              id,
              title,
              slug,
              availability_status
            )
          `)
          .eq('status', 'pending')
          .order('created_at', { ascending: false }),
        adminClient
          .from('reports')
          .select(`
            id,
            reason,
            details,
            status,
            created_at,
            reviewed_at,
            listings (
              id,
              title,
              slug,
              availability_status
            )
          `)
          .in('status', ['actioned', 'dismissed', 'reviewed'])
          .order('reviewed_at', { ascending: false })
          .limit(10),
      ]);

      pendingReports = (pendingRes.data ?? []) as unknown as ReportRow[];
      resolvedReports = (resolvedRes.data ?? []) as unknown as ReportRow[];
    } catch {
      pendingReports = [];
      resolvedReports = [];
    }
  } else {
    const state = getAdminDemoState();
    pendingReports = state.reports
      .filter((r) => r.status === 'pending')
      .map((r) => ({
        id: r.id,
        reason: r.reason,
        details: r.details,
        status: r.status,
        created_at: r.created_at,
        reviewed_at: r.reviewed_at,
        listings: {
          id: r.listing_id,
          title: r.listing_title,
          slug: r.listing_slug,
          availability_status: r.listing_status,
        },
      }));
    resolvedReports = state.reports
      .filter((r) => r.status !== 'pending')
      .map((r) => ({
        id: r.id,
        reason: r.reason,
        details: r.details,
        status: r.status,
        created_at: r.created_at,
        reviewed_at: r.reviewed_at,
        listings: {
          id: r.listing_id,
          title: r.listing_title,
          slug: r.listing_slug,
          availability_status: r.listing_status,
        },
      }));
  }

  return (
    <AdminShell
      active="reports"
      pendingSellersCount={shell.pendingSellersCount}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={pendingReports.length}
      adminTeamCount={shell.adminTeamCount}
      isLiveBackend={shell.isLiveBackend}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      {/* Pending Reports Queue */}
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-line">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-ink text-on-ink flex items-center justify-center shrink-0">
              <Flag className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
                Buyer Reports
              </h1>
              <p className="text-xs text-ink-subtle font-normal">
                Pending Community Reports ({pendingReports.length})
              </p>
            </div>
          </div>
        </div>

        {pendingReports.length === 0 ? (
          <div className="py-10 text-center text-ink-subtle">
            <CheckCircle2 className="w-9 h-9 mx-auto text-accent mb-2" strokeWidth={1.5} />
            <p className="text-xs sm:text-sm font-medium text-ink">No pending reports</p>
            <p className="text-xs text-ink-subtle mt-0.5 font-normal">
              The community report queue is clean.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {pendingReports.map((report) => {
              const listing = report.listings;

              return (
                <div
                  key={report.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {listing ? (
                        <Link
                          href={`/listings/${listing.slug}`}
                          target="_blank"
                          className="font-semibold text-sm text-ink hover:text-accent truncate"
                        >
                          {listing.title}
                        </Link>
                      ) : (
                        <span className="font-semibold text-sm text-ink">Listing</span>
                      )}
                      <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-400/10 px-2.5 py-0.5 rounded-full uppercase">
                        {report.reason.replace('_', ' ')}
                      </span>
                    </div>

                    {report.details && (
                      <p className="text-xs text-ink-muted italic leading-relaxed font-normal">
                        &ldquo;{report.details}&rdquo;
                      </p>
                    )}

                    <p className="text-[11px] text-ink-subtle">
                      Reported {new Date(report.created_at).toLocaleDateString('en-GH')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <DismissReportButton reportId={report.id} />
                    {listing && (
                      <TakedownButton listingId={listing.id} reason={report.reason} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Resolved Audit History */}
      {resolvedReports.length > 0 && (
        <section className="surface-card p-5 sm:p-7 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-line">
            <History className="w-4 h-4 text-ink-subtle" />
            <h2 className="font-display text-sm sm:text-base font-bold text-ink">
              Recently Resolved ({resolvedReports.length})
            </h2>
          </div>

          <div className="divide-y divide-line">
            {resolvedReports.map((report) => (
              <div
                key={report.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium text-ink truncate">
                    {report.listings?.title ?? 'Removed listing'}
                  </p>
                  <p className="text-[11px] text-ink-subtle">
                    Reason: {report.reason.replace('_', ' ')}
                    {report.reviewed_at
                      ? ` · Reviewed ${new Date(report.reviewed_at).toLocaleDateString('en-GH')}`
                      : ''}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full ${
                    report.status === 'actioned'
                      ? 'bg-rose-50 dark:bg-rose-400/10 text-rose-700 dark:text-rose-300'
                      : 'bg-canvas text-ink-muted border border-line'
                  }`}
                >
                  {report.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </AdminShell>
  );
}
