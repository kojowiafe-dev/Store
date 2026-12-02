import { PILOT_HALL } from './constants.ts';
import { sanitizeHallSlug } from './ad-lifecycle.ts';
import type {
  AdCampaignStatus,
  AdTargetType,
  AdminRole,
  ListingAvailabilityStatus,
  ReportReason,
  ReportStatus,
} from '@/types/database.types';

export interface DemoAdminMember {
  id: string;
  email: string;
  display_name: string;
  whatsapp_number: string;
  role: AdminRole;
  password: string;
  is_primary?: boolean;
  created_at: string;
}

export interface DemoCategory {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  sort_order: number;
  default_expiry_hours: number | null;
  default_confirm_lead_hours: number | null;
  is_active: boolean;
}

export interface DemoActivityEvent {
  id: string;
  category: 'moderation' | 'listings' | 'ads' | 'stores' | 'system';
  event_type: string;
  summary: string;
  actor: string;
  created_at: string;
}

export interface DemoHall {
  id: string;
  name: string;
  slug: string;
  university_name: string;
  is_active: boolean;
  created_at: string;
}

export interface DemoSeller {
  id: string;
  store_name: string;
  storefront_slug: string;
  hall_id: string;
  hall_name: string;
  display_name: string;
  whatsapp_number: string;
  is_approved: boolean;
  ug_student_verified: boolean;
  is_featured: boolean;
  featured_starts_at: string | null;
  featured_until: string | null;
  deleted_at: string | null;
  scheduled_purge_at: string | null;
  created_at: string;
}

export interface DemoListing {
  id: string;
  slug: string;
  title: string;
  price: number | null;
  currency: string;
  availability_status: ListingAvailabilityStatus;
  seller_id: string;
  store_name: string;
  storefront_slug: string;
  is_featured: boolean;
  featured_starts_at: string | null;
  featured_until: string | null;
  deleted_at?: string | null;
  created_at: string;
}

export interface DemoAdCampaign {
  id: string;
  package_id: string;
  package_name: string;
  target_type: AdTargetType;
  seller_id: string;
  seller_name: string;
  storefront_slug: string;
  seller_whatsapp: string;
  listing_id: string | null;
  listing_title: string | null;
  listing_slug: string | null;
  hall_id: string | null;
  hall_name: string | null;
  amount_ghs: number;
  payment_method: string;
  payment_reference: string | null;
  status: AdCampaignStatus;
  starts_at: string;
  ends_at: string;
  reverted_at: string | null;
  revert_reason: string | null;
  notes: string | null;
  created_at: string;
}

export interface DemoReport {
  id: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  listing_id: string;
  listing_title: string;
  listing_slug: string;
  listing_status: ListingAvailabilityStatus;
  created_at: string;
  reviewed_at: string | null;
}

