import { KUMARASWAMY_ZONE_BOUNDS } from '../mock/seedData';
import type {
  AccessibilityFeatureMarker,
  BoundingBox,
  LatLng,
  OsmRoadwaySegment,
  OsmZoneDetailBundle,
  PlacePoint,
} from '../types';

const CACHE_KEY = 'saferoute_v1_osm_kl_detail_cache';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  geometry?: Array<{ lat: number; lon: number }>;
  tags?: Record<string, string>;
}

function readCachedBundle(): OsmZoneDetailBundle | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OsmZoneDetailBundle;
    const age = Date.now() - new Date(parsed.fetchedAt).getTime();
    if (age > CACHE_TTL_MS) return null;
    return { ...parsed, source: 'cache' };
  } catch {
    return null;
  }
}

function writeCachedBundle(bundle: OsmZoneDetailBundle): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(bundle));
  } catch {
    // ignore storage limits
  }
}

function getElementCoord(el: OverpassElement): LatLng | null {
  if (typeof el.lat === 'number' && typeof el.lon === 'number') {
    return { lat: el.lat, lng: el.lon };
  }
  if (el.center) {
    return { lat: el.center.lat, lng: el.center.lon };
  }
  if (el.geometry && el.geometry.length > 0) {
    const mid = el.geometry[Math.floor(el.geometry.length / 2)];
    return { lat: mid.lat, lng: mid.lon };
  }
  return null;
}

/**
 * Loads high-detail OSM accessibility infrastructure & real POIs inside
 * the Kumaraswamy Layout detailed coverage zone via Overpass API.
 * Caches responses and degrades honestly (never fabricates OSM tags).
 */
