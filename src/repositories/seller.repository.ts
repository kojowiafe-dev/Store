import { createServerDbClient } from '@/lib/supabase/server';
import { DEMO_WHATSAPP_NUMBER, isFeaturedActive, isSupabaseConfigured, PILOT_HALL } from '@/lib/constants';
import { resolveStorageImageUrl } from '@/lib/storage-url';
import { logRepositoryError } from '@/lib/db-errors';
import type { Database, StoreOperatingStatus } from '@/types/database.types';

export type SellerProfileRow = Database['public']['Tables']['seller_profiles']['Row'];

export interface StorefrontDetails {
  id: string;
  store_name: string;
  storefront_slug: string;
  store_description: string | null;
  storefront_image_url: string | null;
  is_approved: boolean;
  store_status: StoreOperatingStatus;
  operating_hours_note: string | null;
  primary_pickup_spot: string | null;
  ug_student_verified: boolean;
  is_featured?: boolean;
  featured_until?: string | null;
  hall_name: string;
  hall_slug: string;
  whatsapp_number: string | null;
  seller_display_name: string;
  user_id: string;
}

interface StorefrontJoinResult {
  id: string;
  store_name: string;
  storefront_slug: string;
  store_description: string | null;
  storefront_image_url: string | null;
  is_approved: boolean;
  store_status?: StoreOperatingStatus;
  operating_hours_note?: string | null;
  primary_pickup_spot?: string | null;
  ug_student_verified?: boolean;
  is_featured?: boolean;
  featured_until?: string | null;
  user_id: string;
  halls: { name: string; slug: string } | null;
  profiles: { display_name: string; whatsapp_number: string } | null;
}

export const FALLBACK_STOREFRONTS: Record<string, StorefrontDetails> = {
  'amas-kitchen': {
    id: 'bbbbbbbb-0000-0000-0000-000000000001',
    store_name: "Ama's Kitchen",
    storefront_slug: 'amas-kitchen',
    store_description: 'Fresh, warm homemade student meals delivered hot to Jean Nelson AKA Hall.',
    storefront_image_url:
      'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=400&q=80',
    is_approved: true,
    store_status: 'OPEN_NOW',
    operating_hours_note: 'Cooking & available until 10:30 PM',
    primary_pickup_spot: "Jean Nelson Porter's Lodge",
    ug_student_verified: true,
    is_featured: true,
    featured_until: null,
    hall_name: PILOT_HALL.name,
    hall_slug: PILOT_HALL.slug,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    seller_display_name: 'Ama Osei',
    user_id: 'aaaaaaaa-0000-0000-0000-000000000001',
  },
  'vandals-chow': {
    id: 'bbbbbbbb-0000-0000-0000-000000000002',
    store_name: 'Vandals Chow',
    storefront_slug: 'vandals-chow',
    store_description: 'Authentic waakye, fried yam and spicy snacks for Aka Hall residents.',
    storefront_image_url:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80',
    is_approved: true,
    store_status: 'PRE_ORDER',
    operating_hours_note: 'Next hot batch ready at 1:00 PM',
    primary_pickup_spot: 'Jean Nelson Bush Canteen Walkway',
    ug_student_verified: true,
    hall_name: PILOT_HALL.name,
    hall_slug: PILOT_HALL.slug,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    seller_display_name: 'Kwame Mensah',
    user_id: 'aaaaaaaa-0000-0000-0000-000000000002',
  },
  'kofi-vintage': {
    id: 'bbbbbbbb-0000-0000-0000-000000000003',
    store_name: 'Kofi Vintage Wardrobe',
    storefront_slug: 'kofi-vintage',
    store_description: 'Curated thrift wear, oversized denim, sneakers and vintage graphic tees.',
    storefront_image_url:
      'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=400&q=80',
    is_approved: true,
    store_status: 'OPEN_NOW',
    operating_hours_note: 'Fittings & pickup 2:00 PM – 9:00 PM',
    primary_pickup_spot: 'Jean Nelson Block C Common Room',
    ug_student_verified: true,
    hall_name: PILOT_HALL.name,
    hall_slug: PILOT_HALL.slug,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    seller_display_name: 'Kofi Addo',
    user_id: 'aaaaaaaa-0000-0000-0000-000000000003',
  },
  'legon-tech-hub': {
    id: 'bbbbbbbb-0000-0000-0000-000000000004',
    store_name: 'Legon Tech Hub',
    storefront_slug: 'legon-tech-hub',
    store_description:
      'Fast chargers, power banks, cables, earplugs and student computer peripherals.',
    storefront_image_url:
      'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=400&q=80',
    is_approved: true,
    store_status: 'OPEN_NOW',
    operating_hours_note: 'Quick room drop-offs all day',
    primary_pickup_spot: 'Balme Library Drop-off',
    ug_student_verified: false,
    hall_name: PILOT_HALL.name,
    hall_slug: PILOT_HALL.slug,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    seller_display_name: 'David Boateng',
    user_id: 'aaaaaaaa-0000-0000-0000-000000000004',
  },
};