interface AdminDemoState {
  halls: DemoHall[];
  sellers: DemoSeller[];
  listings: DemoListing[];
  campaigns: DemoAdCampaign[];
  reports: DemoReport[];
  admins: DemoAdminMember[];
  categories: DemoCategory[];
  activities: DemoActivityEvent[];
  whatsappTaps: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function createInitialState(): AdminDemoState {
  const now = Date.now();
  return {
    halls: [
      {
        id: PILOT_HALL.id,
        name: PILOT_HALL.name,
        slug: PILOT_HALL.slug,
        university_name: 'University of Ghana',
        is_active: true,
        created_at: new Date(now - 30 * DAY_MS).toISOString(),
      },
      {
        id: '00000000-0000-0000-0000-000000000011',
        name: 'Elizabeth Frances Sey Hall',
        slug: 'elizabeth-frances-sey-hall',
        university_name: 'University of Ghana',
        is_active: true,
        created_at: new Date(now - 14 * DAY_MS).toISOString(),
      },
      {
        id: '00000000-0000-0000-0000-000000000012',
        name: 'Hilla Limann Hall',
        slug: 'hilla-limann-hall',
        university_name: 'University of Ghana',
        is_active: false,
        created_at: new Date(now - 7 * DAY_MS).toISOString(),
      },
    ],
    sellers: [
      {
        id: 'bbbbbbbb-0000-0000-0000-000000000001',
        store_name: "Ama's Kitchen",
        storefront_slug: 'amas-kitchen',
        hall_id: PILOT_HALL.id,
        hall_name: PILOT_HALL.name,
        display_name: 'Ama Osei',
        whatsapp_number: '+233547226840',
        is_approved: true,
        ug_student_verified: true,
        is_featured: true,
        featured_starts_at: new Date(now - 2 * DAY_MS).toISOString(),
        featured_until: new Date(now + 5 * DAY_MS).toISOString(),
        deleted_at: null,
        scheduled_purge_at: null,
        created_at: new Date(now - 20 * DAY_MS).toISOString(),
      },
      {
        id: 'bbbbbbbb-0000-0000-0000-000000000002',
        store_name: 'Vandals Chow',
        storefront_slug: 'vandals-chow',
        hall_id: PILOT_HALL.id,
        hall_name: PILOT_HALL.name,
        display_name: 'Kwame Mensah',
        whatsapp_number: '+233547226840',
        is_approved: true,
        ug_student_verified: true,
        is_featured: false,
        featured_starts_at: null,
        featured_until: null,
        deleted_at: null,
        scheduled_purge_at: null,
        created_at: new Date(now - 15 * DAY_MS).toISOString(),
      },
      {
        id: 'bbbbbbbb-0000-0000-0000-000000000003',
        store_name: 'Kofi Vintage Wardrobe',
        storefront_slug: 'kofi-vintage',
        hall_id: PILOT_HALL.id,
        hall_name: PILOT_HALL.name,
        display_name: 'Kofi Addo',
        whatsapp_number: '+233547226840',
        is_approved: true,
        ug_student_verified: true,
        is_featured: false,
        featured_starts_at: null,
        featured_until: null,
        deleted_at: null,
        scheduled_purge_at: null,
        created_at: new Date(now - 10 * DAY_MS).toISOString(),
      },
      {
        id: 'bbbbbbbb-0000-0000-0000-000000000004',
        store_name: 'Legon Tech Hub',
        storefront_slug: 'legon-tech-hub',
        hall_id: PILOT_HALL.id,
        hall_name: PILOT_HALL.name,
        display_name: 'David Boateng',
        whatsapp_number: '+233547226840',
        is_approved: true,
        ug_student_verified: false,
        is_featured: false,
        featured_starts_at: null,
        featured_until: null,
        deleted_at: null,
        scheduled_purge_at: null,
        created_at: new Date(now - 6 * DAY_MS).toISOString(),
      },
      {
        id: 'bbbbbbbb-0000-0000-0000-000000000005',
        store_name: 'Nana Sobolo & Bites',
        storefront_slug: 'nana-sobolo-bites',
        hall_id: '00000000-0000-0000-0000-000000000011',
        hall_name: 'Elizabeth Frances Sey Hall',
        display_name: 'Nana Yaa',
        whatsapp_number: '+233547226840',
        is_approved: false,
        ug_student_verified: true,
        is_featured: false,
        featured_starts_at: null,
        featured_until: null,
        deleted_at: null,
        scheduled_purge_at: null,
        created_at: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      },
    ],
    listings: [
      {
        id: 'cccccccc-0000-0000-0000-000000000001',
        slug: 'hot-jollof-chicken-shito-8f1',
        title: 'Hot Jollof Rice with Grilled Chicken & Shito',
        price: 35,
        currency: 'GHS',
        availability_status: 'AVAILABLE',
        seller_id: 'bbbbbbbb-0000-0000-0000-000000000001',
        store_name: "Ama's Kitchen",
        storefront_slug: 'amas-kitchen',
        is_featured: true,
        featured_starts_at: new Date(now - 2 * DAY_MS).toISOString(),
        featured_until: new Date(now + 18 * 60 * 60 * 1000).toISOString(),
        created_at: new Date(now - 3 * DAY_MS).toISOString(),
      },
      {
        id: 'cccccccc-0000-0000-0000-000000000002',
        slug: 'waakye-special-pack-2a4',
        title: 'Loaded Waakye Special Pack with Wele & Egg',
        price: 30,
        currency: 'GHS',
        availability_status: 'AVAILABLE',
        seller_id: 'bbbbbbbb-0000-0000-0000-000000000002',
        store_name: 'Vandals Chow',
        storefront_slug: 'vandals-chow',
        is_featured: false,
        featured_starts_at: null,
        featured_until: null,
        created_at: new Date(now - 2 * DAY_MS).toISOString(),
      },
      {
        id: 'cccccccc-0000-0000-0000-000000000003',
        slug: 'vintage-denim-jacket-9b2',
        title: 'Oversized Vintage Denim Jacket (Size M/L)',
        price: 140,
        currency: 'GHS',
        availability_status: 'NEEDS_CONFIRMATION',
        seller_id: 'bbbbbbbb-0000-0000-0000-000000000003',
        store_name: 'Kofi Vintage Wardrobe',
        storefront_slug: 'kofi-vintage',
        is_featured: false,
        featured_starts_at: null,
        featured_until: null,
        created_at: new Date(now - 5 * DAY_MS).toISOString(),
      },
      {
        id: 'cccccccc-0000-0000-0000-000000000005',
        slug: 'usb-c-fast-charger-65w-f3d',
        title: 'Baseus 65W GaN Fast Charger (Type-C + USB)',
        price: 180,
        currency: 'GHS',
        availability_status: 'AVAILABLE',
        seller_id: 'bbbbbbbb-0000-0000-0000-000000000004',
        store_name: 'Legon Tech Hub',
        storefront_slug: 'legon-tech-hub',
        is_featured: false,
        featured_starts_at: null,
        featured_until: null,
        created_at: new Date(now - 1 * DAY_MS).toISOString(),
      },
    ],
    campaigns: [
      {
        id: 'dddddddd-0000-0000-0000-000000000001',
        package_id: 'storefront-spotlight',
        package_name: 'Top Storefront Spotlight',
        target_type: 'storefront',
        seller_id: 'bbbbbbbb-0000-0000-0000-000000000001',
        seller_name: "Ama's Kitchen",
        storefront_slug: 'amas-kitchen',
        seller_whatsapp: '+233547226840',
        listing_id: null,
        listing_title: null,
        listing_slug: null,
        hall_id: PILOT_HALL.id,
        hall_name: PILOT_HALL.name,
        amount_ghs: 50,
        payment_method: 'MTN MoMo',
        payment_reference: 'MOMO-2611-8491',
        status: 'active',
        starts_at: new Date(now - 2 * DAY_MS).toISOString(),
        ends_at: new Date(now + 5 * DAY_MS).toISOString(),
        reverted_at: null,
        revert_reason: null,
        notes: 'Paid via MoMo for Week 4 hall spotlight.',
        created_at: new Date(now - 2 * DAY_MS).toISOString(),
      },
      {
        id: 'dddddddd-0000-0000-0000-000000000002',
        package_id: 'product-boost',
        package_name: 'Featured Product Boost',
        target_type: 'listing',
        seller_id: 'bbbbbbbb-0000-0000-0000-000000000001',
        seller_name: "Ama's Kitchen",
        storefront_slug: 'amas-kitchen',
        seller_whatsapp: '+233547226840',
        listing_id: 'cccccccc-0000-0000-0000-000000000001',
        listing_title: 'Hot Jollof Rice with Grilled Chicken & Shito',
        listing_slug: 'hot-jollof-chicken-shito-8f1',
        hall_id: PILOT_HALL.id,
        hall_name: PILOT_HALL.name,
        amount_ghs: 25,
        payment_method: 'MTN MoMo',
        payment_reference: 'MOMO-2611-7712',
        status: 'active',
        starts_at: new Date(now - 2 * DAY_MS).toISOString(),
        ends_at: new Date(now + 18 * 60 * 60 * 1000).toISOString(),
        reverted_at: null,
        revert_reason: null,
        notes: 'Expiring within 24h — send renewal ping on WhatsApp.',
        created_at: new Date(now - 2 * DAY_MS).toISOString(),
      },
      {
        id: 'dddddddd-0000-0000-0000-000000000003',
        package_id: 'hall-banner-blast',
        package_name: 'Hall Hero Banner Ad',
        target_type: 'storefront',
        seller_id: 'bbbbbbbb-0000-0000-0000-000000000004',
        seller_name: 'Legon Tech Hub',
        storefront_slug: 'legon-tech-hub',
        seller_whatsapp: '+233547226840',
        listing_id: null,
        listing_title: null,
        listing_slug: null,
        hall_id: PILOT_HALL.id,
        hall_name: PILOT_HALL.name,
        amount_ghs: 90,
        payment_method: 'Telecel Cash',
        payment_reference: 'TC-2611-3104',
        status: 'scheduled',
        starts_at: new Date(now + 6 * 60 * 60 * 1000).toISOString(),
        ends_at: new Date(now + 7 * DAY_MS + 6 * 60 * 60 * 1000).toISOString(),
        reverted_at: null,
        revert_reason: null,
        notes: 'Scheduled for weekend exam prep promo.',
        created_at: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
      },
    ],
    reports: [
      {
        id: 'eeeeeeee-0000-0000-0000-000000000001',
        reason: 'already_sold',
        details: 'Seller mentioned this denim jacket batch sold out yesterday evening.',
        status: 'pending',
        listing_id: 'cccccccc-0000-0000-0000-000000000003',
        listing_title: 'Oversized Vintage Denim Jacket (Size M/L)',
        listing_slug: 'vintage-denim-jacket-9b2',
        listing_status: 'NEEDS_CONFIRMATION',
        created_at: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
        reviewed_at: null,
      },
    ],
    whatsappTaps: 42,
    admins: [
      {
        id: 'admin-super-primary',
        email: (process.env.ADMIN_PORTAL_EMAIL ?? 'admin@campusstore.ug').trim().toLowerCase(),
        display_name: 'Campus Store Super Admin',
        whatsapp_number: process.env.NEXT_PUBLIC_ADMIN_WHATSAPP ?? '+233547226840',
        role: 'super_admin',
        password: process.env.ADMIN_PORTAL_PASSWORD ?? 'CampusAdmin#2026',
        is_primary: true,
        created_at: new Date(now - 30 * DAY_MS).toISOString(),
      },
      {
        id: 'admin-hall-coord-1',
        email: 'coordinator@campusstore.ug',
        display_name: 'Jean Nelson Hall Coordinator',
        whatsapp_number: '+233547226840',
        role: 'admin',
        password: 'HallCoord#2026',
        is_primary: false,
        created_at: new Date(now - 10 * DAY_MS).toISOString(),
      },
    ],
    categories: [
      {
        id: '10000000-0000-0000-0000-000000000001',
        name: 'Food & Snacks',
        slug: 'food-snacks',
        icon: 'food-snacks',
        sort_order: 10,
        default_expiry_hours: 12,
        default_confirm_lead_hours: 2,
        is_active: true,
      },
      {
        id: 'c1000000-0000-0000-0000-000000000002',
        name: 'Groceries',
        slug: 'groceries',
        icon: 'groceries',
        sort_order: 20,
        default_expiry_hours: 48,
        default_confirm_lead_hours: 6,
        is_active: true,
      },
      {
        id: 'c1000000-0000-0000-0000-000000000003',
        name: 'Clothing & Accessories',
        slug: 'clothing',
        icon: 'clothing',
        sort_order: 30,
        default_expiry_hours: 168,
        default_confirm_lead_hours: 24,
        is_active: true,
      },
      {
        id: 'c1000000-0000-0000-0000-000000000004',
        name: 'Personal Care',
        slug: 'personal-care',
        icon: 'personal-care',
        sort_order: 40,
        default_expiry_hours: 168,
        default_confirm_lead_hours: 24,
        is_active: true,
      },
      {
        id: 'c1000000-0000-0000-0000-000000000005',
        name: 'Electronics',
        slug: 'electronics',
        icon: 'electronics',
        sort_order: 50,
        default_expiry_hours: 168,
        default_confirm_lead_hours: 24,
        is_active: true,
      },
      {
        id: 'c1000000-0000-0000-0000-000000000006',
        name: 'Services',
        slug: 'services',
        icon: 'services',
        sort_order: 60,
        default_expiry_hours: 336,
        default_confirm_lead_hours: 48,
        is_active: true,
      },
    ],
    activities: [
      {
        id: 'act-1',
        category: 'ads',
        event_type: 'ad_activated',
        summary: "Activated Top Storefront Spotlight (GH₵50) for Ama's Kitchen",
        actor: 'admin@campusstore.ug',
        created_at: new Date(now - 2 * DAY_MS).toISOString(),
      },
      {
        id: 'act-2',
        category: 'stores',
        event_type: 'store_registered',
        summary: 'Nana Sobolo & Bites registered in Elizabeth Frances Sey Hall (pending approval)',
        actor: 'Nana Yaa',
        created_at: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'act-3',
        category: 'moderation',
        event_type: 'reported',
        summary: 'Buyer reported "Oversized Vintage Denim Jacket" as already_sold',
        actor: 'Community Buyer',
        created_at: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
      },
    ],
  };
}

const globalForDemo = globalThis as typeof globalThis & {
  __campusStoreAdminDemo?: AdminDemoState;
};

export function getAdminDemoState(): AdminDemoState {
  if (!globalForDemo.__campusStoreAdminDemo) {
    globalForDemo.__campusStoreAdminDemo = createInitialState();
  }
  return globalForDemo.__campusStoreAdminDemo;
}

export function syncDemoAdCampaigns(nowMs = Date.now()) {
  const state = getAdminDemoState();
  let activatedCount = 0;
  let expiredCount = 0;
  let clearedTargetsCount = 0;

  for (const campaign of state.campaigns) {
    if (campaign.status === 'reverted') continue;
    const startMs = Date.parse(campaign.starts_at);
    const endMs = Date.parse(campaign.ends_at);

    if (campaign.status === 'scheduled' && startMs <= nowMs && endMs > nowMs) {
      campaign.status = 'active';
      activatedCount += 1;
    } else if (campaign.status === 'active' && endMs <= nowMs) {
      campaign.status = 'expired';
      expiredCount += 1;
    }
  }

  // Sync featured flags on sellers & listings from active campaigns
  for (const seller of state.sellers) {
    const activeStoreCampaigns = state.campaigns.filter(
      (c) =>
        c.status === 'active' &&
        c.target_type !== 'listing' &&
        c.seller_id === seller.id &&
        Date.parse(c.ends_at) > nowMs
    );
    if (activeStoreCampaigns.length > 0) {
      const latest = activeStoreCampaigns.sort(
        (a, b) => Date.parse(b.ends_at) - Date.parse(a.ends_at)
      )[0];
      seller.is_featured = true;
      seller.featured_starts_at = latest.starts_at;
      seller.featured_until = latest.ends_at;
    } else if (seller.featured_until && Date.parse(seller.featured_until) <= nowMs) {
      if (seller.is_featured) clearedTargetsCount += 1;
      seller.is_featured = false;
      seller.featured_starts_at = null;
      seller.featured_until = null;
    }
  }

  for (const listing of state.listings) {
    const activeListingCampaigns = state.campaigns.filter(
      (c) =>
        c.status === 'active' &&
        c.target_type === 'listing' &&
        c.listing_id === listing.id &&
        Date.parse(c.ends_at) > nowMs
    );
    if (activeListingCampaigns.length > 0) {
      const latest = activeListingCampaigns.sort(
        (a, b) => Date.parse(b.ends_at) - Date.parse(a.ends_at)
      )[0];
      listing.is_featured = true;
      listing.featured_starts_at = latest.starts_at;
      listing.featured_until = latest.ends_at;
    } else if (listing.featured_until && Date.parse(listing.featured_until) <= nowMs) {
      if (listing.is_featured) clearedTargetsCount += 1;
      listing.is_featured = false;
      listing.featured_starts_at = null;
      listing.featured_until = null;
    }
  }

  return { activatedCount, expiredCount, clearedTargetsCount };
}

export function createDemoHall(input: { name: string; slug?: string; isActive?: boolean }) {
  const state = getAdminDemoState();
  const cleanName = input.name.trim();
  const cleanSlug = sanitizeHallSlug(input.slug?.trim() || cleanName);
  if (state.halls.some((h) => h.slug === cleanSlug)) {
    return { error: `A hall with slug "${cleanSlug}" already exists.` };
  }
  const hall: DemoHall = {
    id: `hall-${crypto.randomUUID()}`,
    name: cleanName,
    slug: cleanSlug,
    university_name: 'University of Ghana',
    is_active: input.isActive ?? true,
    created_at: new Date().toISOString(),
  };
  state.halls.unshift(hall);
  return { hall };
}

export function verifyDemoAdminCredentials(
  email: string,
  password: string
): DemoAdminMember | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !password) return null;
  const state = getAdminDemoState();
  return (
    state.admins.find(
      (a) => a.email.trim().toLowerCase() === normalized && a.password === password
    ) ?? null
  );
}

