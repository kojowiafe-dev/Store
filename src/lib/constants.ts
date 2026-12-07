export const PLATFORM_NAME = process.env.NEXT_PUBLIC_PLATFORM_NAME ?? 'Campus Store';
export const CAMPUS_NAME = process.env.NEXT_PUBLIC_CAMPUS_NAME ?? 'University of Ghana';

export const PILOT_HALL = {
  id: '00000000-0000-0000-0000-000000000010',
  name: 'Jean Nelson AKA Hall',
  shortName: 'Jean Nelson AKA',
  slug: process.env.NEXT_PUBLIC_DEFAULT_HALL_SLUG ?? 'jean-nelson-aka-hall',
} as const;

export const UG_STUDENT_EMAIL_DOMAIN = '@st.ug.edu.gh';

export function isUgStudentEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith(UG_STUDENT_EMAIL_DOMAIN);
}

export const PRESET_PICKUP_SPOTS = [
  "Jean Nelson Porter's Lodge",
  'Jean Nelson Block A Common Room',
  'Jean Nelson Block B Common Room',
  'Jean Nelson Block C Common Room',
  'Jean Nelson Block D Common Room',
  'Jean Nelson Bush Canteen Walkway',
  'Balme Library Drop-off',
  'Room Delivery (Inside Hall)',
] as const;

export const STORE_STATUS_META = {
  OPEN_NOW: {
    label: 'Open Now',
    shortLabel: 'Open',
    description: 'Available & taking WhatsApp orders right now',
  },
  PRE_ORDER: {
    label: 'Pre-Order',
    shortLabel: 'Pre-Order',
    description: 'Taking advance orders for the next batch',
  },
  CLOSED: {
    label: 'Closed',
    shortLabel: 'Closed',
    description: 'Closed for now — message for next restock',
  },
} as const;

export const DEFAULT_CURRENCY = 'GHS';
export const MAX_LISTING_PHOTOS = 3;
export const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
export const STORAGE_BUCKET_PRODUCT_IMAGES = 'product-images';

// The admin/support WhatsApp line (ad booking, "Message Admin"), from
// NEXT_PUBLIC_ADMIN_WHATSAPP (set in Vercel). No hard-coded fallback: if it is
// missing, admin links open WhatsApp's contact picker (wa.me/?text=…) instead
// of silently messaging some old number.
export const ADMIN_WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP?.trim() ?? '';

/**
 * Placeholder number for demo/fallback data and seeds. Deliberately
 * unroutable (no Ghanaian network uses a 00 prefix), so a tap on "Chat" in
 * demo mode can never message a real person.
 */
export const DEMO_WHATSAPP_NUMBER = '+233000000000';

export interface AdPackage {
  id: string;
  name: string;
  badge: string;
  priceGhs: number;
  durationLabel: string;
  summary: string;
  perks: string[];
  popular?: boolean;
}

// Single source of truth for ad packages: the seller promote page, the admin
// "record payment" form, the dashboard banner and the per-listing boost link
// all read their names and prices from here. Each perk must describe what the
// code actually does (see promoteFeaturedListings, sortStorefrontSummaries and
// SponsoredPopup), so sellers get exactly what they pay for.
export const AD_PACKAGES: AdPackage[] = [
  {
    id: 'product-boost',
    name: 'Featured Product Boost',
    badge: 'Quick Sales',
    priceGhs: 10,
    durationLabel: '3 Days',
    summary: 'Put one item at the top of the Campus Finds feed, with a Featured badge.',
    perks: [
      'Shown first in the Campus Finds feed',
      'Featured badge on the item’s card',
      'Can appear in the homepage photo tile',
    ],
  },
  {
    id: 'storefront-spotlight',
    name: 'Top Storefront Spotlight',
    badge: 'Most Popular',
    priceGhs: 20,
    durationLabel: '7 Days',
    summary: 'Put your store first in the Hall Storefronts strip, with a Featured badge.',
    perks: [
      'First position in the homepage Hall Storefronts strip',
      'Featured badge on your store in the stores directory',
      'Runs for a full week',
    ],
    popular: true,
  },
  {
    id: 'hall-banner-blast',
    name: 'Homepage Pop-up Spotlight',
    badge: 'Maximum Reach',
    priceGhs: 40,
    durationLabel: '7 Days',
    summary: 'A small card that shows your item or store to everyone who opens the Campus Store homepage.',
    perks: [
      'Appears a few seconds after a visitor opens the homepage',
      'Closable with one tap, so it never gets in the way',
      'Also puts your store first in the Hall Storefronts strip',
    ],
  },
];

/** Package by id (throws on an unknown id, so a typo can't price an ad at 0). */
export function getAdPackage(id: string): AdPackage {
  const pkg = AD_PACKAGES.find((p) => p.id === id);
  if (!pkg) throw new Error(`Unknown ad package: ${id}`);
  return pkg;
}

/** Cheapest package price, for "From GH₵…" labels. */
export const AD_PRICE_FROM_GHS = Math.min(...AD_PACKAGES.map((p) => p.priceGhs));

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, '');
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return vercelUrl.startsWith('http') ? vercelUrl.replace(/\/+$/, '') : `https://${vercelUrl.replace(/\/+$/, '')}`;
  }
  return 'http://localhost:3000';
}

export function isFeaturedActive(
  isFeatured?: boolean | null,
  featuredUntil?: string | null,
  nowMs = Date.now()
): boolean {
  if (!isFeatured) return false;
  if (!featuredUntil) return true;
  const parsed = Date.parse(featuredUntil);
  return Number.isFinite(parsed) && parsed > nowMs;
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return false;
  if (url.includes('your-project-ref') || key.includes('your-anon-key')) return false;
  return true;
}

export function getErrorMessage(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return fallback;
}
