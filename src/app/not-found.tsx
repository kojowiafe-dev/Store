import React from 'react';
import Link from 'next/link';
import { PackageSearch, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-sm w-full bg-surface border border-line/80 rounded-2xl p-6 sm:p-7 text-center shadow-2xs space-y-4">
        <div className="w-11 h-11 rounded-full bg-surface-muted text-ug-navy dark:text-sky-300 flex items-center justify-center mx-auto">
          <PackageSearch className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <h1 className="text-base font-semibold text-ink">Page Not Found</h1>
          <p className="text-xs text-ink-subtle font-normal leading-relaxed">
            The listing, storefront, or page you are looking for may have expired or been removed.
          </p>
        </div>
        <Link
          href="/"
          className="btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Campus Store</span>
        </Link>
      </div>
    </div>
  );
}
