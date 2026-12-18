/**
 * Copy and pictures for the /about overview page.
 *
 * Keeping the words here (not inside the JSX) means a copy change never
 * touches layout or animation code, and every fact sits in one place where
 * it can be checked against docs/SELLER_ONBOARDING_GUIDE.md.
 *
 * Photos: free Unsplash images (Unsplash License: free to use, no attribution
 * required, but we keep the credit on record). They were downloaded for the
 * promo videos (motion-design/assets/photos/CREDITS.md) and resized to 640 px
 * wide into public/images/about/. They illustrate what students sell; they
 * are not real listings, and the page never pairs them with store names.
 */

export interface AboutPhoto {
  src: string;
  alt: string;
  /** Unsplash photo id, for credit and re-download. */
  unsplashId: string;
}

const photo = (file: string, alt: string, unsplashId: string): AboutPhoto => ({
  src: `/images/about/${file}.jpg`,
  alt,
  unsplashId,
});

export const PHOTOS = {
  perfume: photo('perfume', 'An amber perfume bottle', '1588405748880-12d1d2a59f75'),
  perfumeOil: photo('perfume-oil', 'A small bottle of perfume oil', '1608571423902-eed4a5ad8108'),
  bodyOil: photo('body-oil', 'A bottle of scented body oil', '1617897903246-719242758050'),
  sneakers: photo('sneakers', 'Maroon canvas sneakers', '1525966222134-fcfa99b8ae77'),
  blackSneaker: photo('black-sneaker', 'Black running shoes', '1491553895911-0055eca6402d'),
  braids: photo('braids', 'A stylist braiding hair', '1522337360788-8b13dee7a37e'),
  khebab: photo('khebab', 'A platter of grilled khebab', '1555939594-58d7cb561ad1'),
  friedRice: photo('fried-rice', 'A plate of fried rice with chicken', '1512058564366-18510be2db19'),
  donuts: photo('donuts', 'Donuts with sprinkles', '1551024601-bec78aea704b'),
  juice: photo('pineapple-juice', 'Fresh pineapple juice', '1525904097878-94fb15835963'),
  earbuds: photo('earbuds', 'Wireless earbuds in their case', '1590658268037-6bf12165a8df'),
  headphones: photo('headphones', 'Over-ear headphones', '1505740420928-5e560c06d30e'),
  smartwatch: photo('smartwatch', 'A smartwatch', '1546868871-7041f2a55e12'),
  phone: photo('phone', 'A smartphone', '1511707171634-5f897ff02aa9'),
  laptop: photo('laptop', 'A laptop being repaired', '1588872657578-7efd1f1555ed'),
  graphicTee: photo('graphic-tee', 'A graphic t-shirt', '1576566588028-4147f3842f27'),
  bomber: photo('bomber', 'A bomber jacket', '1591047139829-d91aecb6caea'),
  denim: photo('denim', 'A vintage denim jacket', '1576995853123-5a10305d93c0'),
  cap: photo('cap', 'A white cap', '1622445275576-721325763afe'),
  handbag: photo('handbag', 'A red handbag', '1584917865442-de89df76afd3'),
  makeup: photo('makeup', 'A makeup set', '1596462502278-27bfdc403348'),
  books: photo('books', 'A stack of books for tutoring', '1512820790803-83ca734da794'),
} satisfies Record<string, AboutPhoto>;

/** The searches the hero's search bar types out, each with sample results. */
export interface HeroSearch {
  query: string;
  results: { photo: AboutPhoto; price: string }[];
}

export const HERO_SEARCHES: HeroSearch[] = [
  {
    query: 'perfume',
    results: [
      { photo: PHOTOS.perfume, price: 'GH₵85' },
      { photo: PHOTOS.perfumeOil, price: 'GH₵45' },
      { photo: PHOTOS.bodyOil, price: 'GH₵60' },
    ],
  },
  {
    query: 'dinner tonight',
    results: [
      { photo: PHOTOS.friedRice, price: 'GH₵45' },
      { photo: PHOTOS.khebab, price: 'GH₵60' },
      { photo: PHOTOS.juice, price: 'GH₵20' },
    ],
  },
  {
    query: 'thrift jackets',
    results: [
      { photo: PHOTOS.denim, price: 'GH₵120' },
      { photo: PHOTOS.bomber, price: 'GH₵150' },
      { photo: PHOTOS.graphicTee, price: 'GH₵70' },
    ],
  },
  {
    query: 'earbuds',
    results: [
      { photo: PHOTOS.earbuds, price: 'GH₵180' },
      { photo: PHOTOS.headphones, price: 'GH₵250' },
      { photo: PHOTOS.smartwatch, price: 'GH₵300' },
    ],
  },
  {
    query: 'glam for saturday',
    results: [
      { photo: PHOTOS.braids, price: 'GH₵200' },
      { photo: PHOTOS.makeup, price: 'GH₵150' },
      { photo: PHOTOS.perfumeOil, price: 'GH₵45' },
    ],
  },
];

