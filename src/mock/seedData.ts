import type {
  AccessibilityFeatureMarker,
  AccessibilityPreferences,
  BoundingBox,
  HazardReport,
  HighlightItem,
  HistoryEntry,
  LatLng,
  PlacePoint,
  RouteCandidate,
  SavedPlace,
} from '../types';

// Kumaraswamy Layout, South Bengaluru (~12.906°N, 77.565°E)
export const KUMARASWAMY_CENTER: LatLng = {
  lat: 12.906,
  lng: 77.565,
};

// Detailed coverage zone bounding box around Kumaraswamy Layout 1st & 2nd Stage + Nominatim centroid
export const KUMARASWAMY_ZONE_BOUNDS: BoundingBox = {
  south: 12.895,
  west: 77.552,
  north: 12.919,
  east: 77.577,
};

// Soft Bengaluru metropolitan bounds
export const BENGALURU_MAX_BOUNDS: BoundingBox = {
  south: 12.78,
  west: 77.42,
  north: 13.15,
  east: 77.78,
};

export const DEFAULT_USER_COORDS: LatLng = KUMARASWAMY_CENTER;

export const DEMO_OTP_CODE = '123456';

export const DEFAULT_PREFERENCES: AccessibilityPreferences = {
  profile: 'Wheelchair User',
  maxSlopePercent: 5,
  avoidStairs: true,
  avoidUnevenSurfaces: true,
  preferAccessibleCrossings: true,
  voiceGuidance: true,
  highContrast: false,
  largeText: false,
  reducedMotion: false,
  language: 'en',
  anonymousReportingDefault: false,
  offlineDemoMode: false,
};

export const DEMO_SUGGESTED_PLACES: PlacePoint[] = [
  {
    id: 'kl-place-dsi',
    name: 'Dayananda Sagar Institutions Gate',
    address: 'Shavige Malleshwara Hills, Kumaraswamy Layout, Bengaluru',
    lat: 12.9092,
    lng: 77.5665,
    isDemo: true,
    source: 'demo',
  },
  {
    id: 'kl-place-14th-cross',
    name: '14th Cross Bus Stop & Park',
    address: '14th Cross Rd, Kumaraswamy Layout Stage 1, Bengaluru',
    lat: 12.9045,
    lng: 77.5638,
    isDemo: true,
    source: 'demo',
  },
  {
    id: 'kl-place-vasavi',
    name: 'Vasavi Temple Road Corner',
    address: 'Kumaraswamy Layout Stage 2, Bengaluru',
    lat: 12.9022,
    lng: 77.5669,
    isDemo: true,
    source: 'demo',
  },
  {
    id: 'kl-place-sagar-hosp',
    name: 'Sagar Hospitals Tilak Nagar / Jayanagar Link',
    address: 'Kumaraswamy Layout East Approach, Bengaluru',
    lat: 12.9086,
    lng: 77.5718,
    isDemo: true,
    source: 'demo',
  },
  {
    id: 'kl-place-yelachenahalli',
    name: 'Yelachenahalli Metro Station (Lift Access)',
    address: 'Kanakapura Rd, near Kumaraswamy Layout, Bengaluru',
    lat: 12.8962,
    lng: 77.5701,
    isDemo: true,
    source: 'demo',
  },
  {
    id: 'kl-place-isro-layout',
    name: 'ISRO Layout Garden Promenade',
    address: 'ISRO Layout, South Bengaluru',
    lat: 12.8998,
    lng: 77.5608,
    isDemo: true,
    source: 'demo',
  },
];

export const INITIAL_SAVED_PLACES: SavedPlace[] = [
  {
    id: 'saved-kl-home',
    name: 'Home (Kumaraswamy Layout Stage 1)',
    address: '5th Main Rd, Kumaraswamy Layout, Bengaluru',
    lat: 12.9056,
    lng: 77.5642,
    tag: 'Home',
    accessibilityNote: 'Level gate entry; footpath ramps verified on east side.',
    isDemo: true,
    source: 'demo',
  },
  {
    id: 'saved-kl-campus',
    name: 'Dayananda Sagar Campus Plaza',
    address: 'Shavige Malleshwara Hills, Kumaraswamy Layout',
    lat: 12.9092,
    lng: 77.5665,
    tag: 'Work',
    accessibilityNote: 'Gentle sloped approach from 1st Stage main road.',
    isDemo: true,
    source: 'demo',
  },
  {
    id: 'saved-kl-metro',
    name: 'Yelachenahalli Metro Lift Entrance',
    address: 'Kanakapura Rd, South Bengaluru',
    lat: 12.8962,
    lng: 77.5701,
    tag: 'Transit',
    accessibilityNote: 'Step-free street-to-concourse elevator and tactile tiles.',
    isDemo: true,
    source: 'demo',
  },
];

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

