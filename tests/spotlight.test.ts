import test from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  SPOTLIGHT_COLLECTIONS,
  pickSpotlightCollection,
} from '../src/lib/spotlight-collections.ts';

test('spotlight photos are saved locally and link to internal pages', () => {
  const ids = new Set<string>();
  const photos = new Set<string>();
  for (const c of SPOTLIGHT_COLLECTIONS) {
    assert.ok(!ids.has(c.id), `duplicate id ${c.id}`);
    ids.add(c.id);
    assert.ok(!photos.has(c.imageUrl), `duplicate photo in ${c.id}`);
    photos.add(c.imageUrl);
    assert.ok(
      c.imageUrl.startsWith('/images/spotlight/'),
      `${c.id} must be a local file`
    );
    assert.ok(existsSync(`public${c.imageUrl}`), `missing public${c.imageUrl}`);
    assert.ok(c.source.startsWith('https://images.unsplash.com/photo-'));
    assert.ok(c.href.startsWith('/') && !c.href.startsWith('//'));
    assert.ok(c.alt && c.caption && c.cta && c.credit);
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
