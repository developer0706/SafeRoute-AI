import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_EXPLORE_POIS, CURATED_LANDMARK_PLACES } from './kumaraswamyPlaces';
import { BENGALURU_MAX_BOUNDS } from '../mock/seedData';
import type { ExploreCategory } from '../types';

test('CURATED_EXPLORE_POIS covers all 8 Explore categories with requested places', () => {
  const expectedCounts: Record<ExploreCategory, number> = {
    Restaurants: 7,
    Hospitals: 4,
    Clothing: 4,
    Hotels: 1,
    Shopping: 1,
    'Petrol Stations': 1,
    'Coffee Shops': 4,
    Groceries: 3,
  };

  for (const [category, count] of Object.entries(expectedCounts) as Array<[ExploreCategory, number]>) {
    const list = CURATED_EXPLORE_POIS[category];
    assert.ok(Array.isArray(list), `Missing category ${category}`);
    assert.equal(list.length, count, `Expected ${count} places in ${category}, got ${list.length}`);
  }
});

test('Every curated place has unique ID, real Bengaluru coords, address, and valid mapUrl', () => {
  const allPois = Object.values(CURATED_EXPLORE_POIS).flat();
  const ids = new Set<string>();

  for (const poi of allPois) {
    assert.ok(!ids.has(poi.id), `Duplicate ID: ${poi.id}`);
    ids.add(poi.id);
    assert.ok(poi.name.trim().length > 0);
    assert.ok(poi.address.trim().length > 0);
    assert.equal(poi.source, 'curated');
    assert.ok(poi.mapUrl && poi.mapUrl.startsWith('https://'), `Missing mapUrl for ${poi.name}`);
    assert.ok(
      poi.coordinates.lat >= BENGALURU_MAX_BOUNDS.south &&
        poi.coordinates.lat <= BENGALURU_MAX_BOUNDS.north &&
        poi.coordinates.lng >= BENGALURU_MAX_BOUNDS.west &&
        poi.coordinates.lng <= BENGALURU_MAX_BOUNDS.east,
      `Coordinates out of Bengaluru bounds for ${poi.name}`,
    );
  }

  assert.equal(CURATED_LANDMARK_PLACES.length, 25);
});