export async function getStorefrontBySlug(slug: string): Promise<StorefrontDetails | null> {
  try {
    if (!isSupabaseConfigured()) {
      return FALLBACK_STOREFRONTS[slug] ?? null;
    }

    const supabase = await createServerDbClient();
    let { data, error } = await supabase
      .from('seller_profiles')
      .select(
        `
        id,
        store_name,
        storefront_slug,
        store_description,
        storefront_image_url,
        is_approved,
        store_status,
        operating_hours_note,
        primary_pickup_spot,
        ug_student_verified,
        is_featured,
        featured_until,
        user_id,
        halls (
          name,
          slug
        ),
        profiles:user_id (
          display_name,
          whatsapp_number
        )
      `
      )
      .eq('storefront_slug', slug)
      .eq('is_approved', true)
      .is('deleted_at', null)
      .single<StorefrontJoinResult>();

    if (error) {
      const legacy = await supabase
        .from('seller_profiles')
        .select(
          `
          id,
          store_name,
          storefront_slug,
          store_description,
          storefront_image_url,
          is_approved,
          user_id,
          halls (
            name,
            slug
          ),
          profiles:user_id (
            display_name,
            whatsapp_number
          )
        `
        )
        .eq('storefront_slug', slug)
        .eq('is_approved', true)
        .single<StorefrontJoinResult>();
      data = legacy.data;
      error = legacy.error;
    }

    if (error || !data) {
      if (error) logRepositoryError('getStorefrontBySlug', error);
      return null;
    }

    return {
      id: data.id,
      store_name: data.store_name,
      storefront_slug: data.storefront_slug,
      store_description: data.store_description,
      storefront_image_url: resolveStorageImageUrl(data.storefront_image_url),
      is_approved: data.is_approved,
      store_status: data.store_status ?? 'OPEN_NOW',
      operating_hours_note: data.operating_hours_note ?? null,
      primary_pickup_spot: data.primary_pickup_spot ?? null,
      ug_student_verified: Boolean(data.ug_student_verified),
      is_featured: Boolean(data.is_featured),
      featured_until: data.featured_until ?? null,
      hall_name: data.halls?.name ?? PILOT_HALL.name,
      hall_slug: data.halls?.slug ?? PILOT_HALL.slug,
      whatsapp_number: data.profiles?.whatsapp_number ?? null,
      seller_display_name: data.profiles?.display_name ?? data.store_name,
      user_id: data.user_id,
    };
  } catch (err) {
    logRepositoryError('getStorefrontBySlug', err);
    return null;
  }
}

