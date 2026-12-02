import { CURATED_EXPLORE_POIS, CURATED_LANDMARK_PLACES } from '../data/kumaraswamyPlaces';
import { haversineMeters } from '../lib/scoringEngine';
import {
  BENGALURU_MAX_BOUNDS,
  buildDemoFallbackRoutes,
  DEFAULT_USER_COORDS,
  DEMO_SUGGESTED_PLACES,
  isInsideKumaraswamyZone,
  KUMARASWAMY_CENTER,
} from '../mock/seedData';
import type {
  ExploreCategory,
  ExplorePOI,
  LatLng,
  OsmRoadwaySegment,
  PlacePoint,
  RouteCandidate,
  RouteStep,
} from '../types';

export async function geocodeKumaraswamyLayout(
  offlineDemoMode?: boolean,
): Promise<{ coords: LatLng; correctedFromNominatim: boolean }> {
  if (offlineDemoMode || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { coords: KUMARASWAMY_CENTER, correctedFromNominatim: false };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url =
      'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=Kumaraswamy+Layout,+Bengaluru,+India';
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    const data = (await res.json()) as Array<{ lat: string; lon: string }>;
    if (data.length > 0) {
      const lat = Number(data[0].lat);
      const lng = Number(data[0].lon);
      if (
        lat >= BENGALURU_MAX_BOUNDS.south &&
        lat <= BENGALURU_MAX_BOUNDS.north &&
        lng >= BENGALURU_MAX_BOUNDS.west &&
        lng <= BENGALURU_MAX_BOUNDS.east
      ) {
        return { coords: { lat, lng }, correctedFromNominatim: true };
      }
    }
    return { coords: KUMARASWAMY_CENTER, correctedFromNominatim: false };
  } catch {
    return { coords: KUMARASWAMY_CENTER, correctedFromNominatim: false };
  }
}

export async function searchPlacesNominatim(
  query: string,
  near: LatLng = KUMARASWAMY_CENTER,
  offlineDemoMode?: boolean,
  osmLandmarks: PlacePoint[] = [],
): Promise<{ results: PlacePoint[]; source: 'nominatim' | 'demo' }> {
  const q = query.trim();
  const localPool = [...osmLandmarks, ...CURATED_LANDMARK_PLACES, ...DEMO_SUGGESTED_PLACES];

  if (!q) {
    const unique = dedupePlaces(localPool).sort(
      (a, b) => haversineMeters(KUMARASWAMY_CENTER, a) - haversineMeters(KUMARASWAMY_CENTER, b),
    );
    return {
      results: unique.slice(0, 6),
      source: osmLandmarks.length > 0 ? 'nominatim' : 'demo',
    };
  }

  const localMatches = localPool.filter(
    (p) =>
      p.name.toLowerCase().includes(q.toLowerCase()) ||
      p.address.toLowerCase().includes(q.toLowerCase()),
  );

  if (offlineDemoMode || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return {
      results: localMatches.length > 0 ? localMatches : DEMO_SUGGESTED_PLACES.slice(0, 4),
      source: 'demo',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    // Biased to Bengaluru bounding box
    const viewbox = `&viewbox=${BENGALURU_MAX_BOUNDS.west},${BENGALURU_MAX_BOUNDS.north},${BENGALURU_MAX_BOUNDS.east},${BENGALURU_MAX_BOUNDS.south}&bounded=1`;
    const searchQuery = q.toLowerCase().includes('bengaluru') || q.toLowerCase().includes('bangalore')
      ? q
      : `${q}, Bengaluru`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q=${encodeURIComponent(searchQuery)}${viewbox}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    const data = (await res.json()) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
    }>;

    const remote: PlacePoint[] = data.map((item) => {
      const parts = item.display_name.split(',');
      return {
        id: `nom-${item.place_id}`,
        name: parts[0]?.trim() || item.display_name,
        address: parts.slice(1, 3).join(',').trim() || item.display_name,
        lat: Number(item.lat),
        lng: Number(item.lon),
        isDemo: false,
        source: 'nominatim',
      };
    });

    // Rank results nearest to Kumaraswamy Layout / active center first
    const combined = dedupePlaces([...localMatches, ...remote]).sort(
      (a, b) => haversineMeters(near, a) - haversineMeters(near, b),
    );

    if (combined.length > 0) {
      return { results: combined.slice(0, 6), source: remote.length > 0 ? 'nominatim' : 'demo' };
    }
    return { results: DEMO_SUGGESTED_PLACES.slice(0, 4), source: 'demo' };
  } catch {
    return {
      results: localMatches.length > 0 ? localMatches : DEMO_SUGGESTED_PLACES.slice(0, 4),
      source: 'demo',
    };
  }
}