export const INITIAL_DEMO_REPORTS: HazardReport[] = [
  {
    id: 'rep-kl-1',
    category: 'Broken Footpath',
    coordinates: { lat: 12.9068, lng: 77.5656 },
    locationPhrase: 'Kumaraswamy Layout 1st Stage Main Rd (near 8th Cross)',
    description: 'Broken storm-drain slab leaves an uneven 7 cm gap across the footpath.',
    accessibilityImpact: 'Wheelchair casters can catch; trip risk for older adults.',
    timestamp: hoursAgo(5),
    reporterId: 'demo-user-ananya',
    reporterName: 'Ananya R.',
    anonymous: false,
    severity: 'high',
    severitySource: 'AI estimate',
    status: 'Community Verified',
    confirmations: 4,
    disputes: 0,
    votedUserIds: ['demo-user-ananya', 'demo-user-karthik', 'demo-user-meera', 'demo-user-dev'],
    affectedProfiles: ['Wheelchair User', 'Older Adult', 'Recovering from Injury'],
    isDemo: true,
  },
  {
    id: 'rep-kl-2',
    category: 'Blocked Ramp',
    coordinates: { lat: 12.9078, lng: 77.5662 },
    locationPhrase: 'Shavige Malleshwara Corner Curb Cut',
    description: 'Parked two-wheelers block the tactile curb ramp at the corner crossing.',
    accessibilityImpact: 'Blocks step-free wheelchair and rollator street crossing.',
    timestamp: hoursAgo(12),
    reporterId: 'demo-user-karthik',
    reporterName: 'Karthik B.',
    anonymous: false,
    severity: 'critical',
    severitySource: 'AI estimate',
    status: 'Community Verified',
    confirmations: 3,
    disputes: 0,
    votedUserIds: ['demo-user-karthik', 'demo-user-ananya', 'demo-user-priya'],
    affectedProfiles: ['Wheelchair User', 'Older Adult', 'Recovering from Injury'],
    isDemo: true,
  },
  {
    id: 'rep-kl-3',
    category: 'Unsafe Crossing',
    coordinates: { lat: 12.9036, lng: 77.5678 },
    locationPhrase: 'Outer Ring Rd Service Junction',
    description: 'Faded zebra stripes and no audible pedestrian signal at fast-turning lane.',
    accessibilityImpact: 'Reduces crossing predictability for visually impaired and older pedestrians.',
    timestamp: hoursAgo(26),
    reporterId: 'demo-user-meera',
    reporterName: 'Anonymous Explorer',
    anonymous: true,
    severity: 'high',
    severitySource: 'AI estimate',
    status: 'Under Review',
    confirmations: 2,
    disputes: 0,
    votedUserIds: ['demo-user-meera', 'demo-user-dev'],
    affectedProfiles: ['Visually Impaired Pedestrian', 'Older Adult', 'General Pedestrian'],
    isDemo: true,
  },
  {
    id: 'rep-kl-4',
    category: 'Waterlogging',
    coordinates: { lat: 12.9049, lng: 77.5629 },
    locationPhrase: '14th Cross Corner Drain, Kumaraswamy Layout',
    description: 'Pooled rainwater covers the footpath edge after evening showers.',
    accessibilityImpact: 'Slippery footing and obscured curb edge.',
    timestamp: hoursAgo(3),
    reporterId: 'demo-user-priya',
    reporterName: 'Priya S.',
    anonymous: false,
    severity: 'medium',
    severitySource: 'Rule-based estimate',
    status: 'Submitted',
    confirmations: 1,
    disputes: 0,
    votedUserIds: ['demo-user-priya'],
    affectedProfiles: ['Older Adult', 'Visually Impaired Pedestrian', 'Wheelchair User'],
    isDemo: true,
  },
  {
    id: 'rep-kl-5',
    category: 'Missing Ramp',
    coordinates: { lat: 12.9019, lng: 77.5648 },
    locationPhrase: 'Vasavi Temple Rd Junction',
    description: 'High kerb without ramp on the south corner.',
    accessibilityImpact: 'Requires 40m detour to nearest sloped driveway.',
    timestamp: hoursAgo(42),
    reporterId: 'demo-user-dev',
    reporterName: 'Dev N.',
    anonymous: false,
    severity: 'high',
    severitySource: 'AI estimate',
    status: 'Resolved',
    confirmations: 5,
    disputes: 0,
    votedUserIds: ['demo-user-dev'],
    affectedProfiles: ['Wheelchair User', 'Recovering from Injury'],
    isDemo: true,
    conditionUpdates: [
      {
        id: 'upd-kl-1',
        note: 'Concrete beveled kerb ramp added at corner (Demo update).',
        timestamp: hoursAgo(4),
        author: 'Bengaluru Walkability Volunteers (Demo)',
      },
    ],
  },
];

