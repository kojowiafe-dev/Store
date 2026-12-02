import React from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  Megaphone,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminShellSummary, isLiveAdminBackend } from '@/lib/admin-data';
import { getAdminDemoState, syncDemoAdCampaigns } from '@/lib/admin-demo-store';
import { purgeExpiredDeletedStorefronts } from '@/lib/cron-expiry';
import { computePurgeCountdown, formatAdminDateTime } from '@/lib/ad-lifecycle';
import { isFeaturedActive, PILOT_HALL } from '@/lib/constants';
import { AdminShell } from '@/components/admin/AdminShell';
import { ApproveSellerButton } from '@/components/admin/ApproveSellerButton';
import {
  DeleteStoreButton,
  ExportCsvButton,
  FeatureToggleButton,
  PurgeStoreNowButton,
  ReassignHallSelect,
  RestoreStoreButton,
  SellerApprovalToggleButton,
  UgVerifyToggleButton,
} from '@/components/admin/AdminActionControls';

export const dynamic = 'force-dynamic';

type SellerFilter = 'all' | 'pending' | 'approved' | 'suspended' | 'featured' | 'deleted';

interface AdminSellerRow {
  id: string;
  user_id?: string;
  hall_id: string;
  store_name: string;
  storefront_slug: string;
  storefront_image_url?: string | null;
  is_approved: boolean;
  ug_student_verified?: boolean;
  is_featured?: boolean;
  featured_until?: string | null;
  deleted_at?: string | null;
  scheduled_purge_at?: string | null;
  created_at: string;
  halls: { name: string } | null;
  profiles: { display_name: string; whatsapp_number: string } | null;
}

interface HallOption {
  id: string;
  name: string;
}

const VALID_FILTERS: SellerFilter[] = [
  'all',
  'pending',
  'approved',
  'suspended',
  'featured',
  'deleted',
];