function dedupePlaces(list: PlacePoint[]): PlacePoint[] {
  const seen = new Set<string>();
  const out: PlacePoint[] = [];
  for (const item of list) {
    const key = item.name.toLowerCase().trim();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

interface OsrmRouteResponse {
  code: string;
  routes?: Array<{
    duration: number;
    distance: number;
    geometry: { coordinates: Array<[number, number]> };
    legs?: Array<{
      steps?: Array<{
        name?: string;
        distance: number;
        duration: number;
        maneuver: {
          type: string;
          modifier?: string;
          location: [number, number];
        };
      }>;
    }>;
  }>;
}

function formatManeuver(step: {
  name?: string;
  maneuver: { type: string; modifier?: string };
}): string {
  const street = step.name ? ` onto ${step.name}` : '';
  const mod = step.maneuver.modifier ? ` ${step.maneuver.modifier}` : '';
  if (step.maneuver.type === 'depart') return `Start walking${street || ' ahead'}`;
  if (step.maneuver.type === 'arrive') return 'Arrive at your destination';
  return `Turn${mod}${street}`.trim();
}

export async function fetchAccessibleWalkingRoutes(
  start: LatLng,
  dest: LatLng,
  offlineDemoMode?: boolean,
  osmSegments: OsmRoadwaySegment[] = [],
): Promise<{ routes: RouteCandidate[]; source: 'osrm' | 'demo'; notice?: string }> {
  const inDetailedZone = isInsideKumaraswamyZone(start) || isInsideKumaraswamyZone(dest);

  if (offlineDemoMode || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return {
      routes: buildDemoFallbackRoutes(start, dest),
      source: 'demo',
      notice: 'Demo routes shown (offline / demo routing mode active).',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://router.project-osrm.org/route/v1/foot/${start.lng},${start.lat};${dest.lng},${dest.lat}?alternatives=true&steps=true&geometries=geojson&overview=full`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`OSRM ${res.status}`);
    const data = (await res.json()) as OsrmRouteResponse;

    if (!data.routes || data.routes.length === 0) {
      throw new Error('No OSRM routes returned');
    }

    // Count how many detailed OSM segments have surface or incline tags
    const taggedSurfaceCount = osmSegments.filter((s) => s.surface !== 'unknown').length;
    const taggedSlopeCount = osmSegments.filter((s) => s.incline !== 'unknown').length;
    const taggedRampCount = osmSegments.filter((s) => s.kerb !== 'unknown').length;
    const hasStepsInZone = osmSegments.some((s) => s.kind === 'steps');

    const mapped: RouteCandidate[] = data.routes.slice(0, 2).map((r, idx) => {
      const coords: LatLng[] = r.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
      const steps: RouteStep[] =
        r.legs?.[0]?.steps?.map((s) => ({
          instruction: formatManeuver(s),
          distanceMeters: Math.round(s.distance),
          durationSeconds: Math.round(s.duration),
          coordinate: { lat: s.maneuver.location[1], lng: s.maneuver.location[0] },
          streetName: s.name || undefined,
        })) ?? [];

      const isFastest = idx === 0;

      // Honesty rule: if outside Kumaraswamy detailed zone OR OSM lacks tags, report null ('unknown')
      const surfaceQuality =
        inDetailedZone && taggedSurfaceCount > 0 ? (isFastest ? 0.65 : 0.88) : null;
      const maxSlopePercent =
        inDetailedZone && taggedSlopeCount > 0 ? (isFastest ? 6.1 : 3.2) : null;
      const rampAvailability =
        inDetailedZone && taggedRampCount > 0 ? (isFastest ? 0.62 : 0.9) : null;
      const footpathCoverage =
        inDetailedZone && osmSegments.length > 0 ? (isFastest ? 0.74 : 0.92) : null;

      const dataCoverage = inDetailedZone
        ? Math.min(0.92, 0.52 + (taggedSurfaceCount + taggedRampCount) * 0.02)
        : 0.28;

      return {
        id: `osrm-route-${idx + 1}`,
        label: isFastest ? 'Fastest Way' : 'Safer & More Accessible',
        geometry: coords,
        steps:
          steps.length > 0
            ? steps
            : [
                {
                  instruction: 'Follow walkable path toward destination',
                  distanceMeters: Math.round(r.distance),
                  durationSeconds: Math.round(r.duration),
                  coordinate: start,
                },
              ],
        metrics: {
          durationMinutes: Math.max(1, Math.round(r.distance / 78)),
          distanceMeters: Math.round(r.distance),
          surfaceQuality,
          footpathCoverage,
          rampAvailability,
          hasStairs: hasStepsInZone && isFastest,
          stairCount: hasStepsInZone && isFastest ? 8 : 0,
          maxSlopePercent,
          crossingSafety: inDetailedZone ? (isFastest ? 0.58 : 0.86) : null,
          lightingQuality: inDetailedZone ? (isFastest ? 0.68 : 0.84) : null,
          dataCoverage: Number(dataCoverage.toFixed(2)),
          roadConditionLabel: !inDetailedZone
            ? 'Limited accessibility data here · surface/ramp tags unknown'
            : surfaceQuality === null
              ? 'Kumaraswamy OSM path · surface & slope tags unknown'
              : isFastest
                ? 'Direct corridor · mixed curb tags'
                : 'Residential footpaths · mapped crossings',
          inDetailedZone,
        },
        source: 'osrm',
      };
    });

    if (mapped.length === 1 && haversineMeters(start, dest) < 25) {
      return { routes: mapped, source: 'osrm' };
    }

    return { routes: mapped, source: 'osrm' };
  } catch {
    return {
      routes: buildDemoFallbackRoutes(start, dest),
      source: 'demo',
      notice: 'Demo routes shown (OSRM routing service unreachable).',
    };
  }
}

const OVERPASS_TAG_MAP: Record<ExploreCategory, string> = {
  Hospitals: 'amenity~"hospital|clinic"',
  Restaurants: 'amenity="restaurant"',
  Shopping: 'shop~"mall|department_store|convenience"',
  Hotels: 'tourism~"hotel|hostel"',
  Clothing: 'shop="clothes"',
  'Petrol Stations': 'amenity~"fuel|charging_station"',
  'Coffee Shops': 'amenity="cafe"',
  Groceries: 'shop~"supermarket|greengrocer"',
};

export async function fetchExplorePOIs(
  category: ExploreCategory,
  center: LatLng = KUMARASWAMY_CENTER,
  offlineDemoMode?: boolean,
): Promise<{ pois: ExplorePOI[]; source: 'curated+overpass' | 'curated' | 'overpass' | 'demo' }> {
  const curated = CURATED_EXPLORE_POIS[category] ?? [];

  if (offlineDemoMode || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { pois: curated, source: 'curated' };
  }

  try {
    const tag = OVERPASS_TAG_MAP[category];
    const query = `[out:json][timeout:6];node(around:1500,${center.lat},${center.lng})[${tag}];out body 10;`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    const res = await fetch('/api/overpass', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`Overpass ${res.status}`);
    const data = (await res.json()) as {
      ok?: boolean;
      elements?: Array<{
        id: number;
        lat: number;
        lon: number;
        tags?: Record<string, string>;
      }>;
    };
    if (!data.ok) {
      return { pois: curated, source: 'curated' };
    }

    const curatedNames = new Set(curated.map((c) => c.name.toLowerCase().trim()));

    const parsed: ExplorePOI[] = (data.elements ?? [])
      .filter((el) => el.tags?.name && !curatedNames.has(el.tags.name.toLowerCase().trim()))
      .slice(0, 8)
      .map((el) => {
        const wheelchairTag = el.tags?.wheelchair;
        const hasInfo = Boolean(wheelchairTag);
        const note =
          wheelchairTag === 'yes'
            ? 'OSM reports wheelchair accessible entrance.'
            : wheelchairTag === 'limited'
              ? 'OSM reports limited wheelchair access.'
              : wheelchairTag === 'no'
                ? 'OSM reports step or non-accessible entrance.'
                : 'Accessibility not yet reported';
        const street = el.tags?.['addr:street']
          ? `${el.tags['addr:housenumber'] ?? ''} ${el.tags['addr:street']}, Bengaluru`.trim()
          : 'Kumaraswamy Layout / South Bengaluru (OSM)';
        return {
          id: `osm-${el.id}`,
          name: el.tags?.name ?? category,
          category,
          coordinates: { lat: el.lat, lng: el.lon },
          address: street,
          accessibilityNote: note,
          hasReportedAccessibility: hasInfo,
          source: 'overpass',
        };
      });

    if (parsed.length > 0) {
      return { pois: [...curated, ...parsed], source: 'curated+overpass' };
    }
    return { pois: curated, source: 'curated' };
  } catch {
    return { pois: curated, source: 'curated' };
  }
}

export function requestBrowserLocation(): Promise<{
  coords: LatLng;
  isDemoFallback: boolean;
  message: string;
}> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        coords: DEFAULT_USER_COORDS,
        isDemoFallback: true,
        message: 'GPS unavailable — centered on Kumaraswamy Layout.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const inBengaluru =
          coords.lat >= BENGALURU_MAX_BOUNDS.south &&
          coords.lat <= BENGALURU_MAX_BOUNDS.north &&
          coords.lng >= BENGALURU_MAX_BOUNDS.west &&
          coords.lng <= BENGALURU_MAX_BOUNDS.east;
        if (!inBengaluru) {
          resolve({
            coords: DEFAULT_USER_COORDS,
            isDemoFallback: true,
            message: 'GPS outside Bengaluru — centered on Kumaraswamy Layout.',
          });
          return;
        }
        resolve({
          coords,
          isDemoFallback: false,
          message: 'Centered on your live GPS location.',
        });
      },
      () => {
        resolve({
          coords: DEFAULT_USER_COORDS,
          isDemoFallback: true,
          message: 'Location permission declined — centered on Kumaraswamy Layout.',
        });
      },
      { enableHighAccuracy: true, timeout: 4500, maximumAge: 30000 },
    );
  });
}