export const DEMO_ACCESSIBILITY_MARKERS: AccessibilityFeatureMarker[] = [
  {
    id: 'kl-feat-ramp-1',
    type: 'ramp',
    label: 'Level Curb Ramp — 14th Cross Park',
    coordinates: { lat: 12.9046, lng: 77.5641 },
    details: 'Gentle beveled concrete ramp connecting park walkway to street level.',
    surfaceTag: 'concrete',
    slopeTag: '4%',
    rampTag: 'yes',
    verified: true,
    source: 'demo',
    isDemo: true,
  },
  {
    id: 'kl-feat-cross-1',
    type: 'crossing',
    label: 'Raised Zebra Crossing — 1st Stage',
    coordinates: { lat: 12.9057, lng: 77.5632 },
    details: 'Speed-table pedestrian crossing with clear curb cutouts.',
    surfaceTag: 'asphalt',
    slopeTag: '2%',
    rampTag: 'yes',
    verified: true,
    source: 'demo',
    isDemo: true,
  },
  {
    id: 'kl-feat-path-1',
    type: 'accessible_path',
    label: 'Tree-Lined Park Edge Footpath',
    coordinates: { lat: 12.9063, lng: 77.5618 },
    details: 'Wide paved residential footpath shaded by avenue trees.',
    surfaceTag: 'paved',
    slopeTag: '3%',
    rampTag: 'yes',
    verified: true,
    source: 'demo',
    isDemo: true,
  },
];

export const INITIAL_DEMO_HISTORY: HistoryEntry[] = [
  {
    id: 'hist-kl-1',
    startName: 'Home (Kumaraswamy Layout Stage 1)',
    destinationName: '14th Cross Bus Stop & Park',
    startCoords: { lat: 12.9056, lng: 77.5642 },
    destinationCoords: { lat: 12.9045, lng: 77.5638 },
    routeLabel: 'Safer & More Accessible',
    profileUsed: 'Wheelchair User',
    durationMinutes: 6,
    distanceMeters: 410,
    timestamp: hoursAgo(22),
    feedback: {
      rating: 5,
      comfortable: true,
      accessibilityAccurate: true,
      unexpectedObstacles: false,
      wouldRecommend: true,
      comment: 'Level park edge footpath was smooth and shaded.',
      submittedAt: hoursAgo(21),
    },
    isDemo: true,
  },
  {
    id: 'hist-kl-2',
    startName: '14th Cross Bus Stop & Park',
    destinationName: 'Dayananda Sagar Institutions Gate',
    startCoords: { lat: 12.9045, lng: 77.5638 },
    destinationCoords: { lat: 12.9092, lng: 77.5665 },
    routeLabel: 'Safer & More Accessible',
    profileUsed: 'Older Adult',
    durationMinutes: 11,
    distanceMeters: 780,
    timestamp: hoursAgo(70),
    feedback: {
      rating: 4,
      comfortable: true,
      accessibilityAccurate: true,
      unexpectedObstacles: false,
      wouldRecommend: true,
      submittedAt: hoursAgo(69),
    },
    isDemo: true,
  },
];

