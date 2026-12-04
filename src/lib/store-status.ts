import type { StoreOperatingStatus } from '@/types/database.types';

export interface StoreStatusMeta {
  label: string;
  dotClass: string;
}

/**
 * Exhaustive lookup table for storefront operating statuses.
 * Using `Record<StoreOperatingStatus, ...>` guarantees at compile time that
 * adding a new status updates every surface from a single source of truth.
 */
const STORE_STATUS_META: Record<StoreOperatingStatus, StoreStatusMeta> = {
  OPEN_NOW: { label: 'Open Now', dotClass: 'bg-emerald-500' },
  PRE_ORDER: { label: 'Pre-Order', dotClass: 'bg-amber-500' },
  CLOSED: { label: 'Closed', dotClass: 'bg-neutral-400' },
};

export function getStoreStatusMeta(
  status?: StoreOperatingStatus | null
): StoreStatusMeta {
  return STORE_STATUS_META[status ?? 'OPEN_NOW'] ?? STORE_STATUS_META.OPEN_NOW;
}