export async function getSellerProfileByUserId(userId: string): Promise<SellerProfileRow | null> {
  try {
    if (!isSupabaseConfigured()) return null;

    const supabase = await createServerDbClient();
    const { data, error } = await supabase
      .from('seller_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;
    return data;
  } catch {
    return null;
  }
}

export interface StorefrontSummary {
  id: string;
  store_name: string;
  storefront_slug: string;
  storefront_image_url: string | null;
  store_status?: StoreOperatingStatus;
  is_featured?: boolean;
  featured_until?: string | null;
  ug_student_verified?: boolean;
  hall_name?: string;
  hall_slug?: string;
}

function mapFallbackStorefrontSummaries(hallSlug?: string): StorefrontSummary[] {
  const all = Object.values(FALLBACK_STOREFRONTS)
    .filter((s) => !hallSlug || hallSlug === 'all' || s.hall_slug === hallSlug)
    .map((s) => ({
      id: s.id,
      store_name: s.store_name,
      storefront_slug: s.storefront_slug,
      storefront_image_url: resolveStorageImageUrl(s.storefront_image_url),
      store_status: s.store_status,
      is_featured: Boolean(s.is_featured),
      featured_until: s.featured_until ?? null,
      ug_student_verified: s.ug_student_verified,
      hall_name: s.hall_name,
      hall_slug: s.hall_slug,
    }));
  return sortStorefrontSummaries(all);
}

function sortStorefrontSummaries(items: StorefrontSummary[]): StorefrontSummary[] {
  const nowMs = Date.now();
  return [...items].sort((a, b) => {
    const aFeatured = isFeaturedActive(a.is_featured, a.featured_until, nowMs) ? 1 : 0;
    const bFeatured = isFeaturedActive(b.is_featured, b.featured_until, nowMs) ? 1 : 0;
    if (aFeatured !== bFeatured) return bFeatured - aFeatured;

    const aOpen = (a.store_status ?? 'OPEN_NOW') === 'OPEN_NOW' ? 1 : 0;
    const bOpen = (b.store_status ?? 'OPEN_NOW') === 'OPEN_NOW' ? 1 : 0;
    if (aOpen !== bOpen) return bOpen - aOpen;

    return 0;
  });
}

interface StorefrontSummaryJoinRow {
  id: string;
  store_name: string;
  storefront_slug: string;
  storefront_image_url: string | null;
  store_status?: StoreOperatingStatus;
  is_featured?: boolean;
  featured_until?: string | null;
  ug_student_verified?: boolean;
  halls?: { name: string; slug: string } | null;
}

export interface StorefrontDirectoryItem extends StorefrontSummary {
  store_description: string | null;
  operating_hours_note: string | null;
  primary_pickup_spot: string | null;
  whatsapp_number: string | null;
  active_listings_count: number;
}

interface DirectoryFilterOptions {
  q?: string;
  hall?: string;
  status?: string;
}

function applyDirectoryFiltersAndSort(
  items: StorefrontDirectoryItem[],
  options?: DirectoryFilterOptions
): StorefrontDirectoryItem[] {
  const nowMs = Date.now();
  const q = options?.q?.trim().toLowerCase() ?? '';
  const hall = options?.hall?.trim() ?? '';
  const status = options?.status?.trim() ?? '';

  const filtered = items.filter((item) => {
    if (hall && hall !== 'all' && item.hall_slug !== hall) return false;
    if (status === 'open' && (item.store_status ?? 'OPEN_NOW') !== 'OPEN_NOW') return false;
    if (status === 'pre_order' && item.store_status !== 'PRE_ORDER') return false;
    if (status === 'verified' && !item.ug_student_verified) return false;
    if (status === 'featured' && !isFeaturedActive(item.is_featured, item.featured_until, nowMs)) {
      return false;
    }

    if (q) {
      const haystack = [
        item.store_name,
        item.store_description ?? '',
        item.primary_pickup_spot ?? '',
        item.hall_name ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    const aFeatured = isFeaturedActive(a.is_featured, a.featured_until, nowMs) ? 1 : 0;
    const bFeatured = isFeaturedActive(b.is_featured, b.featured_until, nowMs) ? 1 : 0;
    if (aFeatured !== bFeatured) return bFeatured - aFeatured;

    const aOpen = (a.store_status ?? 'OPEN_NOW') === 'OPEN_NOW' ? 1 : 0;
    const bOpen = (b.store_status ?? 'OPEN_NOW') === 'OPEN_NOW' ? 1 : 0;
    if (aOpen !== bOpen) return bOpen - aOpen;

    return a.store_name.localeCompare(b.store_name);
  });
}

function mapFallbackDirectoryItems(
  options?: DirectoryFilterOptions
): StorefrontDirectoryItem[] {
  const items: StorefrontDirectoryItem[] = Object.values(FALLBACK_STOREFRONTS).map((s) => ({
    id: s.id,
    store_name: s.store_name,
    storefront_slug: s.storefront_slug,
    storefront_image_url: resolveStorageImageUrl(s.storefront_image_url),
    store_status: s.store_status,
    is_featured: Boolean(s.is_featured),
    featured_until: s.featured_until ?? null,
    ug_student_verified: s.ug_student_verified,
    hall_name: s.hall_name,
    hall_slug: s.hall_slug,
    store_description: s.store_description,
    operating_hours_note: s.operating_hours_note,
    primary_pickup_spot: s.primary_pickup_spot,
    whatsapp_number: s.whatsapp_number,
    active_listings_count: 1,
  }));

  return applyDirectoryFiltersAndSort(items, options);
}

export async function getStorefrontDirectory(
  options?: DirectoryFilterOptions
): Promise<StorefrontDirectoryItem[]> {
  try {
    if (!isSupabaseConfigured()) {
      return mapFallbackDirectoryItems(options);
    }

    const supabase = await createServerDbClient();
    const sellersQuery = await supabase
      .from('seller_profiles')
      .select(
        'id, user_id, store_name, storefront_slug, store_description, storefront_image_url, store_status, operating_hours_note, primary_pickup_spot, is_featured, featured_until, ug_student_verified, halls!inner(name, slug)'
      )
      .eq('is_approved', true)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(120);

    type DirectorySellerRow = StorefrontSummaryJoinRow & {
      user_id: string;
      store_description?: string | null;
      operating_hours_note?: string | null;
      primary_pickup_spot?: string | null;
    };

    let rawRows: DirectorySellerRow[] = [];
    if (sellersQuery.error) {
      const legacy = await supabase
        .from('seller_profiles')
        .select(
          'id, user_id, store_name, storefront_slug, store_description, storefront_image_url, halls!inner(name, slug)'
        )
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(120);

      if (legacy.error || !legacy.data) {
        logRepositoryError('getStorefrontDirectory', legacy.error ?? sellersQuery.error);
        return [];
      }
      rawRows = legacy.data as unknown as DirectorySellerRow[];
    } else {
      rawRows = (sellersQuery.data ?? []) as unknown as DirectorySellerRow[];
    }

    if (rawRows.length === 0) {
      return [];
    }

    const userIds = Array.from(
      new Set(rawRows.map((r) => r.user_id).filter((id): id is string => Boolean(id)))
    );
    const sellerIds = rawRows.map((r) => r.id);
    const nowIso = new Date().toISOString();

    const [profilesRes, listingsRes] = await Promise.all([
      userIds.length > 0
        ? supabase.from('profiles').select('id, whatsapp_number').in('id', userIds)
        : Promise.resolve({ data: [] as Array<{ id: string; whatsapp_number: string }> }),
      sellerIds.length > 0
        ? supabase
            .from('listings')
            .select('seller_id')
            .in('seller_id', sellerIds)
            .is('deleted_at', null)
            .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
            .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
        : Promise.resolve({ data: [] as Array<{ seller_id: string }> }),
    ]);

    const whatsappMap = new Map<string, string>();
    for (const p of profilesRes.data ?? []) {
      whatsappMap.set(p.id, p.whatsapp_number);
    }

    const listingCountMap = new Map<string, number>();
    for (const l of listingsRes.data ?? []) {
      listingCountMap.set(l.seller_id, (listingCountMap.get(l.seller_id) ?? 0) + 1);
    }

    const mapped: StorefrontDirectoryItem[] = rawRows.map((row) => ({
      id: row.id,
      store_name: row.store_name,
      storefront_slug: row.storefront_slug,
      storefront_image_url: resolveStorageImageUrl(row.storefront_image_url),
      store_status: row.store_status ?? 'OPEN_NOW',
      is_featured: Boolean(row.is_featured),
      featured_until: row.featured_until ?? null,
      ug_student_verified: Boolean(row.ug_student_verified),
      hall_name: row.halls?.name ?? PILOT_HALL.name,
      hall_slug: row.halls?.slug ?? PILOT_HALL.slug,
      store_description: row.store_description ?? null,
      operating_hours_note: row.operating_hours_note ?? null,
      primary_pickup_spot: row.primary_pickup_spot ?? null,
      whatsapp_number: whatsappMap.get(row.user_id) ?? null,
      active_listings_count: listingCountMap.get(row.id) ?? 0,
    }));

    return applyDirectoryFiltersAndSort(mapped, options);
  } catch (err) {
    logRepositoryError('getStorefrontDirectory', err);
    return [];
  }
}

export async function getApprovedStorefronts(
  limit = 10,
  hallSlug?: string
): Promise<StorefrontSummary[]> {
  try {
    if (!isSupabaseConfigured()) {
      return mapFallbackStorefrontSummaries(hallSlug).slice(0, limit);
    }

    const supabase = await createServerDbClient();
    let query = supabase
      .from('seller_profiles')
      .select(
        'id, store_name, storefront_slug, storefront_image_url, store_status, is_featured, featured_until, ug_student_verified, halls!inner(name, slug)'
      )
      .eq('is_approved', true)
      .is('deleted_at', null);

    if (hallSlug && hallSlug !== 'all') {
      query = query.eq('halls.slug', hallSlug);
    }

    let { data, error } = await query
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      let legacyQuery = supabase
        .from('seller_profiles')
        .select('id, store_name, storefront_slug, storefront_image_url, halls!inner(name, slug)')
        .eq('is_approved', true);

      if (hallSlug && hallSlug !== 'all') {
        legacyQuery = legacyQuery.eq('halls.slug', hallSlug);
      }

      const legacy = await legacyQuery
        .order('created_at', { ascending: false })
        .limit(limit);
      data = legacy.data as unknown as typeof data;
      error = legacy.error;
    }

    if (error || !data) {
      if (error) logRepositoryError('getApprovedStorefronts', error);
      return [];
    }

    const rows = data as unknown as StorefrontSummaryJoinRow[];
    const mapped: StorefrontSummary[] = rows.map((row) => ({
      id: row.id,
      store_name: row.store_name,
      storefront_slug: row.storefront_slug,
      storefront_image_url: resolveStorageImageUrl(row.storefront_image_url),
      store_status: row.store_status,
      is_featured: Boolean(row.is_featured),
      featured_until: row.featured_until ?? null,
      ug_student_verified: Boolean(row.ug_student_verified),
      hall_name: row.halls?.name ?? PILOT_HALL.name,
      hall_slug: row.halls?.slug ?? PILOT_HALL.slug,
    }));

    return sortStorefrontSummaries(mapped);
  } catch (err) {
    logRepositoryError('getApprovedStorefronts', err);
    return [];
  }
}
