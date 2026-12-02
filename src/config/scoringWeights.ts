import type { HazardCategory, HazardSeverity, MobilityProfile, ReportStatus } from '../types';

export interface ProfileWeightConfig {
  travelTime: number;
  distance: number;
  surfaceQuality: number;
  footpathCoverage: number;
  rampAvailability: number;
  stairsAvoidance: number;
  slopeComfort: number;
  crossingSafety: number;
  lightingQuality: number;
  hazardSafety: number;
  reportFreshnessConfidence: number;
}

export const PROFILE_WEIGHTS: Record<MobilityProfile, ProfileWeightConfig> = {
  'Wheelchair User': {
    travelTime: 0.04,
    distance: 0.04,
    surfaceQuality: 0.14,
    footpathCoverage: 0.12,
    rampAvailability: 0.18,
    stairsAvoidance: 0.16,
    slopeComfort: 0.12,
    crossingSafety: 0.06,
    lightingQuality: 0.02,
    hazardSafety: 0.10,
    reportFreshnessConfidence: 0.02,
  },
  'Older Adult': {
    travelTime: 0.06,
    distance: 0.12,
    surfaceQuality: 0.16,
    footpathCoverage: 0.10,
    rampAvailability: 0.08,
    stairsAvoidance: 0.10,
    slopeComfort: 0.12,
    crossingSafety: 0.12,
    lightingQuality: 0.04,
    hazardSafety: 0.08,
    reportFreshnessConfidence: 0.02,
  },
  'Visually Impaired Pedestrian': {
    travelTime: 0.05,
    distance: 0.06,
    surfaceQuality: 0.10,
    footpathCoverage: 0.14,
    rampAvailability: 0.06,
    stairsAvoidance: 0.06,
    slopeComfort: 0.04,
    crossingSafety: 0.22,
    lightingQuality: 0.07,
    hazardSafety: 0.12,
    reportFreshnessConfidence: 0.08,
  },
  'Recovering from Injury': {
    travelTime: 0.05,
    distance: 0.14,
    surfaceQuality: 0.15,
    footpathCoverage: 0.10,
    rampAvailability: 0.10,
    stairsAvoidance: 0.16,
    slopeComfort: 0.12,
    crossingSafety: 0.08,
    lightingQuality: 0.02,
    hazardSafety: 0.06,
    reportFreshnessConfidence: 0.02,
  },
  'General Pedestrian': {
    travelTime: 0.24,
    distance: 0.20,
    surfaceQuality: 0.08,
    footpathCoverage: 0.08,
    rampAvailability: 0.04,
    stairsAvoidance: 0.04,
    slopeComfort: 0.04,
    crossingSafety: 0.10,
    lightingQuality: 0.06,
    hazardSafety: 0.09,
    reportFreshnessConfidence: 0.03,
  },
};

// Half-life in hours for exponential decay by hazard type
export const HAZARD_HALF_LIFE_HOURS: Record<HazardCategory, number> = {
  'Waterlogging': 18,
  'Blocked Ramp': 48,
  'Staircase Obstruction': 72,
  'Road Construction': 168, // 7 days
  'Pothole': 240,
  'Broken Footpath': 336, // 14 days
  'Unsafe Crossing': 336,
  'Poor Lighting': 240,
  'Missing Ramp': 720, // 30 days
  'Other': 96,
};

export const SEVERITY_WEIGHTS: Record<HazardSeverity, number> = {
  low: 0.28,
  medium: 0.55,
  high: 0.85,
  critical: 1.0,
};

export const VERIFICATION_WEIGHTS: Record<ReportStatus, number> = {
  'Community Verified': 1.0,
  'Under Review': 0.72,
  'Submitted': 0.52, // Unverified reports count at reduced weight
  'Disputed': 0.18,
  'Resolved': 0.0,
};
