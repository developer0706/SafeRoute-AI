import {
  HAZARD_HALF_LIFE_HOURS,
  PROFILE_WEIGHTS,
  SEVERITY_WEIGHTS,
  VERIFICATION_WEIGHTS,
} from '../config/scoringWeights';
import type {
  AccessibilityPreferences,
  HazardCategory,
  HazardReport,
  LatLng,
  MobilityProfile,
  PriorityLevel,
  RouteCandidate,
  RouteConfidenceRecord,
  RouteScoreBreakdown,
  ScoreFactorDetail,
  ScoredRoute,
} from '../types';

const EARTH_RADIUS_M = 6371000;

export function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Minimum distance in meters from point P to segment AB (flat local projection). */
export function pointToSegmentMeters(p: LatLng, a: LatLng, b: LatLng): number {
  const cosLat = Math.cos(toRadians(p.lat));
  const mPerDegLat = 111320;
  const mPerDegLng = 111320 * Math.max(0.2, cosLat);

  const px = (p.lng - a.lng) * mPerDegLng;
  const py = (p.lat - a.lat) * mPerDegLat;
  const bx = (b.lng - a.lng) * mPerDegLng;
  const by = (b.lat - a.lat) * mPerDegLat;

  const lenSq = bx * bx + by * by;
  if (lenSq < 1e-6) {
    return Math.hypot(px, py);
  }
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
  const projX = t * bx;
  const projY = t * by;
  return Math.hypot(px - projX, py - projY);
}

export function minDistanceToPolylineMeters(point: LatLng, polyline: LatLng[]): number {
  if (polyline.length === 0) return Infinity;
  if (polyline.length === 1) return haversineMeters(point, polyline[0]);

  let min = Infinity;
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = pointToSegmentMeters(point, polyline[i], polyline[i + 1]);
    if (d < min) min = d;
  }
  return min;
}

export function computeExponentialDecay(
  reportTimestampIso: string,
  category: HazardCategory,
  nowMs: number = Date.now(),
): number {
  const createdMs = new Date(reportTimestampIso).getTime();
  if (Number.isNaN(createdMs)) return 0.5;
  const ageHours = Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60));
  const halfLife = HAZARD_HALF_LIFE_HOURS[category] ?? 96;
  return Math.pow(0.5, ageHours / halfLife);
}

export function computeReportConfidence(report: HazardReport): number {
  if (report.status === 'Resolved') return 0;
  const netVotes = report.confirmations - report.disputes * 1.25;
  const voteBoost = Math.max(0, Math.min(0.45, netVotes * 0.1));
  const base =
    report.status === 'Community Verified'
      ? 0.55
      : report.status === 'Under Review'
        ? 0.45
        : report.status === 'Submitted'
          ? 0.35
          : 0.15;
  return Math.max(0.05, Math.min(1, base + voteBoost));
}

export function computeReportInfluence(
  report: HazardReport,
  nowMs: number = Date.now(),
): number {
  if (report.status === 'Resolved') return 0;
  const severity = SEVERITY_WEIGHTS[report.severity] ?? 0.5;
  const verification = VERIFICATION_WEIGHTS[report.status] ?? 0.5;
  const confidence = computeReportConfidence(report);
  const decay = computeExponentialDecay(report.timestamp, report.category, nowMs);
  return severity * verification * confidence * decay;
}

export interface PriorityAssessment {
  level: PriorityLevel;
  score: number;
  reasoning: string;
  reasons: string[];
}

