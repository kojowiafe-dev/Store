import { cache } from 'react';
import { createServerDbClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/constants';

interface DemoSettingsGlobal {
  __campusStoreAdsEnabled?: boolean;
}

const g = globalThis as typeof globalThis & DemoSettingsGlobal;

export function getDemoAdsEnabled(): boolean {
  return g.__campusStoreAdsEnabled ?? false;
}

export function setDemoAdsEnabled(enabled: boolean): void {
  g.__campusStoreAdsEnabled = enabled;
}

/**
 * Returns whether advertisements, promoted placements, and ad CTAs are enabled
 * across the marketplace. Memoized per request via React cache().
 *
 * Defaults to `false` if Supabase is unconfigured or the setting row does not
 * exist yet so pilot launches stay clean until an admin explicitly turns ads on.
 */
export const isAdsEnabled = cache(async (): Promise<boolean> => {
  if (!isSupabaseConfigured()) {
    return getDemoAdsEnabled();
  }

  try {
    const supabase = await createServerDbClient();
    const { data, error } = await (
      supabase as unknown as {
        from: (table: string) => {
          select: (cols: string) => {
            eq: (col: string, val: string) => {
              maybeSingle: () => Promise<{
                data: { value: unknown } | null;
                error: unknown;
              }>;
            };
          };
        };
      }
    )
      .from('platform_settings')
      .select('value')
      .eq('key', 'ads_enabled')
      .maybeSingle();

    if (error || !data) {
      return false;
    }

    return data.value === true || data.value === 'true';
  } catch {
    return false;
  }
});
