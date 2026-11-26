'use client';

import React from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

export type SortOption = 'recent' | 'price_asc' | 'price_desc';

interface SortSelectProps {
  currentSort: SortOption;
}

export function SortSelect({ currentSort }: SortSelectProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextSort = e.target.value;
    const params = new URLSearchParams(searchParams.toString());
    if (nextSort === 'recent') {
      params.delete('sort');
    } else {
      params.set('sort', nextSort);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  return (
    <select
      aria-label="Sort listings"
      value={currentSort}
      onChange={handleChange}
      className="text-xs font-medium text-[#44403C] bg-white border border-[#E7E3DA] hover:border-[#141413]/30 rounded-full px-3.5 py-1.5 focus:outline-none focus:border-[#141413]/50 focus:ring-2 focus:ring-[#141413]/10 transition-all shadow-2xs cursor-pointer"
    >
      <option value="recent">Newest</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
    </select>
  );
}