export default async function AdminSellersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; hall?: string }>;
}) {
  const resolved = await searchParams;
  const searchQuery = resolved.q?.trim().toLowerCase() ?? '';
  const selectedHallId = resolved.hall?.trim() ?? '';
  const activeFilter: SellerFilter = VALID_FILTERS.includes(resolved.status as SellerFilter)
    ? (resolved.status as SellerFilter)
    : 'all';

  await purgeExpiredDeletedStorefronts();
  const shell = await getAdminShellSummary();

  let sellers: AdminSellerRow[] = [];
  let halls: HallOption[] = [{ id: PILOT_HALL.id, name: PILOT_HALL.name }];

  if (isLiveAdminBackend()) {
    try {
      const adminClient = createAdminClient();
      const [sellersQuery, hallsRes] = await Promise.all([
        adminClient
          .from('seller_profiles')
          .select(`
            id,
            user_id,
            hall_id,
            store_name,
            storefront_slug,
            storefront_image_url,
            is_approved,
            ug_student_verified,
            is_featured,
            featured_until,
            deleted_at,
            scheduled_purge_at,
            created_at,
            halls (name)
          `)
          .order('created_at', { ascending: false })
          .limit(120),
        adminClient.from('halls').select('id, name').order('name', { ascending: true }),
      ]);

      if (hallsRes.data && hallsRes.data.length > 0) {
        halls = hallsRes.data;
      }

      let rawSellers: Array<Omit<AdminSellerRow, 'profiles'> & { user_id: string }> = [];
      if (sellersQuery.error) {
        const legacyQuery = await adminClient
          .from('seller_profiles')
          .select(`
            id,
            user_id,
            hall_id,
            store_name,
            storefront_slug,
            storefront_image_url,
            is_approved,
            created_at,
            halls (name)
          `)
          .order('created_at', { ascending: false })
          .limit(120);
        rawSellers = (legacyQuery.data ?? []) as unknown as typeof rawSellers;
      } else {
        rawSellers = (sellersQuery.data ?? []) as unknown as typeof rawSellers;
      }

      const userIds = Array.from(
        new Set(rawSellers.map((s) => s.user_id).filter((id): id is string => Boolean(id)))
      );
      const profileMap = new Map<string, { display_name: string; whatsapp_number: string }>();
      if (userIds.length > 0) {
        const { data: profileRows } = await adminClient
          .from('profiles')
          .select('id, display_name, whatsapp_number')
          .in('id', userIds);
        for (const p of profileRows ?? []) {
          profileMap.set(p.id, {
            display_name: p.display_name,
            whatsapp_number: p.whatsapp_number,
          });
        }
      }

      sellers = rawSellers.map((s) => ({
        ...s,
        profiles: profileMap.get(s.user_id) ?? null,
      }));
    } catch {
      sellers = [];
    }
  } else {
    syncDemoAdCampaigns();
    const state = getAdminDemoState();
    halls = state.halls.map((h) => ({ id: h.id, name: h.name }));
    sellers = state.sellers.map((s) => ({
      id: s.id,
      hall_id: s.hall_id,
      store_name: s.store_name,
      storefront_slug: s.storefront_slug,
      storefront_image_url: null,
      is_approved: s.is_approved,
      ug_student_verified: s.ug_student_verified,
      is_featured: s.is_featured,
      featured_until: s.featured_until,
      deleted_at: s.deleted_at,
      scheduled_purge_at: s.scheduled_purge_at,
      created_at: s.created_at,
      halls: { name: s.hall_name },
      profiles: { display_name: s.display_name, whatsapp_number: s.whatsapp_number },
    }));
  }

  const activeSellers = sellers.filter((s) => !s.deleted_at);
  const deletedSellers = sellers.filter((s) => Boolean(s.deleted_at));
  const pendingSellers = activeSellers.filter((s) => !s.is_approved);
  const approvedSellers = activeSellers.filter((s) => s.is_approved);
  const featuredSellers = activeSellers.filter((s) =>
    isFeaturedActive(s.is_featured, s.featured_until)
  );

  const filteredDirectory = (activeFilter === 'deleted' ? deletedSellers : activeSellers)
    .filter((seller) => {
      const featured = isFeaturedActive(seller.is_featured, seller.featured_until);
      if (activeFilter === 'pending' && seller.is_approved) return false;
      if (activeFilter === 'approved' && !seller.is_approved) return false;
      if (activeFilter === 'suspended' && seller.is_approved) return false;
      if (activeFilter === 'featured' && !featured) return false;
      if (selectedHallId && seller.hall_id !== selectedHallId) return false;

      if (searchQuery) {
        const haystack = [
          seller.store_name,
          seller.storefront_slug,
          seller.profiles?.display_name ?? '',
          seller.halls?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(searchQuery);
      }
      return true;
    })
    .sort((a, b) => {
      if (activeFilter === 'deleted') {
        const aPurge = a.scheduled_purge_at ? new Date(a.scheduled_purge_at).getTime() : Infinity;
        const bPurge = b.scheduled_purge_at ? new Date(b.scheduled_purge_at).getTime() : Infinity;
        return aPurge - bPurge;
      }

      const getTier = (s: AdminSellerRow) => {
        if (!s.is_approved) return 0;
        if (isFeaturedActive(s.is_featured, s.featured_until)) return 1;
        return 2;
      };

      const tierDiff = getTier(a) - getTier(b);
      if (tierDiff !== 0) return tierDiff;
      return a.store_name.localeCompare(b.store_name);
    });

  const filterTabs: Array<{ key: SellerFilter; label: string }> = [
    { key: 'all', label: `All Active (${activeSellers.length})` },
    { key: 'pending', label: `Pending (${pendingSellers.length})` },
    { key: 'approved', label: `Approved (${approvedSellers.length})` },
    { key: 'featured', label: `Boosted (${featuredSellers.length})` },
    { key: 'deleted', label: `Deleted (${deletedSellers.length})` },
  ];

  const csvHeaders = [
    'Store Name',
    'Slug',
    'Hall',
    'Owner',
    'WhatsApp',
    'Approved',
    'UG Verified',
    'Featured',
    'Deleted At',
    'Scheduled Purge',
    'Joined',
  ];
  const csvRows = filteredDirectory.map((s) => [
    s.store_name,
    `/store/${s.storefront_slug}`,
    s.halls?.name ?? PILOT_HALL.name,
    s.profiles?.display_name ?? '',
    s.profiles?.whatsapp_number ?? '',
    s.is_approved ? 'Yes' : 'No',
    s.ug_student_verified ? 'Yes' : 'No',
    isFeaturedActive(s.is_featured, s.featured_until) ? 'Yes' : 'No',
    s.deleted_at ?? '',
    s.scheduled_purge_at ?? '',
    s.created_at,
  ]);

  return (
    <AdminShell
      active="sellers"
      pendingSellersCount={pendingSellers.length}
      activeAdsCount={shell.activeAdsCount}
      pendingReportsCount={shell.pendingReportsCount}
      adminTeamCount={shell.adminTeamCount}
      isLiveBackend={shell.isLiveBackend}
      isSuperAdmin={shell.isSuperAdmin}
      adminEmail={shell.adminEmail}
    >
      {/* Pending Approvals Queue */}
      {activeFilter !== 'deleted' && (
        <section className="surface-card p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-line">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-ink text-on-ink flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
                  Seller Approvals &amp; Directory
                </h1>
                <p className="text-xs text-ink-subtle font-normal">
                  Approve stores, move halls, record ads, or temporarily delete &amp; restore stores (10-day recovery bin).
                </p>
              </div>
            </div>
          </div>

          {pendingSellers.length === 0 ? (
            <div className="py-6 text-center text-ink-subtle rounded-2xl bg-canvas/60 border border-line">
              <Store className="w-7 h-7 mx-auto text-ink-subtle mb-1.5" strokeWidth={1.5} />
              <p className="text-xs sm:text-sm font-medium text-ink">
                No pending seller approvals
              </p>
              <p className="text-xs text-ink-subtle mt-0.5 font-normal">
                All queued student storefronts have been reviewed.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {pendingSellers.map((seller) => {
                const profile = seller.profiles;
                const hall = seller.halls;

                return (
                  <div
                    key={seller.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-ink truncate">
                          {seller.store_name}
                        </h3>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-900 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-400/15 px-2 py-0.5 rounded-full">
                          Pending Approval
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle font-normal">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {hall?.name ?? PILOT_HALL.name}
                        </span>
                        <span>&middot;</span>
                        <span>{profile?.display_name ?? 'Student'}</span>
                        <span>&middot;</span>
                        <span className="font-mono">{profile?.whatsapp_number ?? '+233...'}</span>
                      </div>
                    </div>

                    <ApproveSellerButton sellerId={seller.id} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Quick Trash Bin Notice when viewing active stores */}
      {activeFilter !== 'deleted' && deletedSellers.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-400/10 border border-amber-200/80 dark:border-amber-400/25 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
            <span>
              <strong>{deletedSellers.length}</strong> deleted storefront
              {deletedSellers.length === 1 ? '' : 's'} currently in the 10-day recovery bin.
            </span>
          </div>
          <Link
            href="/admin/sellers?status=deleted"
            className="font-semibold text-amber-950 dark:text-amber-300 underline hover:no-underline"
          >
            Inspect &amp; Restore &rarr;
          </Link>
        </div>
      )}

      {/* Searchable Hall Storefronts Directory / Recovery Bin */}
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-line">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-ink">
              {activeFilter === 'deleted'
                ? `Deleted Storefronts — 10-Day Recovery Bin (${filteredDirectory.length})`
                : `Hall Storefronts (${filteredDirectory.length})`}
            </h2>
            <p className="text-xs text-ink-subtle">
              {activeFilter === 'deleted'
                ? 'Sorted by earliest purge deadline. Restore any deleted store within 10 days or purge it early.'
                : 'Sorted with pending approvals and boosted stores first, then alphabetically.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ExportCsvButton
              filename="campus-store-sellers.csv"
              headers={csvHeaders}
              rows={csvRows}
              label="Export CSV"
            />
            <form method="GET" action="/admin/sellers" className="flex flex-wrap items-center gap-2">
              {activeFilter !== 'all' && (
                <input type="hidden" name="status" value={activeFilter} />
              )}
              {halls.length > 1 && (
                <select
                  name="hall"
                  defaultValue={selectedHallId}
                  aria-label="Filter by campus hall"
                  className="text-xs px-3 py-2 rounded-full border border-line-strong bg-canvas/60 focus:bg-surface focus:outline-none focus:border-ink text-ink max-w-[170px] cursor-pointer"
                >
                  <option value="">All Halls</option>
                  {halls.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              )}
              <div className="relative flex items-center">
                <Search className="absolute left-3 w-3.5 h-3.5 text-ink-subtle" />
                <input
                  type="search"
                  name="q"
                  defaultValue={resolved.q ?? ''}
                  placeholder="Search store or hall..."
                  className="text-xs pl-8 pr-3 py-2 rounded-full border border-line-strong bg-canvas/60 focus:bg-surface focus:outline-none focus:border-ink w-44 sm:w-52"
                />
              </div>
              <button
                type="submit"
                className="btn-primary px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer"
              >
                Find
              </button>
            </form>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar max-w-full">
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.key;
            const params = new URLSearchParams();
            if (tab.key !== 'all') params.set('status', tab.key);
            if (resolved.q) params.set('q', resolved.q);
            if (selectedHallId) params.set('hall', selectedHallId);
            const qs = params.toString();
            const href = qs ? `/admin/sellers?${qs}` : '/admin/sellers';
            return (
              <Link
                key={tab.key}
                href={href}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-ink text-on-ink border-ink'
                    : 'bg-canvas text-ink-muted border-line hover:text-ink'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {filteredDirectory.length === 0 ? (
          <p className="text-xs text-ink-subtle py-8 text-center">
            {activeFilter === 'deleted'
              ? 'The 10-day storefront recovery bin is empty.'
              : 'No storefronts match this search or filter.'}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredDirectory.map((seller) => {
              const featured = isFeaturedActive(seller.is_featured, seller.featured_until);
              const waPhone = (seller.profiles?.whatsapp_number ?? '').replace(/[^0-9]/g, '');
              const isDeleted = Boolean(seller.deleted_at);
              const countdown = isDeleted
                ? computePurgeCountdown(seller.scheduled_purge_at)
                : null;
              const monogram = seller.store_name.trim().charAt(0).toUpperCase() || 'S';

              return (
                <article
                  key={seller.id}
                  className={
                    isDeleted
                      ? 'rounded-2xl border border-rose-200/80 dark:border-rose-400/25 bg-rose-50/30 dark:bg-rose-400/10 p-4 sm:p-5'
                      : 'rounded-2xl border border-line bg-surface-raised hover:border-line-heavy transition-colors p-4 sm:p-5'
                  }
                >
                  {/* Top Zone: Storefront Identity & Docked Hall Picker */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-xl overflow-hidden border border-line shrink-0 flex items-center justify-center bg-ink text-on-ink font-display font-bold text-sm">
                        {seller.storefront_image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={seller.storefront_image_url}
                            alt={seller.store_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{monogram}</span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/store/${seller.storefront_slug}`}
                            target="_blank"
                            className="font-display text-sm sm:text-base font-bold text-ink hover:text-accent inline-flex items-center gap-1.5 min-w-0"
                          >
                            <span className="truncate">{seller.store_name}</span>
                            {!isDeleted && seller.is_approved && (
                              <BadgeCheck className="w-4 h-4 text-accent shrink-0" />
                            )}
                          </Link>

                          {isDeleted ? (
                            <>
                              <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-400/15 text-rose-800 dark:text-rose-300">
                                Deleted
                              </span>
                              {countdown && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300 px-2.5 py-0.5 rounded-full">
                                  <Clock className="w-3 h-3" />
                                  Auto-purge: {countdown.label}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              <span
                                className={`text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                                  seller.is_approved
                                    ? 'bg-emerald-50 dark:bg-emerald-400/10 text-accent'
                                    : 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300'
                                }`}
                              >
                                {seller.is_approved ? 'Approved' : 'Pending Approval'}
                              </span>
                              {seller.ug_student_verified && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-surface text-ink border border-line px-2 py-0.5 rounded-full">
                                  <GraduationCap className="w-3 h-3 text-accent" />
                                  UG Verified
                                </span>
                              )}
                              {featured && seller.featured_until && (
                                <span className="text-[11px] font-semibold bg-amber-50 dark:bg-amber-400/10 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-400/25 px-2 py-0.5 rounded-full">
                                  Boosted until {formatAdminDateTime(seller.featured_until)}
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                            <span>{seller.halls?.name ?? PILOT_HALL.name}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                            <span>{seller.profiles?.display_name ?? 'Student'}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono">
                            <Phone className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                            <span>{seller.profiles?.whatsapp_number ?? '+233...'}</span>
                          </span>
                          <Link
                            href={`/store/${seller.storefront_slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 font-mono text-ink-subtle hover:text-accent"
                          >
                            <span>/store/{seller.storefront_slug}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                          {isDeleted && seller.scheduled_purge_at && (
                            <span className="text-rose-700 dark:text-rose-300 font-medium">
                              Permanent delete: {formatAdminDateTime(seller.scheduled_purge_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!isDeleted && (
                      <div className="flex items-center gap-2 shrink-0 sm:pt-0.5">
                        <span className="text-[11px] font-medium text-ink-subtle whitespace-nowrap">
                          Hall
                        </span>
                        <ReassignHallSelect
                          sellerId={seller.id}
                          currentHallId={seller.hall_id}
                          halls={halls}
                        />
                      </div>
                    )}
                  </div>

                  {/* Bottom Zone: Separated Action Bar */}
                  <div className="mt-3.5 pt-3 border-t border-line/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    {isDeleted ? (
                      <>
                        <p className="text-xs text-ink-subtle">
                          Hidden from buyers &amp; listings paused until restored or automatically purged.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {shell.isSuperAdmin ? (
                            <>
                              <RestoreStoreButton
                                sellerId={seller.id}
                                storeName={seller.store_name}
                              />
                              <PurgeStoreNowButton
                                sellerId={seller.id}
                                storeName={seller.store_name}
                              />
                            </>
                          ) : (
                            <span className="text-xs text-ink-subtle italic">
                              Super Admin required to restore or purge
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <UgVerifyToggleButton
                            sellerId={seller.id}
                            ugVerified={Boolean(seller.ug_student_verified)}
                          />
                          <Link
                            href={`/admin/ads?seller=${seller.id}`}
                            className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-ink transition-colors"
                          >
                            <Megaphone className="w-3 h-3 text-accent" />
                            <span>Record Ad</span>
                          </Link>
                          {seller.is_approved && (
                            <FeatureToggleButton
                              targetType="storefront"
                              targetId={seller.id}
                              isFeatured={featured}
                              durationDays={7}
                            />
                          )}
                          {waPhone && (
                            <a
                              href={`https://wa.me/${waPhone}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-green inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>Chat</span>
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                          <SellerApprovalToggleButton
                            sellerId={seller.id}
                            isApproved={seller.is_approved}
                          />
                          {shell.isSuperAdmin && (
                            <DeleteStoreButton
                              sellerId={seller.id}
                              storeName={seller.store_name}
                            />
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
