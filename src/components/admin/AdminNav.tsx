import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface AdminNavProps {
  active: 'overview' | 'sellers' | 'reports';
}

export function AdminNav({ active }: AdminNavProps) {
  const tabs: Array<{ key: AdminNavProps['active']; href: string; label: string }> = [
    { key: 'overview', href: '/admin', label: 'Overview' },
    { key: 'sellers', href: '/admin/sellers', label: 'Seller Approvals' },
    { key: 'reports', href: '/admin/reports', label: 'Buyer Reports' },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-normal text-neutral-500 hover:text-neutral-800 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Marketplace</span>
      </Link>

      <div className="inline-flex items-center bg-white border border-neutral-200/80 rounded-xl p-1 text-xs shadow-2xs">
        {tabs.map((tab) => {
          const isActive = tab.key === active;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              className={`px-3 py-1 rounded-lg transition-colors ${
                isActive
                  ? 'font-medium bg-ug-navy text-white'
                  : 'font-normal text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
