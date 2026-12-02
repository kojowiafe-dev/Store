import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  Building2,
  Crown,
  Flag,
  LayoutDashboard,
  Megaphone,
  Package,
  ShieldCheck,
  Store,
  Tags,
  UserCog,
} from 'lucide-react';
import { AdminSignOutButton } from '@/components/admin/AdminActionControls';

export type AdminSectionKey =
  | 'overview'
  | 'ads'
  | 'activity'
  | 'sellers'
  | 'halls'
  | 'categories'
  | 'listings'
  | 'reports'
  | 'team';

interface AdminShellProps {
  active: AdminSectionKey;
  pendingSellersCount?: number;
  activeAdsCount?: number;
  pendingReportsCount?: number;
  adminTeamCount?: number;
  isLiveBackend?: boolean;
  isSuperAdmin?: boolean;
  adminEmail?: string | null;
  children: React.ReactNode;
}

export function AdminShell({
  active,
  pendingSellersCount = 0,
  activeAdsCount = 0,
  pendingReportsCount = 0,
  adminTeamCount = 0,
  isLiveBackend = false,
  isSuperAdmin = false,
  adminEmail,
  children,
}: AdminShellProps) {
  const operationsItems: Array<{
    key: AdminSectionKey;
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    badgeCount?: number;
    badgeTone?: 'amber' | 'emerald' | 'rose';
  }> = [
    {
      key: 'overview',
      href: '/admin',
      label: 'Overview',
      icon: LayoutDashboard,
    },
    {
      key: 'ads',
      href: '/admin/ads',
      label: 'Ads & Revenue',
      icon: Megaphone,
      badgeCount: activeAdsCount,
      badgeTone: 'emerald',
    },
    {
      key: 'activity',
      href: '/admin/activity',
      label: 'Activity Log',
      icon: Activity,
    },
    ...(isSuperAdmin
      ? [
          {
            key: 'team' as const,
            href: '/admin/team',
            label: 'Admin Team',
            icon: UserCog,
            badgeCount: adminTeamCount,
            badgeTone: 'amber' as const,
          },
        ]
      : []),
  ];

  const marketplaceItems: typeof operationsItems = [
    {
      key: 'sellers',
      href: '/admin/sellers',
      label: 'Sellers & Approvals',
      icon: Store,
      badgeCount: pendingSellersCount,
      badgeTone: 'amber',
    },
    {
      key: 'halls',
      href: '/admin/halls',
      label: 'Campus Halls',
      icon: Building2,
    },
    ...(isSuperAdmin
      ? [
          {
            key: 'categories' as const,
            href: '/admin/categories',
            label: 'Categories & Timers',
            icon: Tags,
          },
        ]
      : []),
    {
      key: 'listings',
      href: '/admin/listings',
      label: 'Listings',
      icon: Package,
    },
    {
      key: 'reports',
      href: '/admin/reports',
      label: 'Buyer Reports',
      icon: Flag,
      badgeCount: pendingReportsCount,
      badgeTone: 'rose',
    },
  ];

  const navGroups: Array<{
    group: string;
    items: typeof operationsItems;
  }> = [
    { group: 'Operations', items: operationsItems },
    { group: 'Marketplace', items: marketplaceItems },
  ];

  const flatItems = navGroups.flatMap((g) => g.items);

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start min-w-0">
      {/* Desktop Executive Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-20 space-y-4">
        <div className="bg-night text-white rounded-3xl p-4 shadow-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                {isSuperAdmin ? (
                  <Crown className="w-4 h-4 text-amber-300" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold leading-tight truncate">
                  Admin Console
                </p>
                <p className="text-[11px] text-white/70 truncate">
                  {isSuperAdmin ? 'Super Admin' : 'Hall Admin'}
                </p>
              </div>
            </div>
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${
                isSuperAdmin
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-300/30 dark:border-amber-400/40'
                  : 'bg-white/10 text-white/80'
              }`}
            >
              {isSuperAdmin ? 'Super' : 'Staff'}
            </span>
          </div>

          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/10 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-white/90 font-medium">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLiveBackend ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {isLiveBackend ? 'Live Database' : 'Interactive Preview'}
            </span>
            <span className="text-white/60 text-[11px]">UG Legon</span>
          </div>
        </div>

        <nav
          aria-label="Admin sidebar navigation"
          className="surface-card p-3 space-y-4"
        >
          {navGroups.map((section) => (
            <div key={section.group} className="space-y-1">
              <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                {section.group}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.key === active;
                  const showBadge =
                    typeof item.badgeCount === 'number' && item.badgeCount > 0;
                  const badgeClass = isActive
                    ? 'bg-emerald-400 text-ink'
                    : item.badgeTone === 'rose'
                      ? 'bg-rose-100 dark:bg-rose-400/15 text-rose-700 dark:text-rose-300'
                      : item.badgeTone === 'emerald'
                        ? 'bg-emerald-100 dark:bg-emerald-400/15 text-accent'
                        : 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300';

                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors ${
                        isActive
                          ? 'bg-ink text-on-ink font-semibold shadow-2xs'
                          : 'text-ink-muted hover:text-ink hover:bg-canvas font-medium'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-emerald-300' : 'text-ink-subtle'
                          }`}
                          strokeWidth={1.8}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>

                      {showBadge && (
                        <span
                          className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums ${badgeClass}`}
                        >
                          {item.badgeCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="pt-3 border-t border-line space-y-2.5">
            {adminEmail && (
              <p className="px-2 text-[11px] text-ink-subtle truncate" title={adminEmail}>
                Signed in: <span className="text-ink font-medium">{adminEmail}</span>
              </p>
            )}
            <Link
              href="/"
              className="btn-secondary flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-full text-xs font-medium text-ink transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Marketplace</span>
            </Link>
            <AdminSignOutButton fullWidth />
          </div>
        </nav>
      </aside>

      {/* Mobile & Tablet Horizontal Navigation */}
      <div className="lg:hidden w-full space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </Link>
            <span className="text-line">/</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLiveBackend ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {isSuperAdmin ? 'Super Admin' : 'Hall Admin'}
            </span>
          </div>
          <AdminSignOutButton />
        </div>

        <div className="w-full max-w-full overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 bg-surface border border-line rounded-2xl p-1 text-xs shadow-2xs min-w-max">
            {flatItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.key === active;
              const showBadge =
                typeof item.badgeCount === 'number' && item.badgeCount > 0;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-colors whitespace-nowrap ${
                    isActive
                      ? 'font-semibold bg-ink text-on-ink'
                      : 'font-medium text-ink-muted hover:text-ink hover:bg-canvas'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {showBadge && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? 'bg-emerald-400 text-ink'
                          : 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300'
                      }`}
                    >
                      {item.badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 w-full space-y-5 animate-fade-up">{children}</div>
    </div>
  );
}
