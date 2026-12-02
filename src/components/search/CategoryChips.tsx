'use client';

import React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LinkPendingIndicator } from '@/components/ui/LinkPendingIndicator';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import type { Database } from '@/types/database.types';

type CategoryRow = Database['public']['Tables']['categories']['Row'];

interface CategoryChipsProps {
  categories: CategoryRow[];
  activeCategory?: string;
}

export function CategoryChips({ categories, activeCategory = 'all' }: CategoryChipsProps) {
  const searchParams = useSearchParams();

  const buildCategoryUrl = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug === 'all') {
      params.delete('category');
    } else {
      params.set('category', slug);
    }
    params.delete('page');
    const queryString = params.toString();
    return queryString ? `/?${queryString}` : '/';
  };

  const allItems = [
    {
      id: 'all',
      name: 'All Finds',
      slug: 'all',
      icon: null,
    },
    ...categories,
  ];

  return (
    <div className="w-full max-w-full overflow-x-auto pb-1.5 scrollbar-none overscroll-x-contain">
      <div className="flex items-center gap-2 min-w-max">
        {allItems.map((cat) => {
          const isActive =
            cat.slug === activeCategory || (activeCategory === 'all' && cat.slug === 'all');

          return (
            <Link
              key={cat.id}
              href={buildCategoryUrl(cat.slug)}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs transition-all duration-200 shrink-0 border select-none active:scale-[0.97]',
                isActive
                  ? 'bg-[#141413] text-white border-[#141413] font-semibold shadow-md'
                  : 'bg-white/90 text-[#44403C] border-[#E7E3DA] hover:bg-white hover:border-[#141413]/30 hover:-translate-y-0.5 font-medium shadow-2xs'
              )}
            >
              <LinkPendingIndicator className={isActive ? 'text-emerald-300' : 'text-[#0F7A5A]'}>
                <CategoryIcon
                  slug={cat.slug}
                  className={`w-3.5 h-3.5 transition-colors ${isActive ? 'text-emerald-300' : 'text-[#8A847A]'}`}
                />
              </LinkPendingIndicator>
              <span>{cat.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