export function recordDemoActivity(
  category: DemoActivityEvent['category'],
  eventType: string,
  summary: string,
  actor = 'admin@campusstore.ug'
): void {
  const state = getAdminDemoState();
  state.activities.unshift({
    id: `act-${crypto.randomUUID()}`,
    category,
    event_type: eventType,
    summary,
    actor,
    created_at: new Date().toISOString(),
  });
  if (state.activities.length > 60) {
    state.activities = state.activities.slice(0, 60);
  }
}

export function purgeExpiredDemoStorefronts(nowMs = Date.now()): number {
  const state = getAdminDemoState();
  const dueSellers = state.sellers.filter(
    (s) =>
      Boolean(s.deleted_at) &&
      Boolean(s.scheduled_purge_at) &&
      Date.parse(s.scheduled_purge_at!) <= nowMs
  );

  if (dueSellers.length === 0) return 0;

  const dueSellerIds = new Set(dueSellers.map((s) => s.id));
  const removedListingIds = new Set(
    state.listings.filter((l) => dueSellerIds.has(l.seller_id)).map((l) => l.id)
  );

  state.listings = state.listings.filter((l) => !dueSellerIds.has(l.seller_id));
  state.campaigns = state.campaigns.filter((c) => !dueSellerIds.has(c.seller_id));
  state.reports = state.reports.filter((r) => !removedListingIds.has(r.listing_id));
  state.sellers = state.sellers.filter((s) => !dueSellerIds.has(s.id));

  for (const s of dueSellers) {
    recordDemoActivity(
      'stores',
      'store_auto_purged',
      `Auto-purged storefront "${s.store_name}" after 10-day trash retention`,
      'System Cron'
    );
  }

  return dueSellers.length;
}
