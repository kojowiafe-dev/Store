'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  placeholder?: string;
  className?: string;
}

export function SearchBar({
  placeholder = 'Search student brands, services, accessories, gadgets...',
  className = '',
}: SearchBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(initialQuery);
  const [syncedQuery, setSyncedQuery] = useState(initialQuery);

  // Keep the input in sync when the URL's ?q= changes (e.g. back/forward navigation).
  if (initialQuery !== syncedQuery) {
    setSyncedQuery(initialQuery);
    setQuery(initialQuery);
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (query.trim()) {
      params.set('q', query.trim());
      params.delete('page');
    } else {
      params.delete('q');
    }

    router.push(`${pathname}?${params.toString()}`);
  };

  const handleClear = () => {
    setQuery('');
    const params = new URLSearchParams(searchParams.toString());
    params.delete('q');
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit} className={`relative w-full group ${className}`}>
      <div className="relative flex items-center rounded-full bg-surface border border-line shadow-card focus-within:border-ink/40 focus-within:ring-4 focus-within:ring-ink/5 transition-all duration-200">
        <Search
          className="absolute left-4 w-4 h-4 text-ink-subtle group-focus-within:text-ink transition-colors duration-200 pointer-events-none"
          strokeWidth={1.9}
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent pl-10 pr-24 sm:pl-12 sm:pr-28 py-3 sm:py-3.5 text-sm text-ink rounded-full placeholder:text-ink-subtle focus:outline-none font-normal"
        />
        <div className="absolute right-1.5 flex items-center gap-1">
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="p-1.5 text-ink-subtle hover:text-ink hover:bg-canvas rounded-full transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="submit"
            className="btn-primary px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 active:scale-[0.97] cursor-pointer"
          >
            Search
          </button>
        </div>
      </div>
    </form>
  );
}