export const DEMO_HIGHLIGHTS: HighlightItem[] = [
  {
    id: 'hl-dining',
    category: 'Food & Dining',
    title: 'Garden Veranda Darshini & Cafe',
    subtitle: 'Level stone courtyard entry and spacious outdoor seating near 14th Cross.',
    accessibilityHighlight: 'Step-free entrance · Ground-floor seating · Quiet lane',
    imageUrl: '/src/assets/images/highlight_dining_patio_1795456609683.jpg',
    place: {
      id: 'kl-hl-1',
      name: '14th Cross Garden Cafe Area',
      address: '14th Cross Rd, Kumaraswamy Layout, Bengaluru',
      lat: 12.9047,
      lng: 77.5636,
      isDemo: true,
      source: 'demo',
    },
    isDemo: true,
  },
  {
    id: 'hl-attractions',
    category: 'Attractions',
    title: 'Kumaraswamy Park Morning Loop',
    subtitle: 'Smooth paved garden walkway with shady rain trees and frequent resting benches.',
    accessibilityHighlight: 'Zero stairs · Gentle grade · Resting benches',
    imageUrl: '/src/assets/images/highlight_botanic_walkway_1795456610323.jpg',
    place: {
      id: 'kl-hl-2',
      name: 'Kumaraswamy Layout Neighborhood Park',
      address: '1st Stage, Kumaraswamy Layout, Bengaluru',
      lat: 12.9052,
      lng: 77.5625,
      isDemo: true,
      source: 'demo',
    },
    isDemo: true,
  },
  {
    id: 'hl-events',
    category: 'Events',
    title: 'South Bengaluru Weekend Crafts Bazaar',
    subtitle: 'Wide level walkway stalls with accessible paths near ISRO Layout park.',
    accessibilityHighlight: 'Flat stone path · Wide aisles · Morning hours',
    imageUrl: '/src/assets/images/highlight_weekend_market_1795456611525.jpg',
    place: {
      id: 'kl-hl-3',
      name: 'ISRO Layout Promenade Plaza',
      address: 'ISRO Layout, Bengaluru',
      lat: 12.8998,
      lng: 77.5608,
      isDemo: true,
      source: 'demo',
    },
    isDemo: true,
  },
  {
    id: 'hl-tourist',
    category: 'Tourist Sites',
    title: 'Shavige Malleshwara Cultural Pavilion',
    subtitle: 'Architectural ramp access and tree-lined campus walkway.',
    accessibilityHighlight: 'Sloped ramp entry · Shaded footpaths · Campus benches',
    imageUrl: '/src/assets/images/highlight_cultural_museum_1795456611579.jpg',
    place: {
      id: 'kl-hl-4',
      name: 'Shavige Malleshwara Hills Plaza',
      address: 'Kumaraswamy Layout, Bengaluru',
      lat: 12.9092,
      lng: 77.5665,
      isDemo: true,
      source: 'demo',
    },
    isDemo: true,
  },
  {
    id: 'hl-hotels',
    category: 'Hotels',
    title: 'The Willow Bengaluru Green Stay',
    subtitle: 'Flush threshold entry and step-free ground suites off Kanakapura Road.',
    accessibilityHighlight: 'Flush doorway · Lift access · Quiet residential street',
    imageUrl: '/src/assets/images/highlight_boutique_hotel_1795456612017.jpg',
    place: {
      id: 'kl-hl-5',
      name: 'Kanakapura Rd Boutique Stay',
      address: 'Near Yelachenahalli Metro, Bengaluru',
      lat: 12.8974,
      lng: 77.5688,
      isDemo: true,
      source: 'demo',
    },
    isDemo: true,
  },
  {
    id: 'hl-local',
    category: 'Local Experiences',
    title: 'Vasavi Temple Heritage Walk',
    subtitle: 'Calm residential lanes ideal for early-morning accessible walks.',
    accessibilityHighlight: 'Low traffic lanes · Morning shade · Even side streets',
    imageUrl: '/src/assets/images/highlight_cultural_museum_1795456611579.jpg',
    place: {
      id: 'kl-hl-6',
      name: 'Vasavi Temple Road',
      address: 'Kumaraswamy Layout Stage 2, Bengaluru',
      lat: 12.9022,
      lng: 77.5669,
      isDemo: true,
      source: 'demo',
    },
    isDemo: true,
  },
];

export function isInsideKumaraswamyZone(pt: LatLng): boolean {
  return (
    pt.lat >= KUMARASWAMY_ZONE_BOUNDS.south &&
    pt.lat <= KUMARASWAMY_ZONE_BOUNDS.north &&
    pt.lng >= KUMARASWAMY_ZONE_BOUNDS.west &&
    pt.lng <= KUMARASWAMY_ZONE_BOUNDS.east
  );
}

/**
 * Builds two contrasting demo routes in Kumaraswamy Layout (or around start/dest)
 * when OSRM is unreachable or in offline demo mode.
 */
