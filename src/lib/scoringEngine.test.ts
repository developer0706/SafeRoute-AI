import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeExponentialDecay,
  computePriorityAssessment,
  haversineMeters,
  isDuplicateReport,
  rankRoutesForProfile,
} from './scoringEngine';
import {
  buildDemoFallbackRoutes,
  DEFAULT_PREFERENCES,
  INITIAL_DEMO_REPORTS,
  KUMARASWAMY_CENTER,
} from '../mock/seedData';
import type { AccessibilityPreferences, HazardReport } from '../types';

test('haversineMeters measures accurate nearby distance in Kumaraswamy Layout', () => {
  const a = KUMARASWAMY_CENTER;
  const b = { lat: 12.9061, lng: 77.565 };
  const dist = haversineMeters(a, b);
  assert.ok(dist > 8 && dist < 15, `Expected ~11m, got ${dist}`);
});

test('exponential decay diminishes older reports according to half-life', () => {
  const nowMs = Date.now();
  const recent = new Date(nowMs - 1 * 3600 * 1000).toISOString();
  const old = new Date(nowMs - 18 * 3600 * 1000).toISOString();
  const dRecent = computeExponentialDecay(recent, 'Waterlogging', nowMs);
  const dOld = computeExponentialDecay(old, 'Waterlogging', nowMs);
  assert.ok(dRecent > 0.9);
  assert.ok(Math.abs(dOld - 0.5) < 0.05);
});

test('Wheelchair User recommends Route B over faster Route A with hazards in Kumaraswamy Layout', () => {
  const routes = buildDemoFallbackRoutes(
    { lat: 12.9056, lng: 77.5642 },
    { lat: 12.9092, lng: 77.5665 },
  );
  const prefs: AccessibilityPreferences = {
    ...DEFAULT_PREFERENCES,
    profile: 'Wheelchair User',
  };

  const result = rankRoutesForProfile(routes, INITIAL_DEMO_REPORTS, prefs);
  const recommended = result.scoredRoutes.find((r) => r.isRecommended);
  assert.ok(recommended);
  assert.equal(recommended.candidate.label, 'Safer & More Accessible');
  assert.ok(result.comparisonSummary.includes('min longer'));
});

test('Visually Impaired profile never uses "safe for blind pedestrians" wording', () => {
  const routes = buildDemoFallbackRoutes(
    { lat: 12.9056, lng: 77.5642 },
    { lat: 12.9092, lng: 77.5665 },
  );
  const prefs: AccessibilityPreferences = {
    ...DEFAULT_PREFERENCES,
    profile: 'Visually Impaired Pedestrian',
  };
  const result = rankRoutesForProfile(routes, INITIAL_DEMO_REPORTS, prefs);
  for (const r of result.scoredRoutes) {
    assert.ok(!r.breakdown.suitabilityStatement.toLowerCase().includes('safe for blind'));
    assert.ok(!r.breakdown.whyRecommended.toLowerCase().includes('safe for blind'));
  }
  const recommended = result.scoredRoutes.find((r) => r.isRecommended);
  assert.ok(
    recommended?.breakdown.suitabilityStatement
      .toLowerCase()
      .includes('more suitable based on available data'),
  );
});

test('Outside Kumaraswamy Layout zone marks missing OSM tags as unknown with low confidence', () => {
  const routes = buildDemoFallbackRoutes(
    { lat: 12.9716, lng: 77.5946 }, // MG Road (outside Kumaraswamy zone)
    { lat: 12.975, lng: 77.605 },
  );
  const result = rankRoutesForProfile(routes, INITIAL_DEMO_REPORTS, DEFAULT_PREFERENCES);
  assert.equal(result.hasVerifiedAccessibleOption, false);
  const surfaceFactor = result.scoredRoutes[0].breakdown.factors.find(
    (f) => f.key === 'surfaceQuality',
  );
  assert.ok(surfaceFactor?.note.toLowerCase().includes('unknown'));
  assert.equal(result.scoredRoutes[0].breakdown.confidenceLevel, 'low');
});

test('Confirming vs disputing a hazard report changes route scores', () => {
  const routes = buildDemoFallbackRoutes(
    { lat: 12.9056, lng: 77.5642 },
    { lat: 12.9092, lng: 77.5665 },
  );
  const prefs = { ...DEFAULT_PREFERENCES, profile: 'General Pedestrian' as const };
  const routeAHazard: HazardReport = {
    ...INITIAL_DEMO_REPORTS[0],
    status: 'Submitted',
    confirmations: 1,
    disputes: 0,
  };

  const unconfirmedScore = rankRoutesForProfile(routes, [routeAHazard], prefs).scoredRoutes[0]
    .breakdown.totalScore;

  const verifiedHazard: HazardReport = {
    ...routeAHazard,
    status: 'Community Verified',
    confirmations: 5,
    disputes: 0,
  };
  const verifiedScore = rankRoutesForProfile(routes, [verifiedHazard], prefs).scoredRoutes[0]
    .breakdown.totalScore;

  const disputedHazard: HazardReport = {
    ...routeAHazard,
    status: 'Disputed',
    confirmations: 1,
    disputes: 4,
  };
  const disputedScore = rankRoutesForProfile(routes, [disputedHazard], prefs).scoredRoutes[0]
    .breakdown.totalScore;

  assert.ok(verifiedScore < unconfirmedScore, 'Verified hazard should lower score more');
  assert.ok(disputedScore > verifiedScore, 'Disputed hazard should penalize less than verified');
});

test('Priority assessment outputs transparent reasoning', () => {
  const assessment = computePriorityAssessment(INITIAL_DEMO_REPORTS[1]);
  assert.ok(assessment.level === 'Critical' || assessment.level === 'High');
  assert.ok(assessment.reasoning.includes('because:'));
  assert.ok(assessment.reasoning.includes('confirmation'));
});

test('isDuplicateReport flags same category within 30m', () => {
  const dup = isDuplicateReport(
    {
      category: 'Blocked Ramp',
      coordinates: { lat: 12.90785, lng: 77.56622 },
    },
    INITIAL_DEMO_REPORTS,
  );
  assert.ok(dup);
  assert.equal(dup.id, 'rep-kl-2');
});
