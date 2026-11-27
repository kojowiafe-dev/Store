import React from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Clock,
  GraduationCap,
  MapPin,
  Megaphone,
  MessageCircle,
  Search,
  ShieldCheck,
  Store,
  Trash2,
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
  hall_id: string;
  store_name: string;
  storefront_slug: string;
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
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const resolved = await searchParams;
  const searchQuery = resolved.q?.trim().toLowerCase() ?? '';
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
            hall_id,
            store_name,
            storefront_slug,
            is_approved,
            ug_student_verified,
            is_featured,
            featured_until,
            deleted_at,
            scheduled_purge_at,
            created_at,
            halls (name),
            profiles:user_id (display_name, whatsapp_number)
          `)
          .order('created_at', { ascending: false })
          .limit(120),
        adminClient.from('halls').select('id, name').order('name', { ascending: true }),
      ]);

      if (hallsRes.data && hallsRes.data.length > 0) {
        halls = hallsRes.data;
      }

      if (sellersQuery.error) {
        const legacyQuery = await adminClient
          .from('seller_profiles')
          .select(`
            id,
            hall_id,
            store_name,
            storefront_slug,
            is_approved,
            created_at,
            halls (name),
            profiles:user_id (display_name, whatsapp_number)
          `)
          .order('created_at', { ascending: false })
          .limit(120);
        sellers = (legacyQuery.data ?? []) as unknown as AdminSellerRow[];
      } else {
        sellers = (sellersQuery.data ?? []) as unknown as AdminSellerRow[];
      }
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

  const filteredDirectory = (activeFilter === 'deleted' ? deletedSellers : activeSellers).filter(
    (seller) => {
      const featured = isFeaturedActive(seller.is_featured, seller.featured_until);
      if (activeFilter === 'pending' && seller.is_approved) return false;
      if (activeFilter === 'approved' && !seller.is_approved) return false;
      if (activeFilter === 'suspended' && seller.is_approved) return false;
      if (activeFilter === 'featured' && !featured) return false;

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
    }
  );

  const filterTabs: Array<{ key: SellerFilter; label: string }> = [
    { key: 'all', label: `Active (${activeSellers.length})` },
    { key: 'pending', label: `Pending (${pendingSellers.length})` },
    { key: 'approved', label: 'Approved' },
    { key: 'featured', label: 'Featured' },
    { key: 'suspended', label: 'Suspended' },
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
          <div className="flex items-center justify-between pb-3.5 border-b border-[#E7E3DA]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#141413] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#141413]">
                  Seller Approvals &amp; Directory
                </h1>
                <p className="text-xs text-[#8A847A] font-normal">
                  Approve stores, move halls, record ads, or temporarily delete &amp; restore stores (10-day recovery bin).
                </p>
              </div>
            </div>
          </div>

          {pendingSellers.length === 0 ? (
            <div className="py-6 text-center text-[#8A847A] rounded-2xl bg-[#F6F4EF]/60 border border-[#E7E3DA]">
              <Store className="w-7 h-7 mx-auto text-[#8A847A] mb-1.5" strokeWidth={1.5} />
              <p className="text-xs sm:text-sm font-medium text-[#141413]">
                No pending seller approvals
              </p>
              <p className="text-xs text-[#8A847A] mt-0.5 font-normal">
                All queued student storefronts have been reviewed.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E7E3DA]">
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
                        <h3 className="text-sm font-semibold text-[#141413] truncate">
                          {seller.store_name}
                        </h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-900 bg-amber-100/80 px-2 py-0.5 rounded-full">
                          Pending Approval
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A847A] font-normal">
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
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>{deletedSellers.length}</strong> deleted storefront
              {deletedSellers.length === 1 ? '' : 's'} currently in the 10-day recovery bin.
            </span>
          </div>
          <Link
            href="/admin/sellers?status=deleted"
            className="font-semibold text-amber-950 underline hover:no-underline"
          >
            Inspect &amp; Restore &rarr;
          </Link>
        </div>
      )}

      {/* Searchable Hall Storefronts Directory / Recovery Bin */}
      <section className="surface-card p-5 sm:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[#E7E3DA]">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#141413]">
              {activeFilter === 'deleted'
                ? `Deleted Storefronts — 10-Day Recovery Bin (${filteredDirectory.length})`
                : `Hall Storefronts (${filteredDirectory.length})`}
            </h2>
            <p className="text-xs text-[#8A847A]">
              {activeFilter === 'deleted'
                ? 'Restore any deleted store within 10 days, or let automation permanently purge expired trash.'
                : 'Manage hall assignments, UG verification, paid ads, and storefront deletion.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ExportCsvButton
              filename="campus-store-sellers.csv"
              headers={csvHeaders}
              rows={csvRows}
              label="Export CSV"
            />
            <form method="GET" action="/admin/sellers" className="flex items-center gap-2">
              {activeFilter !== 'all' && (
                <input type="hidden" name="status" value={activeFilter} />
              )}
              <div className="relative flex items-center">
                <Search className="absolute left-3 w-3.5 h-3.5 text-[#8A847A]" />
                <input
                  type="search"
                  name="q"
                  defaultValue={resolved.q ?? ''}
                  placeholder="Search store or hall..."
                  className="text-xs pl-8 pr-3 py-2 rounded-full border border-[#E2DDD3] bg-[#F6F4EF]/60 focus:bg-white focus:outline-none focus:border-[#141413] w-44 sm:w-52"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#141413] text-white cursor-pointer"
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
            const qs = params.toString();
            const href = qs ? `/admin/sellers?${qs}` : '/admin/sellers';
            return (
              <Link
                key={tab.key}
                href={href}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-[#F6F4EF] text-[#57534E] border-[#E7E3DA] hover:text-[#141413]'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {filteredDirectory.length === 0 ? (
          <p className="text-xs text-[#8A847A] py-8 text-center">
            {activeFilter === 'deleted'
              ? 'The 10-day storefront recovery bin is empty.'
              : 'No storefronts match this search or filter.'}
          </p>
        ) : (
          <div className="divide-y divide-[#E7E3DA]">
            {filteredDirectory.map((seller) => {
              const featured = isFeaturedActive(seller.is_featured, seller.featured_until);
              const waPhone = (seller.profiles?.whatsapp_number ?? '').replace(/[^0-9]/g, '');
              const isDeleted = Boolean(seller.deleted_at);
              const countdown = isDeleted
                ? computePurgeCountdown(seller.scheduled_purge_at)
                : null;

              return (
                <div key={seller.id} className="py-4 flex flex-col gap-3">
                  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/store/${seller.storefront_slug}`}
                          target="_blank"
                          className="text-sm font-semibold text-[#141413] hover:text-[#0F7A5A] truncate inline-flex items-center gap-1"
                        >
                          <span>{seller.store_name}</span>
                          {!isDeleted && seller.is_approved && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#0F7A5A] shrink-0" />
                          )}
                        </Link>

                        {isDeleted ? (
                          <>
                            <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                              Deleted
                            </span>
                            {countdown && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full">
                                <Clock className="w-3 h-3" />
                                Auto-purge: {countdown.label}
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                                seller.is_approved
                                  ? 'bg-emerald-50 text-[#0F7A5A]'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {seller.is_approved ? 'Approved' : 'Pending / Suspended'}
                            </span>
                            {seller.ug_student_verified && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-[#F6F4EF] text-[#141413] border border-[#E7E3DA] px-2 py-0.5 rounded-full">
                                <GraduationCap className="w-3 h-3 text-[#0F7A5A]" />
                                UG Verified
                              </span>
                            )}
                            {featured && seller.featured_until && (
                              <span className="text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full">
                                Boosted until {formatAdminDateTime(seller.featured_until)}
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#8A847A]">
                        <span>{seller.halls?.name ?? PILOT_HALL.name}</span>
                        <span>&middot;</span>
                        <span className="font-mono">/store/{seller.storefront_slug}</span>
                        <span>&middot;</span>
                        <span>{seller.profiles?.display_name ?? 'Student'}</span>
                        <span>&middot;</span>
                        <span className="font-mono">
                          {seller.profiles?.whatsapp_number ?? '+233...'}
                        </span>
                        {isDeleted && seller.scheduled_purge_at && (
                          <>
                            <span>&middot;</span>
                            <span className="text-rose-700 font-medium">
                              Permanent delete: {formatAdminDateTime(seller.scheduled_purge_at)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {isDeleted ? (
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
                          <span className="text-xs text-[#8A847A] italic">
                            Super Admin required to restore or purge
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <ReassignHallSelect
                          sellerId={seller.id}
                          currentHallId={seller.hall_id}
                          halls={halls}
                        />
                        <UgVerifyToggleButton
                          sellerId={seller.id}
                          ugVerified={Boolean(seller.ug_student_verified)}
                        />
                        <Link
                          href={`/admin/ads?seller=${seller.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F6F4EF] hover:bg-[#EFECE4] text-[#141413] border border-[#E7E3DA] transition-colors"
                        >
                          <Megaphone className="w-3 h-3 text-[#0F7A5A]" />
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
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-[#0F7A5A] bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 transition-colors"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>Chat</span>
                          </a>
                        )}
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
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