export function buildDemoFallbackRoutes(start: LatLng, dest: LatLng): RouteCandidate[] {
  const inZone = isInsideKumaraswamyZone(start) || isInsideKumaraswamyZone(dest);
  const midLat = (start.lat + dest.lat) / 2;
  const midLng = (start.lng + dest.lng) / 2;

  const routeAGeom: LatLng[] = inZone
    ? [
        start,
        { lat: 12.9068, lng: 77.5656 }, // passes Broken Footpath (rep-kl-1)
        { lat: 12.9078, lng: 77.5662 }, // passes Blocked Ramp (rep-kl-2)
        dest,
      ]
    : [
        start,
        { lat: midLat + 0.001, lng: midLng - 0.0005 },
        dest,
      ];

  const routeBGeom: LatLng[] = inZone
    ? [
        start,
        { lat: 12.9057, lng: 77.5632 }, // Raised Zebra Crossing
        { lat: 12.9046, lng: 77.5641 }, // Level Curb Ramp — 14th Cross Park
        { lat: 12.9063, lng: 77.5618 }, // Tree-Lined Park Edge Footpath
        dest,
      ]
    : [
        start,
        { lat: midLat - 0.0012, lng: midLng + 0.0012 },
        dest,
      ];

  return [
    {
      id: 'demo-kl-fastest',
      label: 'Fastest Way',
      geometry: routeAGeom,
      steps: [
        {
          instruction: 'Head along 1st Stage Main Road toward 8th Cross',
          distanceMeters: 290,
          durationSeconds: 220,
          coordinate: routeAGeom[0],
          streetName: '1st Stage Main Rd',
        },
        {
          instruction: 'Watch for broken drain slab and blocked corner ramp',
          distanceMeters: 310,
          durationSeconds: 240,
          coordinate: routeAGeom[1],
          streetName: 'Shavige Malleshwara Corner',
        },
        {
          instruction: 'Continue direct toward your destination',
          distanceMeters: 210,
          durationSeconds: 150,
          coordinate: routeAGeom[Math.min(2, routeAGeom.length - 1)],
        },
      ],
      metrics: {
        durationMinutes: 10,
        distanceMeters: 810,
        surfaceQuality: inZone ? 0.48 : null,
        footpathCoverage: inZone ? 0.68 : null,
        rampAvailability: inZone ? 0.45 : null,
        hasStairs: false,
        stairCount: 0,
        maxSlopePercent: inZone ? 7.1 : null,
        crossingSafety: inZone ? 0.48 : null,
        lightingQuality: inZone ? 0.65 : null,
        dataCoverage: inZone ? 0.78 : 0.32,
        roadConditionLabel: inZone
          ? 'Broken slabs & blocked corner curb cut'
          : 'Surface, slope & ramp tags unknown',
        inDetailedZone: inZone,
      },
      source: 'demo',
    },
    {
      id: 'demo-kl-accessible',
      label: 'Safer & More Accessible',
      geometry: routeBGeom,
      steps: [
        {
          instruction: 'Take the level footpath beside 14th Cross Park',
          distanceMeters: 380,
          durationSeconds: 295,
          coordinate: routeBGeom[0],
          streetName: '14th Cross Park Lane',
        },
        {
          instruction: 'Cross at the raised zebra crossing with curb ramps',
          distanceMeters: 360,
          durationSeconds: 280,
          coordinate: routeBGeom[1],
          streetName: '1st Stage Park Crossing',
        },
        {
          instruction: 'Follow shaded residential footpath gently to destination',
          distanceMeters: 320,
          durationSeconds: 265,
          coordinate: routeBGeom[Math.min(2, routeBGeom.length - 1)],
        },
      ],
      metrics: {
        durationMinutes: 14,
        distanceMeters: 1060,
        surfaceQuality: inZone ? 0.92 : null,
        footpathCoverage: inZone ? 0.95 : null,
        rampAvailability: inZone ? 0.94 : null,
        hasStairs: false,
        stairCount: 0,
        maxSlopePercent: inZone ? 3.0 : null,
        crossingSafety: inZone ? 0.91 : null,
        lightingQuality: inZone ? 0.88 : null,
        dataCoverage: inZone ? 0.87 : 0.35,
        roadConditionLabel: inZone
          ? 'Level park footpaths & beveled curb ramps'
          : 'Surface, slope & ramp tags unknown',
        inDetailedZone: inZone,
      },
      source: 'demo',
    },
  ];
}