export async function loadKumaraswamyOsmDetail(
  bounds: BoundingBox = KUMARASWAMY_ZONE_BOUNDS,
  offlineDemoMode?: boolean,
): Promise<OsmZoneDetailBundle> {
  const cached = readCachedBundle();
  if (cached) {
    return cached;
  }

  const emptyUnavailable = (statusMessage: string): OsmZoneDetailBundle => ({
    fetchedAt: new Date().toISOString(),
    source: 'unavailable',
    statusMessage,
    segments: [],
    features: [],
    landmarks: [],
    busStops: [],
    streetLabels: [],
  });

  if (offlineDemoMode || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return emptyUnavailable('Offline mode — Overpass OSM detail paused.');
  }

  const bbox = `${bounds.south},${bounds.west},${bounds.north},${bounds.east}`;
  const query = `
[out:json][timeout:8];
(
  way["highway"~"footway|pedestrian|path|steps|residential"](${bbox});
  node["highway"~"crossing|bus_stop|street_lamp"](${bbox});
  node["kerb"](${bbox});
  node["ramp"](${bbox});
  node["public_transport"="platform"](${bbox});
  node["amenity"~"hospital|clinic|restaurant|cafe|fuel"](${bbox});
  node["shop"~"supermarket|convenience|clothes|mall"](${bbox});
  node["tourism"~"hotel|hostel"](${bbox});
);
out geom 120;
`.trim();

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    const res = await fetch('/api/overpass', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return emptyUnavailable(`Overpass proxy returned ${res.status} — degraded gracefully.`);
    }

    const data = (await res.json()) as {
      ok?: boolean;
      status?: number;
      elements?: OverpassElement[];
    };
    if (!data.ok) {
      return emptyUnavailable(
        data.status === 429
          ? 'Overpass API rate-limited — showing cached & demo markers only.'
          : 'Live Overpass OSM unavailable right now — showing cached & demo markers only.',
      );
    }
    const elements = data.elements ?? [];

    const segments: OsmRoadwaySegment[] = [];
    const features: AccessibilityFeatureMarker[] = [];
    const landmarks: PlacePoint[] = [];
    const busStops: Array<{ id: string; name: string; coordinates: LatLng }> = [];
    const streetLabels: Array<{ id: string; name: string; coordinates: LatLng }> = [];
    const seenStreetNames = new Set<string>();

    for (const el of elements) {
      const tags = el.tags ?? {};
      const coord = getElementCoord(el);

      if (el.type === 'way' && el.geometry && el.geometry.length >= 2) {
        const hw = tags.highway ?? 'residential';
        const kind: OsmRoadwaySegment['kind'] =
          hw === 'steps'
            ? 'steps'
            : hw === 'pedestrian'
              ? 'pedestrian'
              : tags.footway === 'sidewalk'
                ? 'sidewalk'
                : hw === 'footway' || hw === 'path'
                  ? 'footway'
                  : 'residential';

        const segCoords: LatLng[] = el.geometry.map((g) => ({ lat: g.lat, lng: g.lon }));
        const surface = tags.surface || 'unknown';
        const smoothness = tags.smoothness || 'unknown';
        const incline = tags.incline || 'unknown';
        const kerb = tags.kerb || 'unknown';

        segments.push({
          id: `osm-way-${el.id}`,
          name: tags.name || (kind === 'steps' ? 'Pedestrian steps' : `${kind} path`),
          kind,
          coordinates: segCoords,
          surface,
          smoothness,
          incline,
          kerb,
        });

        if (tags.name && !seenStreetNames.has(tags.name) && coord) {
          seenStreetNames.add(tags.name);
          streetLabels.push({
            id: `st-${el.id}`,
            name: tags.name,
            coordinates: coord,
          });
        }

        if (kind === 'steps' && coord) {
          features.push({
            id: `osm-steps-${el.id}`,
            type: 'steps',
            label: tags.name ? `Steps: ${tags.name}` : 'Pedestrian Steps (OSM)',
            coordinates: coord,
            details: `Surface: ${surface} · Slope: ${incline} · Ramp: ${tags.ramp || 'unknown'}`,
            surfaceTag: surface,
            slopeTag: incline,
            rampTag: tags.ramp || 'unknown',
            verified: true,
            source: 'osm',
          });
        } else if ((kind === 'footway' || kind === 'sidewalk' || kind === 'pedestrian') && coord) {
          features.push({
            id: `osm-path-${el.id}`,
            type: 'accessible_path',
            label: tags.name || 'Mapped Footpath (OSM)',
            coordinates: coord,
            details: `Surface: ${surface} · Smoothness: ${smoothness} · Incline: ${incline}`,
            surfaceTag: surface,
            slopeTag: incline,
            rampTag: kerb,
            verified: true,
            source: 'osm',
          });
        }
      }

      if (el.type === 'node' && coord) {
        if (tags.highway === 'bus_stop' || tags.public_transport === 'platform') {
          const stopName = tags.name || 'Bus Stop (OSM)';
          busStops.push({ id: `bus-${el.id}`, name: stopName, coordinates: coord });
          features.push({
            id: `osm-bus-${el.id}`,
            type: 'bus_stop',
            label: stopName,
            coordinates: coord,
            details: `Wheelchair boarding: ${tags.wheelchair || 'unknown'} · Shelter: ${tags.shelter || 'unknown'}`,
            rampTag: tags.wheelchair || 'unknown',
            verified: true,
            source: 'osm',
          });
        } else if (tags.highway === 'crossing') {
          features.push({
            id: `osm-cross-${el.id}`,
            type: 'crossing',
            label: tags.name || 'Pedestrian Crossing (OSM)',
            coordinates: coord,
            details: `Crossing type: ${tags.crossing || 'unknown'} · Tactile paving: ${tags.tactile_paving || 'unknown'} · Kerb: ${tags.kerb || 'unknown'}`,
            rampTag: tags.kerb || 'unknown',
            verified: true,
            source: 'osm',
          });
        } else if (tags.highway === 'street_lamp') {
          features.push({
            id: `osm-lamp-${el.id}`,
            type: 'street_lamp',
            label: 'Street Lamp (OSM)',
            coordinates: coord,
            details: `Lamp type: ${tags.lamp_type || 'unknown'}`,
            verified: true,
            source: 'osm',
          });
        } else if (tags.kerb || tags.ramp) {
          features.push({
            id: `osm-kerb-${el.id}`,
            type: 'ramp',
            label: tags.kerb ? `Kerb: ${tags.kerb}` : 'Mapped Ramp (OSM)',
            coordinates: coord,
            details: `Kerb: ${tags.kerb || 'unknown'} · Ramp: ${tags.ramp || 'unknown'}`,
            rampTag: tags.ramp || tags.kerb || 'unknown',
            verified: true,
            source: 'osm',
          });
        }

        if (tags.name && (tags.amenity || tags.shop || tags.tourism)) {
          landmarks.push({
            id: `osm-poi-${el.id}`,
            name: tags.name,
            address: tags['addr:street']
              ? `${tags['addr:housenumber'] ?? ''} ${tags['addr:street']}, Kumaraswamy Layout`.trim()
              : 'Kumaraswamy Layout, Bengaluru (OSM)',
            lat: coord.lat,
            lng: coord.lng,
            isDemo: false,
            source: 'osm',
          });
        }
      }
    }

    const bundle: OsmZoneDetailBundle = {
      fetchedAt: new Date().toISOString(),
      source: 'overpass',
      segments: segments.slice(0, 60),
      features: features.slice(0, 45),
      landmarks: landmarks.slice(0, 12),
      busStops: busStops.slice(0, 15),
      streetLabels: streetLabels.slice(0, 18),
    };

    writeCachedBundle(bundle);
    return bundle;
  } catch {
    return emptyUnavailable('Overpass OSM unreachable — showing cached & demo markers only.');
  }
}
