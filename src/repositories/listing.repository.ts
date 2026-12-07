import { createClient } from '@/lib/supabase/server';
import {
  DEFAULT_CURRENCY,
  DEMO_WHATSAPP_NUMBER,
  isFeaturedActive,
  isSupabaseConfigured,
  PILOT_HALL,
} from '@/lib/constants';
import { resolveStorageImageUrl } from '@/lib/storage-url';
import { logRepositoryError } from '@/lib/db-errors';
import { sanitizeSearchTerm } from '@/lib/utils';
import { getEffectiveAvailabilityStatus } from '@/lib/listing-availability';
import type {
  PublicListingCardDTO,
  MarketplaceSearchParams,
  PaginatedResponse,
} from '@/types/api.types';
import type { ListingAvailabilityStatus, StoreOperatingStatus } from '@/types/database.types';

export interface ListingImageDTO {
  id: string;
  storage_path: string;
  display_order: number;
  is_primary: boolean;
}

export interface ListingDetailDTO extends PublicListingCardDTO {
  seller_id: string;
  category_id: string;
  confirm_before: string | null;
  expires_at: string | null;
  images: ListingImageDTO[];
}

interface ListingCardJoinRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price: number | null;
  price_negotiable: boolean;
  currency: string;
  availability_status: ListingAvailabilityStatus;
  confirm_before: string | null;
  expires_at: string | null;
  created_at: string;
  is_featured?: boolean;
  featured_until?: string | null;
  categories: {
    name: string;
    slug: string;
    icon: string | null;
  } | null;
  seller_profiles: {
    store_name: string;
    storefront_slug: string;
    store_status?: StoreOperatingStatus;
    operating_hours_note?: string | null;
    primary_pickup_spot?: string | null;
    ug_student_verified?: boolean;
    halls: {
      name: string;
      slug: string;
    } | null;
    profiles: {
      whatsapp_number: string;
    } | null;
  } | null;
  listing_images: Array<{
    storage_path: string;
    is_primary: boolean;
  }> | null;
}

interface ListingDetailJoinRow extends ListingCardJoinRow {
  seller_id: string;
  category_id: string;
  listing_images: ListingImageDTO[] | null;
}

const LISTING_CARD_SELECT = `
  id,
  slug,
  title,
  description,
  price,
  price_negotiable,
  currency,
  availability_status,
  confirm_before,
  expires_at,
  created_at,
  is_featured,
  featured_until,
  categories!inner (
    name,
    slug,
    icon
  ),
  seller_profiles!inner (
    store_name,
    storefront_slug,
    is_approved,
    store_status,
    operating_hours_note,
    primary_pickup_spot,
    ug_student_verified,
    halls!inner (
      name,
      slug
    ),
    profiles:user_id (
      whatsapp_number
    )
  ),
  listing_images (
    storage_path,
    is_primary
  )
`;

const LISTING_CARD_SELECT_LEGACY = `
  id,
  slug,
  title,
  description,
  price,
  price_negotiable,
  currency,
  availability_status,
  confirm_before,
  expires_at,
  created_at,
  categories!inner (
    name,
    slug,
    icon
  ),
  seller_profiles!inner (
    store_name,
    storefront_slug,
    is_approved,
    halls!inner (
      name,
      slug
    ),
    profiles:user_id (
      whatsapp_number
    )
  ),
  listing_images (
    storage_path,
    is_primary
  )
`;

function mapRowToCardDTO(item: ListingCardJoinRow): PublicListingCardDTO {
  const rawPrimaryImage =
    item.listing_images?.find((img) => img.is_primary)?.storage_path ??
    item.listing_images?.[0]?.storage_path ??
    null;
  const primaryImage = resolveStorageImageUrl(rawPrimaryImage);

  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    description: item.description,
    price: item.price,
    price_negotiable: item.price_negotiable,
    currency: item.currency ?? DEFAULT_CURRENCY,
    // Derived from the timestamps, not just the stored column: see listing-availability.ts.
    availability_status: getEffectiveAvailabilityStatus(
      item.availability_status,
      item.confirm_before,
      item.expires_at
    ),
    category_name: item.categories?.name ?? 'General',
    category_slug: item.categories?.slug ?? 'general',
    category_icon: item.categories?.icon ?? null,
    seller_store_name: item.seller_profiles?.store_name ?? 'Student Store',
    storefront_slug: item.seller_profiles?.storefront_slug ?? 'store',
    hall_name: item.seller_profiles?.halls?.name ?? PILOT_HALL.name,
    whatsapp_number: item.seller_profiles?.profiles?.whatsapp_number ?? null,
    primary_image_path: primaryImage,
    created_at: item.created_at,
    store_status: item.seller_profiles?.store_status ?? 'OPEN_NOW',
    operating_hours_note: item.seller_profiles?.operating_hours_note ?? null,
    primary_pickup_spot: item.seller_profiles?.primary_pickup_spot ?? null,
    ug_student_verified: Boolean(item.seller_profiles?.ug_student_verified),
    is_featured: Boolean(item.is_featured),
    featured_until: item.featured_until ?? null,
  };
}

