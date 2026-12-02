'use client';

import React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LinkPendingIndicator } from '@/components/ui/LinkPendingIndicator';
import type { PublicHallOption } from '@/repositories/hall.repository';

interface HallChipsProps {
  halls: PublicHallOption[];
  activeHall?: string;
}

export function HallChips({ halls, activeHall = 'all' }: HallChipsProps) {
  const searchParams = useSearchParams();

  const buildHallUrl = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug === 'all') {
      params.delete('hall');
    } else {
      params.set('hall', slug);
    }
    params.delete('page');
    const queryString = params.toString();
    return queryString ? `/?${queryString}` : '/';
  };

  const allItems: Array<{ id: string; name: string; slug: string }> = [
    { id: 'all', name: 'All UG Halls', slug: 'all' },
    ...halls,
  ];

  return (
    <div className="w-full max-w-full overflow-x-auto pb-1 scrollbar-none overscroll-x-contain">
      <div className="flex items-center gap-2 min-w-max">
        {allItems.map((hall) => {
          const isActive =
            hall.slug === activeHall || (activeHall === 'all' && hall.slug === 'all');

          return (
            <Link
              key={hall.id}
              href={buildHallUrl(hall.slug)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition-all duration-200 shrink-0 border select-none active:scale-[0.97]',
                isActive
                  ? 'bg-[#0F7A5A] text-white border-[#0F7A5A] font-semibold shadow-sm'
                  : 'bg-[#F6F4EF]/90 text-[#44403C] border-[#E7E3DA] hover:bg-white hover:border-[#0F7A5A]/40 font-medium'
              )}
            >
              <LinkPendingIndicator className={isActive ? 'text-white' : 'text-[#0F7A5A]'}>
                <Building2
                  className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[#0F7A5A]'}`}
                />
              </LinkPendingIndicator>
              <span>{hall.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
