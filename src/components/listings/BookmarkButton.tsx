'use client';

import React from 'react';
import { Bookmark } from 'lucide-react';
import { useSavedListings } from '@/hooks/useSavedListings';

interface BookmarkButtonProps {
  listingId: string;
  className?: string;
}

export function BookmarkButton({ listingId, className = '' }: BookmarkButtonProps) {
  const { isSaved, toggleSaved } = useSavedListings();
  const saved = isSaved(listingId);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSaved(listingId);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? 'Remove from saved items' : 'Save item'}
      aria-pressed={saved}
      className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-200 hover:scale-105 active:scale-90 cursor-pointer ${
        saved
          ? 'bg-[#141413] text-white border-[#141413] shadow-sm'
          : 'bg-white/90 backdrop-blur-md text-[#141413] border-white/70 hover:bg-white shadow-sm'
      } ${className}`}
    >
      <Bookmark className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} strokeWidth={1.9} />
    </button>
  );
}
