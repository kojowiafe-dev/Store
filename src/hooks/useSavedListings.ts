'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'campus-store:saved-ids';
const SYNC_EVENT = 'campus-store:saved-updated';

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parseIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(SYNC_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SYNC_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

const noopSubscribe = () => () => {};

/**
 * Saved (bookmarked) listings kept in this browser's localStorage and synced
 * across components and tabs. Server render and first client render see an
 * empty list (hydrated = false), so markup always matches.
 */
export function useSavedListings() {
  // The raw string is a stable snapshot, so React only re-renders on real changes.
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const savedIds = useMemo(() => parseIds(raw), [raw]);

  const toggleSaved = useCallback((listingId: string) => {
    const current = parseIds(readRaw());
    const next = current.includes(listingId)
      ? current.filter((id) => id !== listingId)
      : [listingId, ...current];

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private-mode errors
    }
    window.dispatchEvent(new Event(SYNC_EVENT));
  }, []);

  const isSaved = useCallback(
    (listingId: string) => hydrated && savedIds.includes(listingId),
    [hydrated, savedIds]
  );

  return {
    savedIds,
    savedCount: hydrated ? savedIds.length : 0,
    isSaved,
    toggleSaved,
    hydrated,
  };
}
