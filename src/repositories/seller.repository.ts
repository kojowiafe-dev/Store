import { createServerDbClient } from '@/lib/supabase/server';
import { isFeaturedActive, isSupabaseConfigured, PILOT_HALL } from '@/lib/constants';
import { resolveStorageImageUrl } from '@/lib/storage-url';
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
  whatsapp_number: string;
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
    whatsapp_number: '+233501234567',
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
    whatsapp_number: '+233509876543',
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
    whatsapp_number: '+233541112233',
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
    whatsapp_number: '+233203334455',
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
      return FALLBACK_STOREFRONTS[slug] ?? null;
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
      whatsapp_number: data.profiles?.whatsapp_number ?? '+233501234567',
      seller_display_name: data.profiles?.display_name ?? data.store_name,
      user_id: data.user_id,
    };
  } catch {
    return FALLBACK_STOREFRONTS[slug] ?? null;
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
      return mapFallbackStorefrontSummaries(hallSlug).slice(0, limit);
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
  } catch {
    return mapFallbackStorefrontSummaries(hallSlug).slice(0, limit);
  }
}
