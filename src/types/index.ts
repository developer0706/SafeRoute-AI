export type MobilityProfile =
  | 'Wheelchair User'
  | 'Older Adult'
  | 'Visually Impaired Pedestrian'
  | 'Recovering from Injury'
  | 'General Pedestrian';

export type HazardCategory =
  | 'Broken Footpath'
  | 'Pothole'
  | 'Blocked Ramp'
  | 'Missing Ramp'
  | 'Staircase Obstruction'
  | 'Road Construction'
  | 'Unsafe Crossing'
  | 'Poor Lighting'
  | 'Waterlogging'
  | 'Other';

export type HazardSeverity = 'low' | 'medium' | 'high' | 'critical';

export type ReportStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Community Verified'
  | 'Resolved'
  | 'Disputed';

export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface BoundingBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface PlacePoint extends LatLng {
  id: string;
  name: string;
  address: string;
  isDemo?: boolean;
  source?: 'osm' | 'nominatim' | 'curated' | 'demo';
  mapUrl?: string;
}

export interface HazardReport {
  id: string;
  category: HazardCategory;
  coordinates: LatLng;
  locationPhrase: string;
  description: string;
  accessibilityImpact: string;
  photoDataUrl?: string;
  timestamp: string;
  reporterId: string;
  reporterName: string;
  anonymous: boolean;
  severity: HazardSeverity;
  severitySource: 'AI estimate' | 'Rule-based estimate' | 'User specified';
  status: ReportStatus;
  confirmations: number;
  disputes: number;
  votedUserIds: string[];
  affectedProfiles: MobilityProfile[];
  isDemo?: boolean;
  conditionUpdates?: Array<{
    id: string;
    note: string;
    timestamp: string;
    author: string;
  }>;
}

export interface AccessibilityFeatureMarker {
  id: string;
  type: 'ramp' | 'crossing' | 'accessible_path' | 'construction' | 'steps' | 'bus_stop' | 'street_lamp';
  label: string;
  coordinates: LatLng;
  details: string;
  surfaceTag?: string; // e.g. 'paved', 'asphalt', or 'unknown'
  slopeTag?: string; // e.g. '3%', or 'unknown'
  rampTag?: string; // e.g. 'yes', or 'unknown'
  verified: boolean;
  source: 'osm' | 'demo';
  isDemo?: boolean;
}

export interface OsmRoadwaySegment {
  id: string;
  name: string;
  kind: 'footway' | 'sidewalk' | 'pedestrian' | 'steps' | 'residential';
  coordinates: LatLng[];
  surface: string; // 'unknown' if untagged
  smoothness: string; // 'unknown' if untagged
  incline: string; // 'unknown' if untagged
  kerb: string; // 'unknown' if untagged
}

export interface OsmZoneDetailBundle {
  fetchedAt: string;
  source: 'overpass' | 'cache' | 'unavailable';
  statusMessage?: string;
  segments: OsmRoadwaySegment[];
  features: AccessibilityFeatureMarker[];
  landmarks: PlacePoint[];
  busStops: Array<{ id: string; name: string; coordinates: LatLng }>;
  streetLabels: Array<{ id: string; name: string; coordinates: LatLng }>;
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  coordinate: LatLng;
  streetName?: string;
}

export interface RouteMetrics {
  durationMinutes: number;
  distanceMeters: number;
  surfaceQuality: number | null; // null => 'unknown'
  footpathCoverage: number | null; // null => 'unknown'
  rampAvailability: number | null; // null => 'unknown'
  hasStairs: boolean;
  stairCount: number;
  maxSlopePercent: number | null; // null => 'unknown'
  crossingSafety: number | null;
  lightingQuality: number | null;
  dataCoverage: number; // 0..1
  roadConditionLabel: string; // includes 'unknown' when OSM lacks tags
  inDetailedZone: boolean;
}

export interface RouteCandidate {
  id: string;
  label: 'Fastest Way' | 'Safer & More Accessible' | 'Alternative Route';
  geometry: LatLng[];
  steps: RouteStep[];
  metrics: RouteMetrics;
  source: 'osrm' | 'demo';
}

