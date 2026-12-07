import { connection } from 'next/server';
import { createServerDbClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/constants';
import { resolveStorageImageUrl } from '@/lib/storage-url';
import { logRepositoryError } from '@/lib/db-errors';

/**
 * What the home page popup needs to show for a paid "Homepage Pop-up Spotlight" (package id hall-banner-blast).
 * Only public storefront/listing fields: nothing from the campaign row
 * (amount, payment reference, admin notes) leaves the server.
 */
export interface SponsoredBanner {
  campaignId: string;
  endsAt: string;
  storeName: string;
  storefrontSlug: string;
  storeImageUrl: string | null;
  storeDescription: string | null;
  hallName: string | null;
  product: {
    title: string;
    slug: string;
    price: number | null;
    currency: string;
    priceNegotiable: boolean;
    imageUrl: string | null;
  } | null;
}

interface BannerCampaignRow {
  id: string;
  ends_at: string;
  seller_profiles: {
    id: string;
    store_name: string;
    storefront_slug: string;
    storefront_image_url: string | null;
    store_description: string | null;
    is_approved: boolean;
    deleted_at: string | null;
    halls: { name: string } | null;
  } | null;
}

interface BannerListingRow {
  title: string;
  slug: string;
  price: number | null;
  currency: string;
  price_negotiable: boolean;
  is_featured: boolean;
  listing_images: Array<{ storage_path: string; is_primary: boolean }> | null;
}

/**
 * Returns one live hall-banner campaign, or null. When several are live they
 * take turns: one is picked at random per request.
 *
 * ad_campaigns is admin-only under RLS, so this relies on the service-role
 * client that createServerDbClient() returns on the server.
 */
export async function getActiveSponsoredBanner(): Promise<SponsoredBanner | null> {
  if (!isSupabaseConfigured()) return null;

  // Request-time only: depends on the current time and Math.random().
  await connection();
  const nowIso = new Date().toISOString();

  try {
    const db = await createServerDbClient();
    const { data, error } = await db
      .from('ad_campaigns')
      .select(
        `id, ends_at,
         seller_profiles:seller_id (
           id, store_name, storefront_slug, storefront_image_url,
           store_description, is_approved, deleted_at,
           halls:hall_id ( name )
         )`
      )
      .eq('target_type', 'hall_banner')
      // 'scheduled' too: the nightly cron flips it to 'active', but the
      // seller has paid from starts_at, so honour the window right away.
      .in('status', ['active', 'scheduled'])
      .lte('starts_at', nowIso)
      .gt('ends_at', nowIso)
      .limit(10);

    if (error) {
      logRepositoryError('getActiveSponsoredBanner', error);
      return null;
    }

    const live = ((data ?? []) as unknown as BannerCampaignRow[]).filter(
      (row) =>
        row.seller_profiles?.is_approved && !row.seller_profiles.deleted_at
    );
    if (live.length === 0) return null;

    const campaign = live[Math.floor(Math.random() * live.length)];
    const store = campaign.seller_profiles!;

    // Show one of the store's live products: a featured one first, else the newest.
    const { data: listingRows, error: listingError } = await db
      .from('listings')
      .select(
        'title, slug, price, currency, price_negotiable, is_featured, listing_images(storage_path, is_primary)'
      )
      .eq('seller_id', store.id)
      .eq('availability_status', 'AVAILABLE')
      .or(`confirm_before.is.null,confirm_before.gt.${new Date().toISOString()}`)
      .is('deleted_at', null)
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1);

    if (listingError)
      logRepositoryError('getActiveSponsoredBanner.listing', listingError);
    const listing = (listingRows?.[0] ?? null) as BannerListingRow | null;

    return {
      campaignId: campaign.id,
      endsAt: campaign.ends_at,
      storeName: store.store_name,
      storefrontSlug: store.storefront_slug,
      storeImageUrl: resolveStorageImageUrl(store.storefront_image_url),
      storeDescription: store.store_description,
      hallName: store.halls?.name ?? null,
      product: listing
        ? {
            title: listing.title,
            slug: listing.slug,
            price: listing.price,
            currency: listing.currency,
            priceNegotiable: listing.price_negotiable,
            imageUrl: resolveStorageImageUrl(
              listing.listing_images?.find((img) => img.is_primary)
                ?.storage_path ??
                listing.listing_images?.[0]?.storage_path ??
                null
            ),
          }
        : null,
    };
  } catch (err) {
    logRepositoryError('getActiveSponsoredBanner', err);
    return null;
  }
}