function promoteFeaturedListings(cards: PublicListingCardDTO[]): PublicListingCardDTO[] {
  const nowMs = Date.now();
  const featured: PublicListingCardDTO[] = [];
  const standard: PublicListingCardDTO[] = [];
  for (const card of cards) {
    if (isFeaturedActive(card.is_featured, card.featured_until, nowMs)) {
      featured.push(card);
    } else {
      standard.push(card);
    }
  }
  return [...featured, ...standard];
}

// Fallback seed listings for offline / unconfigured preview mode
const FALLBACK_LISTINGS: ListingDetailDTO[] = [
  {
    id: 'cccccccc-0000-0000-0000-000000000001',
    slug: 'hot-jollof-chicken-shito-8f1',
    title: 'Hot Jollof Rice with Grilled Chicken & Shito',
    description:
      'Freshly prepared tasty Ghana jollof rice served hot with spicy grilled chicken thigh, boiled egg and homemade black shito.',
    price: 35.0,
    price_negotiable: false,
    currency: DEFAULT_CURRENCY,
    availability_status: 'AVAILABLE',
    is_featured: true,
    featured_until: null,
    category_name: 'Food & Snacks',
    category_slug: 'food-snacks',
    category_icon: null,
    category_id: '10000000-0000-0000-0000-000000000001',
    seller_id: 'bbbbbbbb-0000-0000-0000-000000000001',
    seller_store_name: "Ama's Kitchen",
    storefront_slug: 'amas-kitchen',
    hall_name: PILOT_HALL.name,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    primary_image_path:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    confirm_before: new Date(Date.now() + 10 * 3600 * 1000).toISOString(),
    expires_at: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
    images: [
      {
        id: 'img-1',
        storage_path:
          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: 'cccccccc-0000-0000-0000-000000000002',
    slug: 'fried-plantain-beans-redred-a4c',
    title: 'Red Red (Beans Stew with Fried Sweet Plantain & Gari)',
    description:
      'Rich slow-cooked black-eyed beans in spiced palm oil stew with fried ripe plantain slices and seasoned gari.',
    price: 25.0,
    price_negotiable: false,
    currency: DEFAULT_CURRENCY,
    availability_status: 'AVAILABLE',
    category_name: 'Food & Snacks',
    category_slug: 'food-snacks',
    category_icon: null,
    category_id: '10000000-0000-0000-0000-000000000001',
    seller_id: 'bbbbbbbb-0000-0000-0000-000000000001',
    seller_store_name: "Ama's Kitchen",
    storefront_slug: 'amas-kitchen',
    hall_name: PILOT_HALL.name,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    primary_image_path:
      'https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=800&q=80',
    confirm_before: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
    expires_at: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    images: [
      {
        id: 'img-2',
        storage_path:
          'https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=800&q=80',
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: 'cccccccc-0000-0000-0000-000000000003',
    slug: 'waakye-combo-wele-egg-b2a',
    title: 'Waakye Combo with Egg, Wele, Fish & Spaghetti',
    description:
      'Hot authentic waakye with talia (spaghetti), gari foto, boiled egg, soft wele, and fried fish with fiery shito.',
    price: 30.0,
    price_negotiable: false,
    currency: DEFAULT_CURRENCY,
    availability_status: 'NEEDS_CONFIRMATION',
    category_name: 'Food & Snacks',
    category_slug: 'food-snacks',
    category_icon: null,
    category_id: '10000000-0000-0000-0000-000000000001',
    seller_id: 'bbbbbbbb-0000-0000-0000-000000000002',
    seller_store_name: 'Vandals Chow',
    storefront_slug: 'vandals-chow',
    hall_name: PILOT_HALL.name,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    primary_image_path:
      'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',
    confirm_before: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    expires_at: new Date(Date.now() + 90 * 60 * 1000).toISOString(),
    created_at: new Date(Date.now() - 10 * 3600 * 1000).toISOString(),
    images: [
      {
        id: 'img-3',
        storage_path:
          'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: 'cccccccc-0000-0000-0000-000000000004',
    slug: 'vintage-thrift-denim-jacket-c7e',
    title: 'Vintage Levi’s Denim Jacket (Oversized, Size L)',
    description:
      'Clean authentic light-wash denim jacket in excellent vintage condition. Fits medium to large oversized.',
    price: 120.0,
    price_negotiable: true,
    currency: DEFAULT_CURRENCY,
    availability_status: 'AVAILABLE',
    category_name: 'Clothing & Accessories',
    category_slug: 'clothing',
    category_icon: null,
    category_id: '10000000-0000-0000-0000-000000000003',
    seller_id: 'bbbbbbbb-0000-0000-0000-000000000003',
    seller_store_name: 'Kofi Vintage Wardrobe',
    storefront_slug: 'kofi-vintage',
    hall_name: PILOT_HALL.name,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    primary_image_path:
      'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80',
    confirm_before: new Date(Date.now() + 144 * 3600 * 1000).toISOString(),
    expires_at: new Date(Date.now() + 168 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    images: [
      {
        id: 'img-4',
        storage_path:
          'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80',
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: 'cccccccc-0000-0000-0000-000000000005',
    slug: 'usb-c-fast-charger-65w-f3d',
    title: 'Baseus 65W GaN Fast Charger (Type-C + USB)',
    description:
      'Brand new high-speed charger suitable for laptops, MacBooks, iPhones, Samsung and tablets. UK plug.',
    price: 180.0,
    price_negotiable: false,
    currency: DEFAULT_CURRENCY,
    availability_status: 'AVAILABLE',
    category_name: 'Electronics',
    category_slug: 'electronics',
    category_icon: null,
    category_id: '10000000-0000-0000-0000-000000000005',
    seller_id: 'bbbbbbbb-0000-0000-0000-000000000004',
    seller_store_name: 'Legon Tech Hub',
    storefront_slug: 'legon-tech-hub',
    hall_name: PILOT_HALL.name,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    primary_image_path:
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
    confirm_before: new Date(Date.now() + 144 * 3600 * 1000).toISOString(),
    expires_at: new Date(Date.now() + 168 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    images: [
      {
        id: 'img-5',
        storage_path:
          'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: 'cccccccc-0000-0000-0000-000000000006',
    slug: 'vanilla-fragrance-mist-d9a',
    title: 'Victoria’s Secret Bare Vanilla Body Mist (250ml)',
    description:
      'Original long-lasting sweet whipped vanilla and soft cashmere mist. Sealed and authentic.',
    price: 95.0,
    price_negotiable: false,
    currency: DEFAULT_CURRENCY,
    availability_status: 'AVAILABLE',
    category_name: 'Personal Care',
    category_slug: 'personal-care',
    category_icon: null,
    category_id: '10000000-0000-0000-0000-000000000004',
    seller_id: 'bbbbbbbb-0000-0000-0000-000000000001',
    seller_store_name: "Ama's Kitchen",
    storefront_slug: 'amas-kitchen',
    hall_name: PILOT_HALL.name,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    primary_image_path:
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80',
    confirm_before: new Date(Date.now() + 144 * 3600 * 1000).toISOString(),
    expires_at: new Date(Date.now() + 168 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    images: [
      {
        id: 'img-6',
        storage_path:
          'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80',
        display_order: 1,
        is_primary: true,
      },
    ],
  },
  {
    id: 'cccccccc-0000-0000-0000-000000000007',
    slug: 'laptop-format-software-install-e1b',
    title: 'Laptop Windows Reinstall, SSD Upgrade & Data Recovery',
    description:
      'On-campus IT support for Jean Nelson AKA Hall students. Full OS install, Microsoft Office setup, and speed tune-ups.',
    price: null,
    price_negotiable: true,
    currency: DEFAULT_CURRENCY,
    availability_status: 'AVAILABLE',
    category_name: 'Services',
    category_slug: 'services',
    category_icon: null,
    category_id: '10000000-0000-0000-0000-000000000006',
    seller_id: 'bbbbbbbb-0000-0000-0000-000000000004',
    seller_store_name: 'Legon Tech Hub',
    storefront_slug: 'legon-tech-hub',
    hall_name: PILOT_HALL.name,
    whatsapp_number: DEMO_WHATSAPP_NUMBER,
    primary_image_path:
      'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80',
    confirm_before: new Date(Date.now() + 288 * 3600 * 1000).toISOString(),
    expires_at: new Date(Date.now() + 336 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    images: [
      {
        id: 'img-7',
        storage_path:
          'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80',
        display_order: 1,
        is_primary: true,
      },
    ],
  },
];

function toSafeInt(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : fallback;
}

export async function getMarketplaceListings(
  params: MarketplaceSearchParams = {}
): Promise<PaginatedResponse<PublicListingCardDTO>> {
  const page = Math.max(1, toSafeInt(params.page, 1));
  const limit = Math.min(50, Math.max(1, toSafeInt(params.limit, 20)));
  const offset = (page - 1) * limit;

  try {
    if (!isSupabaseConfigured()) {
      return filterFallbackListings(params, page, limit);
    }

    const supabase = await createClient();

    const buildQuery = (selectClause: string, filterDeletedStorefront = true) => {
      let query = supabase
        .from('listings')
        .select(selectClause, { count: 'exact' })
        .is('deleted_at', null)
        .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
        .eq('seller_profiles.is_approved', true);

      if (filterDeletedStorefront) {
        query = query.is('seller_profiles.deleted_at', null);
      }

      if (params.category && params.category !== 'all') {
        query = query.eq('categories.slug', params.category);
      }

      if (params.hall && params.hall !== 'all') {
        query = query.eq('seller_profiles.halls.slug', params.hall);
      }

      const searchTerm = params.q ? sanitizeSearchTerm(params.q) : '';
      if (searchTerm.length > 0) {
        query = query.or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
      }

      const nowIso = new Date().toISOString();
      query = query.or(`expires_at.is.null,expires_at.gt.${nowIso}`);

      if (params.sort === 'price_asc') {
        query = query.order('price', { ascending: true, nullsFirst: false });
      } else if (params.sort === 'price_desc') {
        query = query.order('price', { ascending: false, nullsFirst: false });
      } else {
        // Featured first across the whole result set, not just within the
        // fetched page; promoteFeaturedListings below then demotes any whose
        // featured_until lapsed since the last expiry sweep. The legacy schema
        // (filterDeletedStorefront = false) predates is_featured.
        if (filterDeletedStorefront) {
          query = query.order('is_featured', { ascending: false });
        }
        query = query.order('created_at', { ascending: false });
      }

      return query.range(offset, offset + limit - 1);
    };

    let { data, count, error } = await buildQuery(LISTING_CARD_SELECT, true);
    if (error) {
      const legacy = await buildQuery(LISTING_CARD_SELECT_LEGACY, false);
      data = legacy.data;
      count = legacy.count;
      error = legacy.error;
    }

    if (error) {
      logRepositoryError('getMarketplaceListings', error);
      return emptyPage(page, limit);
    }

    const rows = (data ?? []) as unknown as ListingCardJoinRow[];
    const total = count ?? rows.length;
    const mapped = rows.map(mapRowToCardDTO);
    const cards =
      !params.sort || params.sort === 'recent' ? promoteFeaturedListings(mapped) : mapped;

    return {
      data: cards,
      total,
      page,
      limit,
      hasMore: offset + cards.length < total,
    };
  } catch (err) {
    logRepositoryError('getMarketplaceListings', err);
    return emptyPage(page, limit);
  }
}

export async function getListingBySlug(slug: string): Promise<ListingDetailDTO | null> {
  try {
    if (!isSupabaseConfigured()) {
      return FALLBACK_LISTINGS.find((item) => item.slug === slug) ?? null;
    }

    const supabase = await createClient();

    const detailSelect = (withPhase2: boolean) => `
        id,
        slug,
        title,
        description,
        price,
        price_negotiable,
        currency,
        availability_status,
        confirm_before,
        expires_at,
        created_at,
        ${withPhase2 ? 'is_featured, featured_until,' : ''}
        seller_id,
        category_id,
        categories (
          name,
          slug,
          icon
        ),
        seller_profiles (
          store_name,
          storefront_slug,
          ${withPhase2 ? 'store_status, operating_hours_note, primary_pickup_spot, ug_student_verified,' : ''}
          user_id,
          halls (
            name,
            slug
          ),
          profiles:user_id (
            whatsapp_number
          )
        ),
        listing_images (
          id,
          storage_path,
          display_order,
          is_primary
        )
      `;

    let { data, error } = await supabase
      .from('listings')
      .select(detailSelect(true))
      .eq('slug', slug)
      .is('deleted_at', null)
      .single();

    if (error) {
      const legacy = await supabase
        .from('listings')
        .select(detailSelect(false))
        .eq('slug', slug)
        .is('deleted_at', null)
        .single();
      data = legacy.data;
      error = legacy.error;
    }

    if (error || !data) {
      if (error) logRepositoryError('getListingBySlug', error);
      return null;
    }

    const item = data as unknown as ListingDetailJoinRow;
    const images = [...(item.listing_images ?? [])]
      .sort((a, b) => a.display_order - b.display_order)
      .map((img) => {
        const resolvedUrl = resolveStorageImageUrl(img.storage_path);
        return resolvedUrl ? { ...img, storage_path: resolvedUrl } : null;
      })
      .filter((img): img is ListingImageDTO => img !== null);

    return {
      ...mapRowToCardDTO(item),
      seller_id: item.seller_id,
      category_id: item.category_id,
      confirm_before: item.confirm_before,
      expires_at: item.expires_at,
      images,
    };
  } catch (err) {
    logRepositoryError('getListingBySlug', err);
    return null;
  }
}

export async function getListingsByStorefrontSlug(
  storefrontSlug: string,
  includeUnavailable = false
): Promise<PublicListingCardDTO[]> {
  try {
    if (!isSupabaseConfigured()) {
      return FALLBACK_LISTINGS.filter(
        (l) =>
          l.storefront_slug === storefrontSlug &&
          (includeUnavailable ||
            l.availability_status === 'AVAILABLE' ||
            l.availability_status === 'NEEDS_CONFIRMATION')
      );
    }

    const supabase = await createClient();

    const runStoreQuery = (selectClause: string) => {
      let query = supabase
        .from('listings')
        .select(selectClause)
        .eq('seller_profiles.storefront_slug', storefrontSlug)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (!includeUnavailable) {
        // Same rule as the marketplace feed: hide listings whose expiry has
        // passed even if the nightly sweep hasn't marked them EXPIRED yet.
        query = query
          .in('availability_status', ['AVAILABLE', 'NEEDS_CONFIRMATION'])
          .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);
      }
      return query;
    };

    let { data, error } = await runStoreQuery(LISTING_CARD_SELECT);
    if (error) {
      const legacy = await runStoreQuery(LISTING_CARD_SELECT_LEGACY);
      data = legacy.data;
      error = legacy.error;
    }

    if (error || !data) {
      if (error) logRepositoryError('getListingsByStorefrontSlug', error);
      return [];
    }

    const rows = data as unknown as ListingCardJoinRow[];
    return rows.map(mapRowToCardDTO);
  } catch (err) {
    logRepositoryError('getListingsByStorefrontSlug', err);
    return [];
  }
}

function emptyPage(page: number, limit: number): PaginatedResponse<PublicListingCardDTO> {
  return { data: [], total: 0, page, limit, hasMore: false };
}

function filterFallbackListings(
  params: MarketplaceSearchParams,
  page: number,
  limit: number
): PaginatedResponse<PublicListingCardDTO> {
  let filtered = FALLBACK_LISTINGS.filter(
    (item) =>
      item.availability_status === 'AVAILABLE' ||
      item.availability_status === 'NEEDS_CONFIRMATION'
  );

  if (params.category && params.category !== 'all') {
    filtered = filtered.filter((item) => item.category_slug === params.category);
  }

  if (params.q && params.q.trim()) {
    const qLower = params.q.trim().toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.title.toLowerCase().includes(qLower) ||
        (item.description && item.description.toLowerCase().includes(qLower)) ||
        item.seller_store_name.toLowerCase().includes(qLower)
    );
  }

  if (params.sort === 'price_asc') {
    filtered.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
  } else if (params.sort === 'price_desc') {
    filtered.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  } else {
    filtered.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    filtered = promoteFeaturedListings(filtered) as ListingDetailDTO[];
  }

  const total = filtered.length;
  const offset = (page - 1) * limit;
  const paginated = filtered.slice(offset, offset + limit);

  return {
    data: paginated,
    total,
    page,
    limit,
    hasMore: offset + paginated.length < total,
  };
}