export interface ScoreFactorDetail {
  key: string;
  label: string;
  normalizedValue: number;
  weight: number;
  contribution: number;
  note: string;
}

export interface RouteScoreBreakdown {
  totalScore: number;
  confidenceLevel: 'high' | 'moderate' | 'low';
  confidencePercent: number;
  verifiableAccessible: boolean;
  suitabilityStatement: string;
  whyRecommended: string;
  matchedHazards: Array<{
    report: HazardReport;
    distanceToRouteMeters: number;
    effectiveInfluence: number;
  }>;
  hazardExposureCount: number;
  verifiedHazardCount: number;
  unverifiedHazardCount: number;
  hardDisqualifiedReason?: string;
  warnings: string[];
  factors: ScoreFactorDetail[];
}

export interface ScoredRoute {
  candidate: RouteCandidate;
  breakdown: RouteScoreBreakdown;
  isRecommended: boolean;
}

export interface AccessibilityPreferences {
  profile: MobilityProfile;
  maxSlopePercent: number;
  avoidStairs: boolean;
  avoidUnevenSurfaces: boolean;
  preferAccessibleCrossings: boolean;
  voiceGuidance: boolean;
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  language: 'en' | 'es' | 'hi';
  anonymousReportingDefault: boolean;
  offlineDemoMode: boolean;
}

export interface SavedPlace extends PlacePoint {
  tag: 'Home' | 'Work' | 'Favorite' | 'Medical' | 'Transit';
  accessibilityNote?: string;
}

export interface JourneyFeedback {
  rating: number;
  comfortable?: boolean;
  accessibilityAccurate?: boolean;
  unexpectedObstacles?: boolean;
  wouldRecommend?: boolean;
  comment?: string;
  submittedAt: string;
}

export interface HistoryEntry {
  id: string;
  startName: string;
  destinationName: string;
  startCoords: LatLng;
  destinationCoords: LatLng;
  routeLabel: string;
  profileUsed: MobilityProfile;
  durationMinutes: number;
  distanceMeters: number;
  timestamp: string;
  feedback?: JourneyFeedback;
  isDemo?: boolean;
}

export type ExploreCategory =
  | 'Hospitals'
  | 'Restaurants'
  | 'Shopping'
  | 'Hotels'
  | 'Clothing'
  | 'Petrol Stations'
  | 'Coffee Shops'
  | 'Groceries';

export interface ExplorePOI {
  id: string;
  name: string;
  category: ExploreCategory;
  coordinates: LatLng;
  address: string;
  accessibilityNote: string;
  hasReportedAccessibility: boolean;
  source: 'overpass' | 'curated' | 'demo';
  mapUrl?: string;
}

export interface HighlightItem {
  id: string;
  category: 'Food & Dining' | 'Events' | 'Attractions' | 'Tourist Sites' | 'Hotels' | 'Local Experiences';
  title: string;
  subtitle: string;
  accessibilityHighlight: string;
  imageUrl: string;
  place: PlacePoint;
  isDemo: true;
}

export interface UserSession {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  authMethod: 'email' | 'phone' | 'google' | 'demo';
  signedInAt: string;
  isDemoSession: true;
}

export interface MapLayerVisibility {
  verifiedHazards: boolean;
  unverifiedReports: boolean;
  resolvedReports: boolean;
  ramps: boolean;
  crossings: boolean;
  construction: boolean;
  accessiblePaths: boolean;
  busStops: boolean;
  streetLamps: boolean;
}

export interface RouteConfidenceRecord {
  routeSignature: string;
  accurateCount: number;
  inaccurateCount: number;
  lastUpdated: string;
}

export type ActiveScreen =
  | 'login'
  | 'dashboard'
  | 'search'
  | 'comparison'
  | 'navigation'
  | 'journey-complete';

export type SidebarSection =
  | 'explore'
  | 'highlights'
  | 'community-pulse'
  | 'history'
  | 'my-reports'
  | 'preferences'
  | 'saved-places'
  | 'settings'
  | 'help';
