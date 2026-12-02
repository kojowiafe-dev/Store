import { createServerDbClient } from '@/lib/supabase/server';
import { PILOT_HALL, isSupabaseConfigured } from '@/lib/constants';
import { logRepositoryError } from '@/lib/repository-errors';

export interface PublicHallOption {
  id: string;
  name: string;
  slug: string;
}

const FALLBACK_HALLS: PublicHallOption[] = [
  {
    id: PILOT_HALL.id,
    name: PILOT_HALL.name,
    slug: PILOT_HALL.slug,
  },
];

export async function getActiveHalls(): Promise<PublicHallOption[]> {
  try {
    if (!isSupabaseConfigured()) {
      return FALLBACK_HALLS;
    }

    const supabase = await createServerDbClient();
    const { data, error } = await supabase
      .from('halls')
      .select('id, name, slug')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error || !data || data.length === 0) {
      // Reference data mirrors the seed, so falling back keeps forms usable.
      if (error) logRepositoryError('getActiveHalls', error);
      return FALLBACK_HALLS;
    }

    return data;
  } catch (err) {
    logRepositoryError('getActiveHalls', err);
    return FALLBACK_HALLS;
  }
}
