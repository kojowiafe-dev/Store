/**
 * Curated photos for the home page's tall hero tile when no seller has paid
 * for the Spotlight. Each one links to the category it shows, so the tile is
 * a doorway into the feed rather than a fake product.
 *
 * Rules for adding one: an images.unsplash.com photo (allowed in
 * next.config `images.remotePatterns`), no visible brand logos, and a
 * `category` slug that exists in the `categories` table.
 */
export interface SpotlightCollection {
  id: string;
  imageUrl: string;
  alt: string;
  caption: string;
  category: string;
  categoryLabel: string;
}

const unsplash = (photoId: string) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=720&h=960&q=75`;

export const SPOTLIGHT_COLLECTIONS: readonly SpotlightCollection[] = [
  {
    id: 'hot-plates',
    imageUrl: unsplash('1512058564366-18510be2db19'),
    alt: 'A pan of spiced rice with lemon wedges',
    caption: 'Hot plates from hall kitchens',
    category: 'food-snacks',
    categoryLabel: 'Food & Snacks',
  },
  {
    id: 'cold-drinks',
    imageUrl: unsplash('1556679343-c7306c1976bc'),
    alt: 'An iced drink with lime slices',
    caption: 'Something cold between lectures',
    category: 'food-snacks',
    categoryLabel: 'Food & Snacks',
  },
  {
    id: 'fresh-bowls',
    imageUrl: unsplash('1546069901-ba9599a7e63c'),
    alt: 'A bowl of salad, eggs and grilled tofu',
    caption: 'Fresh bowls, made a few doors down',
    category: 'food-snacks',
    categoryLabel: 'Food & Snacks',
  },
  {
    id: 'tees',
    imageUrl: unsplash('1489987707025-afc232f7ea0f'),
    alt: 'A rail of colourful T-shirts',
    caption: 'Tees and thrift from hall stores',
    category: 'clothing',
    categoryLabel: 'Clothing',
  },
  {
    id: 'denim',
    imageUrl: unsplash('1576995853123-5a10305d93c0'),
    alt: 'Jeans hanging on wooden hangers',
    caption: 'Pre-loved denim from students',
    category: 'clothing',
    categoryLabel: 'Clothing',
  },
  {
    id: 'gadgets',
    imageUrl: unsplash('1531297484001-80022131f5a1'),
    alt: 'A laptop glowing in the dark',
    caption: 'Gadgets, chargers and repairs',
    category: 'electronics',
    categoryLabel: 'Electronics',
  },
];

/** Picks one collection. `random` is injectable so tests can pin the result. */
export function pickSpotlightCollection(
  random: () => number = Math.random
): SpotlightCollection {
  const index = Math.floor(random() * SPOTLIGHT_COLLECTIONS.length);
  return SPOTLIGHT_COLLECTIONS[
    Math.min(index, SPOTLIGHT_COLLECTIONS.length - 1)
  ];
}
