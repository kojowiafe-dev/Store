import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/constants';
import { getActiveCategories } from '@/repositories/category.repository';
import { getApprovedStorefronts } from '@/repositories/seller.repository';
import { getMarketplaceListings } from '@/repositories/listing.repository';

// The listing query reads the request's cookies, which can't happen during the
// build-time prerender. Render per request so the sitemap reflects live data.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 1,
    },
    {
      url: `${siteUrl}/stores`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/seller/promote`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.5,
    },
  ];

  try {
    const [categories, storefronts, listingsResult] = await Promise.all([
      getActiveCategories(),
      getApprovedStorefronts(100),
      getMarketplaceListings({ limit: 50 }),
    ]);

    for (const cat of categories) {
      entries.push({
        url: `${siteUrl}/categories/${cat.slug}`,
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.7,
      });
    }

    for (const store of storefronts) {
      entries.push({
        url: `${siteUrl}/store/${store.storefront_slug}`,
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.8,
      });
    }

    for (const listing of listingsResult.data) {
      entries.push({
        url: `${siteUrl}/listings/${listing.slug}`,
        lastModified: new Date(listing.created_at),
        changeFrequency: 'daily',
        priority: 0.8,
      });
    }
  } catch {
    // Gracefully return base entries if data lookup fails during static build
  }

  return entries;
}