export function formatRelativeAge(timestampIso: string, nowMs: number = Date.now()): string {
  const diffHours = Math.max(0, (nowMs - new Date(timestampIso).getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return 'reported just now';
  if (diffHours < 24) {
    const h = Math.round(diffHours);
    return `reported ${h} hour${h === 1 ? '' : 's'} ago`;
  }
  const days = Math.round(diffHours / 24);
  return `reported ${days} day${days === 1 ? '' : 's'} ago`;
}

export function computePriorityAssessment(
  report: HazardReport,
  nowMs: number = Date.now(),
): PriorityAssessment {
  if (report.status === 'Resolved') {
    return {
      level: 'Low',
      score: 0,
      reasoning: 'Low because: marked resolved by the community',
      reasons: ['marked resolved by the community'],
    };
  }

  const reasons: string[] = [];
  let points = 0;

  if (report.severity === 'critical') {
    points += 38;
    reasons.push('critical safety severity');
  } else if (report.severity === 'high') {
    points += 28;
    reasons.push('high safety severity');
  } else if (report.severity === 'medium') {
    points += 16;
  } else {
    points += 8;
  }

  if (
    report.category === 'Blocked Ramp' ||
    report.category === 'Missing Ramp' ||
    report.category === 'Staircase Obstruction'
  ) {
    points += 22;
    reasons.push('blocks wheelchair & step-free access');
  } else if (report.category === 'Unsafe Crossing') {
    points += 20;
    reasons.push('creates street-crossing risk');
  } else if (report.category === 'Broken Footpath' || report.category === 'Road Construction') {
    points += 15;
    reasons.push('obstructs primary footpath');
  }

  if (report.confirmations > 0) {
    points += Math.min(20, report.confirmations * 5);
    reasons.push(
      `${report.confirmations} confirmation${report.confirmations === 1 ? '' : 's'}`,
    );
  }

  if (report.disputes > report.confirmations) {
    points -= 18;
    reasons.push('currently disputed by community');
  }

  const affectedCount = report.affectedProfiles?.length ?? 1;
  if (affectedCount >= 3) {
    points += 12;
    reasons.push(`affects ${affectedCount} mobility groups`);
  }

  const decay = computeExponentialDecay(report.timestamp, report.category, nowMs);
  points = Math.round(points * (0.45 + 0.55 * decay));
  reasons.push(formatRelativeAge(report.timestamp, nowMs));

  const level: PriorityLevel =
    points >= 72 ? 'Critical' : points >= 48 ? 'High' : points >= 26 ? 'Medium' : 'Low';

  const topReasons = reasons.slice(0, 3);
  return {
    level,
    score: Math.max(0, Math.min(100, points)),
    reasoning: `${level} because: ${topReasons.join(', ')}`,
    reasons: topReasons,
  };
}

export function isDuplicateReport(
  candidate: { category: HazardCategory; coordinates: LatLng },
  existingReports: HazardReport[],
  options: { maxMeters?: number; maxAgeHours?: number; nowMs?: number } = {},
): HazardReport | null {
  const maxMeters = options.maxMeters ?? 30;
  const maxAgeHours = options.maxAgeHours ?? 72;
  const nowMs = options.nowMs ?? Date.now();

  for (const report of existingReports) {
    if (report.status === 'Resolved') continue;
    if (report.category !== candidate.category) continue;
    const ageHours = (nowMs - new Date(report.timestamp).getTime()) / (1000 * 60 * 60);
    if (ageHours > maxAgeHours) continue;
    const dist = haversineMeters(candidate.coordinates, report.coordinates);
    if (dist <= maxMeters) {
      return report;
    }
  }
  return null;
}

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

export function scoreRouteCandidate(
  candidate: RouteCandidate,
  allCandidates: RouteCandidate[],
  reports: HazardReport[],
  prefs: AccessibilityPreferences,
  feedbackRecords: RouteConfidenceRecord[] = [],
  nowMs: number = Date.now(),
): RouteScoreBreakdown {
  const profile: MobilityProfile = prefs.profile;
  const weights = PROFILE_WEIGHTS[profile];

  // Match active reports within 75 meters of the route polyline
  const matchedHazards = reports
    .filter((r) => r.status !== 'Resolved')
    .map((report) => ({
      report,
      distanceToRouteMeters: Math.round(minDistanceToPolylineMeters(report.coordinates, candidate.geometry)),
      effectiveInfluence: computeReportInfluence(report, nowMs),
    }))
    .filter((m) => m.distanceToRouteMeters <= 75 && m.effectiveInfluence > 0.03)
    .sort((a, b) => b.effectiveInfluence - a.effectiveInfluence);

  const verifiedHazardCount = matchedHazards.filter(
    (m) => m.report.status === 'Community Verified' || m.report.status === 'Under Review',
  ).length;
  const unverifiedHazardCount = matchedHazards.filter(
    (m) => m.report.status === 'Submitted' || m.report.status === 'Disputed',
  ).length;

  let totalInfluence = 0;
  let hasBlockedOrMissingRamp = false;
  let hasStairHazard = false;

  for (const item of matchedHazards) {
    let multiplier = 1.0;
    const cat = item.report.category;
    if (
      (profile === 'Wheelchair User' || profile === 'Recovering from Injury') &&
      (cat === 'Blocked Ramp' || cat === 'Missing Ramp' || cat === 'Staircase Obstruction')
    ) {
      multiplier = 1.65;
    }
    if (
      profile === 'Visually Impaired Pedestrian' &&
      (cat === 'Unsafe Crossing' || cat === 'Road Construction' || cat === 'Poor Lighting')
    ) {
      multiplier = 1.5;
    }
    if (cat === 'Blocked Ramp' || cat === 'Missing Ramp') hasBlockedOrMissingRamp = true;
    if (cat === 'Staircase Obstruction') hasStairHazard = true;

    totalInfluence += item.effectiveInfluence * multiplier;
  }

  const maxDuration = Math.max(...allCandidates.map((c) => c.metrics.durationMinutes), 1);
  const minDuration = Math.min(...allCandidates.map((c) => c.metrics.durationMinutes), maxDuration);
  const maxDistance = Math.max(...allCandidates.map((c) => c.metrics.distanceMeters), 1);
  const minDistance = Math.min(...allCandidates.map((c) => c.metrics.distanceMeters), maxDistance);

  const normTime =
    maxDuration === minDuration
      ? 0.85
      : clamp01(1 - (candidate.metrics.durationMinutes - minDuration) / Math.max(maxDuration, 10));
  const normDistance =
    maxDistance === minDistance
      ? 0.85
      : clamp01(1 - (candidate.metrics.distanceMeters - minDistance) / Math.max(maxDistance, 400));

  // Honest handling of unknown OSM tags (null -> conservative 0.45 neutral score, labeled 'unknown')
  const surfaceKnown = candidate.metrics.surfaceQuality !== null;
  const footpathKnown = candidate.metrics.footpathCoverage !== null;
  const rampKnown = candidate.metrics.rampAvailability !== null;
  const slopeKnown = candidate.metrics.maxSlopePercent !== null;
  const crossingKnown = candidate.metrics.crossingSafety !== null;
  const lightingKnown = candidate.metrics.lightingQuality !== null;

  const normSurface = clamp01(
    (candidate.metrics.surfaceQuality ?? 0.45) -
      (matchedHazards.some((m) => m.report.category === 'Broken Footpath' || m.report.category === 'Pothole')
        ? 0.25
        : 0),
  );
  const normFootpath = clamp01(candidate.metrics.footpathCoverage ?? 0.45);
  const normRamp = clamp01(
    (candidate.metrics.rampAvailability ?? 0.42) - (hasBlockedOrMissingRamp ? 0.45 : 0),
  );

  const stairPenaltyTriggered = candidate.metrics.hasStairs || hasStairHazard;
  const normStairsAvoidance = stairPenaltyTriggered
    ? Math.max(0, 0.15 - candidate.metrics.stairCount * 0.01)
    : 1.0;

  const slopeLimit = Math.max(2, prefs.maxSlopePercent || 8);
  const normSlope =
    candidate.metrics.maxSlopePercent === null
      ? 0.45
      : candidate.metrics.maxSlopePercent <= slopeLimit
        ? clamp01(1 - candidate.metrics.maxSlopePercent / (slopeLimit * 1.6))
        : clamp01(0.25 - (candidate.metrics.maxSlopePercent - slopeLimit) * 0.05);

  const normCrossing = clamp01(
    (candidate.metrics.crossingSafety ?? 0.45) -
      (matchedHazards.some((m) => m.report.category === 'Unsafe Crossing') ? 0.35 : 0),
  );
  const normLighting = clamp01(
    (candidate.metrics.lightingQuality ?? 0.45) -
      (matchedHazards.some((m) => m.report.category === 'Poor Lighting') ? 0.3 : 0),
  );
  const normHazardSafety = clamp01(Math.exp(-0.58 * totalInfluence));

  const feedbackMatch = feedbackRecords.find((f) => f.routeSignature === candidate.id);
  const feedbackAdjustment = feedbackMatch
    ? (feedbackMatch.accurateCount - feedbackMatch.inaccurateCount) * 0.06
    : 0;
  const normFreshnessConfidence = clamp01(candidate.metrics.dataCoverage + feedbackAdjustment);

  const adjWeights = { ...weights };
  if (prefs.avoidStairs) adjWeights.stairsAvoidance *= 1.35;
  if (prefs.avoidUnevenSurfaces) adjWeights.surfaceQuality *= 1.3;
  if (prefs.preferAccessibleCrossings) adjWeights.crossingSafety *= 1.3;

  const weightSum = Object.values(adjWeights).reduce((acc, w) => acc + w, 0) || 1;

  const factorInputs: Array<{
    key: keyof typeof adjWeights;
    label: string;
    value: number;
    note: string;
  }> = [
    {
      key: 'travelTime',
      label: 'Travel time',
      value: normTime,
      note: `${candidate.metrics.durationMinutes} min walk`,
    },
    {
      key: 'distance',
      label: 'Walking distance',
      value: normDistance,
      note: `${(candidate.metrics.distanceMeters / 1000).toFixed(2)} km`,
    },
    {
      key: 'surfaceQuality',
      label: 'Surface smoothness',
      value: normSurface,
      note: surfaceKnown ? candidate.metrics.roadConditionLabel : 'Surface tag: unknown',
    },
    {
      key: 'footpathCoverage',
      label: 'Footpath coverage',
      value: normFootpath,
      note: footpathKnown
        ? `${Math.round((candidate.metrics.footpathCoverage ?? 0) * 100)}% dedicated footpath`
        : 'Footpath coverage: unknown',
    },
    {
      key: 'rampAvailability',
      label: 'Ramps & curb cuts',
      value: normRamp,
      note: hasBlockedOrMissingRamp
        ? 'Blocked or missing ramp reported'
        : rampKnown
          ? `${Math.round((candidate.metrics.rampAvailability ?? 0) * 100)}% curb-cut coverage`
          : 'Ramp / kerb tag: unknown',
    },
    {
      key: 'stairsAvoidance',
      label: 'Step-free continuity',
      value: normStairsAvoidance,
      note: candidate.metrics.hasStairs
        ? `${candidate.metrics.stairCount} steps along path`
        : hasStairHazard
          ? 'Stair obstruction reported'
          : 'No steps mapped',
    },
    {
      key: 'slopeComfort',
      label: 'Gentle slope',
      value: normSlope,
      note: slopeKnown
        ? `Max grade ${candidate.metrics.maxSlopePercent!.toFixed(1)}% (limit ${slopeLimit}%)`
        : 'Slope / incline tag: unknown',
    },
    {
      key: 'crossingSafety',
      label: 'Crossing safety',
      value: normCrossing,
      note: crossingKnown
        ? `${Math.round(normCrossing * 100)}% protected crossings`
        : 'Crossing signals: unknown',
    },
    {
      key: 'lightingQuality',
      label: 'Street lighting',
      value: normLighting,
      note: lightingKnown
        ? `${Math.round(normLighting * 100)}% lit segments`
        : 'Street lighting: unknown',
    },
    {
      key: 'hazardSafety',
      label: 'Hazard avoidance',
      value: normHazardSafety,
      note:
        matchedHazards.length === 0
          ? 'No active hazards nearby'
          : `${verifiedHazardCount} verified, ${unverifiedHazardCount} unverified`,
    },
    {
      key: 'reportFreshnessConfidence',
      label: 'Data coverage & freshness',
      value: normFreshnessConfidence,
      note: `${Math.round(normFreshnessConfidence * 100)}% mapped & fresh`,
    },
  ];

  let weightedScore = 0;
  const factors: ScoreFactorDetail[] = factorInputs.map((f) => {
    const normalizedWeight = adjWeights[f.key] / weightSum;
    const contribution = f.value * normalizedWeight * 100;
    weightedScore += contribution;
    return {
      key: f.key,
      label: f.label,
      normalizedValue: Number(f.value.toFixed(2)),
      weight: Number(normalizedWeight.toFixed(3)),
      contribution: Number(contribution.toFixed(1)),
      note: f.note,
    };
  });

  let hardDisqualifiedReason: string | undefined;
  if (profile === 'Wheelchair User') {
    if (candidate.metrics.hasStairs) {
      weightedScore -= 34;
      hardDisqualifiedReason = `Includes ${candidate.metrics.stairCount} stairs without a step-free bypass`;
    } else if (hasBlockedOrMissingRamp) {
      weightedScore -= 26;
      hardDisqualifiedReason = 'Reported blocked or missing curb ramp along path';
    } else if (slopeKnown && candidate.metrics.maxSlopePercent! > slopeLimit) {
      weightedScore -= 20;
      hardDisqualifiedReason = `Slope (${candidate.metrics.maxSlopePercent!.toFixed(1)}%) exceeds your ${slopeLimit}% limit`;
    }
  } else if (
    profile === 'Recovering from Injury' &&
    (candidate.metrics.hasStairs || (prefs.avoidStairs && stairPenaltyTriggered))
  ) {
    weightedScore -= 25;
    hardDisqualifiedReason = 'Contains stairs or steep steps';
  }

  const totalScore = Math.max(5, Math.min(99, Math.round(weightedScore)));

  const confidencePercent = Math.round(clamp01(candidate.metrics.dataCoverage + feedbackAdjustment) * 100);
  const confidenceLevel =
    confidencePercent >= 75 ? 'high' : confidencePercent >= 48 ? 'moderate' : 'low';

  const verifiableAccessible =
    confidencePercent >= 45 &&
    surfaceKnown &&
    !hardDisqualifiedReason &&
    !(profile === 'Wheelchair User' && (candidate.metrics.hasStairs || hasBlockedOrMissingRamp));

  const warnings: string[] = [];
  if (hardDisqualifiedReason) {
    warnings.push(hardDisqualifiedReason);
  }
  for (const h of matchedHazards.slice(0, 3)) {
    const statusTag = h.report.status === 'Submitted' ? ' (unverified report)' : '';
    warnings.push(`${h.report.category} near ${h.report.locationPhrase}${statusTag}`);
  }
  if (!candidate.metrics.inDetailedZone || confidenceLevel === 'low') {
    warnings.push('Limited accessibility data here — surface, slope, or ramp tags unknown');
  }

  let suitabilityStatement = '';
  if (profile === 'Visually Impaired Pedestrian') {
    suitabilityStatement =
      confidenceLevel === 'low'
        ? `Low data coverage (${confidencePercent}%) — verify crossings locally`
        : `More suitable based on available data (${confidencePercent}% coverage)`;
  } else if (!verifiableAccessible) {
    suitabilityStatement = !candidate.metrics.inDetailedZone
      ? 'Limited accessibility data here (outside Kumaraswamy Layout zone)'
      : 'Could not verify full accessibility on this route';
  } else {
    suitabilityStatement =
      totalScore >= 80
        ? 'High accessibility match for your profile'
        : totalScore >= 62
          ? 'Moderate accessibility match with minor cautions'
          : 'Use caution — barriers reported';
  }

  const whyParts: string[] = [];
  if (matchedHazards.length === 0) {
    whyParts.push('minimal active hazard exposure');
  } else {
    whyParts.push(
      `${matchedHazards.length} reported hazard${matchedHazards.length === 1 ? '' : 's'} nearby`,
    );
  }
  if (!candidate.metrics.hasStairs && rampKnown && (candidate.metrics.rampAvailability ?? 0) >= 0.85) {
    whyParts.push('step-free curb cuts');
  }
  if (surfaceKnown && (candidate.metrics.surfaceQuality ?? 0) >= 0.8) {
    whyParts.push('smooth paved footpaths');
  }
  if (crossingKnown && (candidate.metrics.crossingSafety ?? 0) >= 0.8) {
    whyParts.push('protected crossings');
  }

  const whyRecommended =
    profile === 'Visually Impaired Pedestrian'
      ? `More suitable based on available data (${confidencePercent}% coverage): ${whyParts.join(', ')}.`
      : `For your ${profile} profile, this path shows ${whyParts.join(', ')}.`;

  return {
    totalScore,
    confidenceLevel,
    confidencePercent,
    verifiableAccessible,
    suitabilityStatement,
    whyRecommended,
    matchedHazards,
    hazardExposureCount: matchedHazards.length,
    verifiedHazardCount,
    unverifiedHazardCount,
    hardDisqualifiedReason,
    warnings,
    factors,
  };
}

export function rankRoutesForProfile(
  candidates: RouteCandidate[],
  reports: HazardReport[],
  prefs: AccessibilityPreferences,
  feedbackRecords: RouteConfidenceRecord[] = [],
  nowMs: number = Date.now(),
): {
  scoredRoutes: ScoredRoute[];
  hasVerifiedAccessibleOption: boolean;
  comparisonSummary: string;
} {
  if (candidates.length === 0) {
    return {
      scoredRoutes: [],
      hasVerifiedAccessibleOption: false,
      comparisonSummary: 'No routes available to compare.',
    };
  }

  const scored: ScoredRoute[] = candidates.map((candidate) => ({
    candidate,
    breakdown: scoreRouteCandidate(candidate, candidates, reports, prefs, feedbackRecords, nowMs),
    isRecommended: false,
  }));

  const sorted = [...scored].sort((a, b) => {
    if (b.breakdown.totalScore !== a.breakdown.totalScore) {
      return b.breakdown.totalScore - a.breakdown.totalScore;
    }
    if (a.breakdown.hazardExposureCount !== b.breakdown.hazardExposureCount) {
      return a.breakdown.hazardExposureCount - b.breakdown.hazardExposureCount;
    }
    return a.candidate.metrics.durationMinutes - b.candidate.metrics.durationMinutes;
  });

  const bestId = sorted[0].candidate.id;
  const hasVerifiedAccessibleOption = scored.some((r) => r.breakdown.verifiableAccessible);

  const tagged = scored.map((item) => ({
    ...item,
    isRecommended: item.candidate.id === bestId,
  }));

  let comparisonSummary = sorted[0].breakdown.whyRecommended;
  if (tagged.length >= 2) {
    const fastest = [...tagged].sort(
      (a, b) => a.candidate.metrics.durationMinutes - b.candidate.metrics.durationMinutes,
    )[0];
    const recommended = tagged.find((t) => t.isRecommended) ?? sorted[0];

    if (fastest.candidate.id !== recommended.candidate.id) {
      const extraMin = Math.max(
        1,
        recommended.candidate.metrics.durationMinutes - fastest.candidate.metrics.durationMinutes,
      );
      const fewerHazards = Math.max(
        0,
        fastest.breakdown.hazardExposureCount - recommended.breakdown.hazardExposureCount,
      );
      comparisonSummary =
        fewerHazards > 0
          ? `${extraMin} min longer, ${fewerHazards} fewer hazard${fewerHazards === 1 ? '' : 's'}`
          : `${extraMin} min longer, smoother & safer path`;
    } else {
      comparisonSummary = 'Fastest route is also your safest match right now';
    }
  }

  return {
    scoredRoutes: tagged,
    hasVerifiedAccessibleOption,
    comparisonSummary,
  };
}
