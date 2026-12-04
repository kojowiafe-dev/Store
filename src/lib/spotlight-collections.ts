/**
 * Lifestyle photos for the home page's tall hero tile. They set the mood
 * (students, campus life, Ghana); they are never product shots.
 *
 * The photos are free Unsplash images saved in public/images/spotlight/ so
 * they load from our own site: hotlinking Unsplash made next/image time out on
 * first fetch. To add one: pick a free (not Unsplash+) photo of people or
 * places, no brand logos; save it as public/images/spotlight/<id>.jpg at about
 * 900x1200; add an entry here with its `source` and photographer `credit`
 * (Unsplash's licence needs no attribution, but we keep it on record).
 */
export interface SpotlightCollection {
  id: string;
  imageUrl: string;
  alt: string;
  caption: string;
  cta: string;
  href: string;
  /** Where the photo came from (Unsplash CDN id), for credit and re-download. */
  source: string;
  credit: string;
}

export const SPOTLIGHT_COLLECTIONS: readonly SpotlightCollection[] = [
  {
    id: 'friends',
    imageUrl: '/images/spotlight/friends.jpg',
    source: 'https://images.unsplash.com/photo-1630952588640-0204d5d48021',
    alt: 'Four friends smiling in front of a yellow wall',
    caption: 'Built by students, for students',
    cta: 'See hall stores',
    href: '/stores',
    credit: 'Kingsley Osei-Abrah',
  },
  {
    id: 'laughing',
    imageUrl: '/images/spotlight/laughing.jpg',
    source: 'https://images.unsplash.com/photo-1611432580340-af48bd7549ed',
    alt: 'Two women laughing together',
    caption: 'Your next favourite store is down the hall',
    cta: 'See hall stores',
    href: '/stores',
    credit: 'alex starnes',
  },
  {
    id: 'hustle',
    imageUrl: '/images/spotlight/hustle.jpg',
    source: 'https://images.unsplash.com/photo-1694175271713-a6e2cc378980',
    alt: 'A student working on a laptop, carrying a patterned bag',
    caption: 'Turn your side hustle into a store',
    cta: 'Start selling',
    href: '/seller/register',
    credit: 'Seth Ebenezer Tetteh',
  },
  {
    id: 'black-star-gate',
    imageUrl: '/images/spotlight/black-star-gate.jpg',
    source: 'https://images.unsplash.com/photo-1727023663928-1772e2c7e679',
    alt: 'The Black Star Gate and Independence Square by the sea in Accra',
    caption: 'Made by Ghanaian students',
    cta: 'See hall stores',
    href: '/stores',
    credit: 'Nana Kwandoh',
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
