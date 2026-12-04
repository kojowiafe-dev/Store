import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPOTLIGHT_COLLECTIONS,
  pickSpotlightCollection,
} from '../src/lib/spotlight-collections.ts';

// Category slugs that exist in production (`categories` table).
const KNOWN_CATEGORIES = new Set([
  'food-snacks',
  'groceries',
  'clothing',
  'personal-care',
  'electronics',
  'services',
]);

test('spotlight collections link to real categories and allowed image hosts', () => {
  const ids = new Set<string>();
  for (const c of SPOTLIGHT_COLLECTIONS) {
    assert.ok(!ids.has(c.id), `duplicate id ${c.id}`);
    ids.add(c.id);
    assert.ok(
      KNOWN_CATEGORIES.has(c.category),
      `unknown category ${c.category}`
    );
    assert.ok(c.imageUrl.startsWith('https://images.unsplash.com/'));
    assert.ok(c.alt.length > 0 && c.caption.length > 0);
  }
});

test('pickSpotlightCollection covers both ends of the random range', () => {
  assert.equal(
    pickSpotlightCollection(() => 0),
    SPOTLIGHT_COLLECTIONS[0]
  );
  // Math.random() never returns 1, but guard against an off-by-one anyway.
  assert.equal(
    pickSpotlightCollection(() => 0.999999),
    SPOTLIGHT_COLLECTIONS[SPOTLIGHT_COLLECTIONS.length - 1]
  );
  assert.equal(
    pickSpotlightCollection(() => 1),
    SPOTLIGHT_COLLECTIONS[SPOTLIGHT_COLLECTIONS.length - 1]
  );
});
