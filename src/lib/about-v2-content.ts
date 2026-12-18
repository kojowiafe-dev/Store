/**
 * Copy for /about-v2, the Gen Z version of the overview page.
 *
 * The rule for this page: every loud Gen Z line is followed by one plain
 * sentence, so a first-time visitor still understands what Campus Store is.
 * Facts (fees, sign-up time, how paying works) are shared with the first
 * about page through about-content.ts, so both versions stay accurate.
 */
import { PHOTOS, type AboutPhoto } from './about-content';

export { CHAT_FLOOD, FAQS, HERO_SEARCHES, MARQUEE_ITEMS, PHOTOS } from './about-content';

export const SLANG_TICKER = [
  'no cap',
  'the plug directory',
  'every hall',
  'one search',
  'find it rn',
  'certified plugs only',
  'say less',
  '₵0 fees',
];

export const V2_STORY_STEPS = [
  { kicker: '7:40 PM', title: 'she posts her perfume in the hall gc.' },
  { kicker: '7:41 PM', title: 'then the gc does what the gc does.' },
  { kicker: '9:15 PM', title: 'he saw it earlier. now it’s giving “no results”.' },
  { kicker: 'midnight', title: 'the sale never happens.', accent: 'not because nobody wanted it.' },
];

export interface CategoryPanel {
  name: string;
  line: string;
  photo: AboutPhoto;
  /** Panel colours stay fixed in both themes. */
  bg: string;
  ink: string;
}

export const CATEGORY_PANELS: CategoryPanel[] = [
  { name: 'Food & snacks', line: 'jollof at midnight? say less.', photo: PHOTOS.friedRice, bg: '#6EE7B7', ink: '#062A20' },
  { name: 'Groceries', line: 'indomie restock without the trek.', photo: PHOTOS.juice, bg: '#FFC857', ink: '#141413' },
  { name: 'Clothing', line: 'thrift fits that hit different.', photo: PHOTOS.denim, bg: '#FFFFFF', ink: '#141413' },
  { name: 'Personal care', line: 'smell expensive. pay student prices.', photo: PHOTOS.perfume, bg: '#0F7A5A', ink: '#FFFFFF' },
  { name: 'Electronics', line: 'charger died? someone in your hall has one.', photo: PHOTOS.earbuds, bg: '#FF8A7A', ink: '#141413' },
  { name: 'Services', line: 'braids, tutoring, repairs. the plugs are here.', photo: PHOTOS.braids, bg: '#A7F3D0', ink: '#062A20' },
];