/** Photos floating around the hero headline. Depth drives mouse parallax. */
export const HERO_FLOATERS: {
  photo: AboutPhoto;
  label: string;
  /** Tailwind position, size and tilt for the card. */
  className: string;
  depth: number;
}[] = [
  { photo: PHOTOS.perfume, label: 'Perfumes', className: 'left-[6%] top-[2%] w-[36%] aspect-[4/5] -rotate-6', depth: 0.6 },
  { photo: PHOTOS.sneakers, label: 'Shoes', className: 'right-[2%] top-[0%] w-[32%] aspect-square rotate-[5deg]', depth: 1 },
  { photo: PHOTOS.braids, label: 'Braids', className: 'left-[0%] top-[50%] w-[40%] aspect-[4/3] rotate-[4deg]', depth: 0.8 },
  { photo: PHOTOS.khebab, label: 'Food', className: 'right-[5%] top-[38%] w-[34%] aspect-[4/5] -rotate-[4deg]', depth: 1.25 },
  { photo: PHOTOS.earbuds, label: 'Gadgets', className: 'left-[33%] top-[27%] w-[32%] aspect-[16/11] rotate-[2deg] z-10', depth: 1.6 },
  { photo: PHOTOS.graphicTee, label: 'Thrift', className: 'left-[34%] bottom-[0%] w-[27%] aspect-[4/5] -rotate-3', depth: 0.7 },
];

/** The scrolling ticker of things students sell. */
export const MARQUEE_ITEMS = [
  'Perfume',
  'Jollof',
  'Thrift jackets',
  'Braids',
  'Power banks',
  'Sneakers',
  'Laundry',
  'Tutoring',
  'Khebab',
  'Earbuds',
  'Lash sets',
  'Groceries',
  'Phone repairs',
  'Juice',
];

/** The pinned "buried post" story, one step per scroll stage. */
export const STORY_STEPS = [
  { kicker: '7:40 PM', title: 'Efua posts her perfume in the hall group chat.' },
  { kicker: '7:41 PM', title: 'Then the chat does what group chats do.' },
  { kicker: '9:15 PM', title: 'Kwame saw it earlier. Now he can’t find it.' },
  { kicker: 'Midnight', title: 'The sale never happens.', accent: 'Not because nobody wanted it.' },
];

export const CHAT_FLOOD = [
  'Anyone selling bread?',
  'Party tonight, who’s in?',
  'Who has the PHYS 201 slides?',
  'Lost my ID card near the library',
  'Is the shuttle still running?',
  'Selling a mini fridge, DM',
  'Happy birthday Ama!!',
  'Light off again?',
  'Need a laptop charger urgently',
  'Who’s going for the game?',
  'lol',
  'Anyone has a stapler?',
];

/** Questions people ask first. Every answer matches the seller guide. */
export const FAQS = [
  {
    q: 'Is Campus Store free?',
    a: 'Yes. Browsing is free, and during the pilot it’s free for student sellers too: no sign-up fee, no listing fee and no commission. Sellers keep every cedi.',
  },
  {
    q: 'How do I pay for something?',
    a: 'You pay the seller directly when you meet, with cash or Mobile Money. There’s no checkout on the site, so you can check the item before you pay.',
  },
  {
    q: 'How do I reach a seller?',
    a: 'Tap Chat on any product. WhatsApp opens with a message to the seller already written, naming the item. You agree where to meet, and that’s it.',
  },
  {
    q: 'Who can sell?',
    a: 'Students at the University of Ghana, Legon. Opening a store takes about five minutes. Verify a @st.ug.edu.gh email and your store shows the UG Student Verified badge.',
  },
  {
    q: 'What can I sell?',
    a: 'Food and snacks, groceries, clothing and accessories, personal care, electronics and services like braiding, tutoring or repairs. Only legal, campus-appropriate items: campus admins remove anything prohibited.',
  },
  {
    q: 'Is my phone number public?',
    a: 'Your number isn’t shown as text on the site. A buyer who taps Chat will see it in WhatsApp, as with any chat.',
  },
];
