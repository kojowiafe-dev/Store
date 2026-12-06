import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ExternalLink,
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

interface AdminNavItem {
  key: AdminSectionKey;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badgeCount?: number;
  badgeTone?: 'amber' | 'emerald' | 'rose';
}

interface AdminShellProps {
  active: AdminSectionKey;
  pendingSellersCount?: number;
  activeAdsCount?: number;
  pendingReportsCount?: number;
  adminTeamCount?: number;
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
  isSuperAdmin = false,
  adminEmail,
  children,
}: AdminShellProps) {
  const operationsItems: AdminNavItem[] = [
    {
      key: 'overview',
      href: '/admin',
      label: 'Overview',
      icon: LayoutDashboard,
    },
    {
      key: 'ads',
      href: '/admin/ads',
      label: 'Ads & revenue',
      icon: Megaphone,
      badgeCount: activeAdsCount,
      badgeTone: 'emerald',
    },
    {
      key: 'activity',
      href: '/admin/activity',
      label: 'Activity log',
      icon: Activity,
    },
    ...(isSuperAdmin
      ? [
          {
            key: 'team' as const,
            href: '/admin/team',
            label: 'Admin team',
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
      label: 'Sellers',
      icon: Store,
      badgeCount: pendingSellersCount,
      badgeTone: 'amber',
    },
    {
      key: 'listings',
      href: '/admin/listings',
      label: 'Listings',
      icon: Package,
    },
    {
      key: 'reports',
      href: '/admin/reports',
      label: 'Reports',
      icon: Flag,
      badgeCount: pendingReportsCount,
      badgeTone: 'rose',
    },
    {
      key: 'halls',
      href: '/admin/halls',
      label: 'Halls',
      icon: Building2,
    },
    ...(isSuperAdmin
      ? [
          {
            key: 'categories' as const,
            href: '/admin/categories',
            label: 'Categories',
            icon: Tags,
          },
        ]
      : []),
  ];

  const navGroups: Array<{
    group: string | null;
    items: typeof operationsItems;
  }> = [
    { group: null, items: operationsItems.filter((i) => i.key === 'overview') },
    { group: 'Marketplace', items: marketplaceItems },
    { group: 'Business', items: operationsItems.filter((i) => i.key !== 'overview') },
  ];

  const flatItems = navGroups.flatMap((g) => g.items);
  const roleLabel = isSuperAdmin ? 'Super admin' : 'Hall admin';

  const badgeClass = (tone: AdminNavItem['badgeTone'], isActive: boolean) =>
    isActive
      ? 'bg-on-ink/15 text-on-ink'
      : tone === 'rose'
        ? 'bg-rose-100 dark:bg-rose-400/15 text-rose-700 dark:text-rose-300'
        : tone === 'emerald'
          ? 'bg-emerald-100 dark:bg-emerald-400/15 text-accent'
          : 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300';

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Desktop sidebar: full height, always visible */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-line bg-surface sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-line">
          <span className="w-8 h-8 rounded-xl bg-ink text-on-ink flex items-center justify-center font-display font-bold text-xs">
            CS
          </span>
          <div className="leading-tight">
            <p className="font-display text-sm font-bold text-ink">Campus Store</p>
            <p className="text-xs text-ink-subtle">Admin console</p>
          </div>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((section) => (
            <div key={section.group ?? 'main'} className="space-y-1">
              {section.group && (
                <p className="px-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {section.group}
                </p>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = item.key === active;
                const showBadge = typeof item.badgeCount === 'number' && item.badgeCount > 0;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                      isActive
                        ? 'bg-ink text-on-ink font-semibold'
                        : 'text-ink-muted hover:text-ink hover:bg-surface-muted font-medium'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {showBadge && (
                      <span
                        className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full text-xs font-semibold tabular-nums ${badgeClass(item.badgeTone, isActive)}`}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-4 space-y-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-surface-muted border border-line flex items-center justify-center shrink-0">
              {isSuperAdmin ? (
                <Crown className="w-4 h-4 text-amber-600 dark:text-amber-300" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-accent" />
              )}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-sm font-medium text-ink">{roleLabel}</p>
              {adminEmail && (
                <p className="text-xs text-ink-subtle truncate" title={adminEmail}>
                  {adminEmail}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View marketplace</span>
            </Link>
            <AdminSignOutButton />
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Phone & tablet: compact top bar with scrollable section tabs */}
        <div className="lg:hidden sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-line">
          <div className="flex items-center justify-between gap-2 px-4 h-14">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-ink text-on-ink flex items-center justify-center font-display font-bold text-[11px]">
                CS
              </span>
              <span className="text-sm font-semibold text-ink truncate">Admin · {roleLabel}</span>
            </div>
            <AdminSignOutButton />
          </div>
          <nav aria-label="Admin sections" className="overflow-x-auto no-scrollbar px-3 pb-2">
            <div className="inline-flex items-center gap-1 min-w-max">
              {flatItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.key === active;
                const showBadge = typeof item.badgeCount === 'number' && item.badgeCount > 0;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors ${
                      isActive
                        ? 'font-semibold bg-ink text-on-ink'
                        : 'font-medium text-ink-muted hover:text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                    {showBadge && (
                      <span
                        className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full text-xs font-semibold tabular-nums ${badgeClass(item.badgeTone, isActive)}`}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-5 animate-fade-up">
          {children}
        </main>
      </div>
    </div>
  );
}

/** Consistent title row for every admin page. */
export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
