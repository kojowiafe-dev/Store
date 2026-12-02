import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getActiveCategories } from '@/repositories/category.repository';
import { ListingForm } from '@/components/seller/ListingForm';

export default async function NewListingPage() {
  const categories = await getActiveCategories();

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <Link
        href="/seller"
        className="inline-flex items-center gap-1.5 text-xs font-normal text-ink-subtle hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Seller Dashboard</span>
      </Link>

      <div className="bg-surface border border-line/80 rounded-2xl p-5 sm:p-7 shadow-2xs">
        <div className="mb-5 pb-3 border-b border-line">
          <h1 className="text-lg sm:text-xl font-semibold text-ink">Post a New Listing</h1>
          <p className="text-xs text-ink-subtle mt-0.5 font-normal">
            Publish an item or service to your Campus Store hall feed
          </p>
        </div>

        <ListingForm categories={categories} />
      </div>
    </div>
  );
}
