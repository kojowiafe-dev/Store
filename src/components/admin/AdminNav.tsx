import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface AdminNavProps {
  active: 'overview' | 'sellers' | 'listings' | 'reports';
  pendingSellersCount?: number;
  pendingReportsCount?: number;
}

export function AdminNav({
  active,
  pendingSellersCount,
  pendingReportsCount,
}: AdminNavProps) {
  const tabs: Array<{
    key: AdminNavProps['active'];
    href: string;
    label: string;
    badgeCount?: number;
  }> = [
    { key: 'overview', href: '/admin', label: 'Overview' },
    {
      key: 'sellers',
      href: '/admin/sellers',
      label: 'Seller Approvals',
      badgeCount: pendingSellersCount,
    },
    { key: 'listings', href: '/admin/listings', label: 'Listings' },
    {
      key: 'reports',
      href: '/admin/reports',
      label: 'Buyer Reports',
      badgeCount: pendingReportsCount,
    },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors shrink-0"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Marketplace</span>
      </Link>

      <div className="max-w-full overflow-x-auto no-scrollbar">
        <div className="inline-flex items-center gap-1 bg-surface border border-line rounded-2xl p-1 text-xs shadow-2xs min-w-max">
          {tabs.map((tab) => {
            const isActive = tab.key === active;
            const showBadge = typeof tab.badgeCount === 'number' && tab.badgeCount > 0;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl transition-colors whitespace-nowrap ${
                  isActive
                    ? 'font-semibold bg-ink text-on-ink'
                    : 'font-medium text-ink-muted hover:text-ink hover:bg-canvas'
                }`}
              >
                <span>{tab.label}</span>
                {showBadge && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-emerald-400 text-ink'
                        : 'bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300'
                    }`}
                  >
                    {tab.badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
