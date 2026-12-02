import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Navigation,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { InteractiveMap } from '../../components/map/InteractiveMap';
import type {
  AccessibilityPreferences,
  HazardReport,
  LatLng,
  MobilityProfile,
  PlacePoint,
  RouteCandidate,
  ScoredRoute,
} from '../../types';

interface RouteComparisonScreenProps {
  start: PlacePoint;
  destination: PlacePoint;
  userLocation: LatLng;
  preferences: AccessibilityPreferences;
  reports: HazardReport[];
  scoredRoutes: ScoredRoute[];
  hasVerifiedAccessibleOption: boolean;
  comparisonSummary: string;
  routingSource: 'osrm' | 'demo';
  routingNotice?: string;
  loading: boolean;
  error: string;
  onBack: () => void;
  onRetry: () => void;
  onChangeProfile: (profile: MobilityProfile) => void;
  onStartNavigation: (route: ScoredRoute) => void;
}

const PROFILES: MobilityProfile[] = [
  'Wheelchair User',
  'Older Adult',
  'Visually Impaired Pedestrian',
  'Recovering from Injury',
  'General Pedestrian',
];

export const RouteComparisonScreen: React.FC<RouteComparisonScreenProps> = ({
  start,
  destination,
  userLocation,
  preferences,
  reports,
  scoredRoutes,
  hasVerifiedAccessibleOption,
  comparisonSummary,
  routingSource,
  routingNotice,
  loading,
  error,
  onBack,
  onRetry,
  onChangeProfile,
  onStartNavigation,
}) => {
  const [expandedBreakdownId, setExpandedBreakdownId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2DDD5]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to search"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2DDD5] text-[#0F3D2E] hover:bg-[#ECFDF5] shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#0F3D2E] truncate">
                {start.name} → {destination.name}
              </h1>
              <p className="text-xs text-[#4B635B] truncate">
                {routingSource === 'osrm' ? 'OSRM Foot Routing' : 'Demo route fallback'} · {comparisonSummary}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="quick-profile-select" className="text-xs font-semibold text-[#4B635B] whitespace-nowrap">
              Profile:
            </label>
            <select
              id="quick-profile-select"
              value={preferences.profile}
              onChange={(e) => onChangeProfile(e.target.value as MobilityProfile)}
              className="min-h-[44px] rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] px-3 text-xs font-semibold text-[#0F3D2E]"
            >
              {PROFILES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 space-y-4">
        {routingNotice && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-medium text-amber-900 flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>{routingNotice}</span>
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" aria-busy="true">
            {[1, 2].map((n) => (
              <div key={n} className="rounded-3xl bg-white border border-[#E2DDD5] p-5 space-y-4 animate-pulse">
                <div className="h-56 rounded-2xl bg-[#F2EFE9]" />
                <div className="h-6 w-2/3 rounded bg-[#F2EFE9]" />
                <div className="h-4 w-full rounded bg-[#F2EFE9]" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 text-center space-y-3">
            <p className="text-sm font-semibold text-rose-900">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F3D2E] text-white text-sm font-semibold"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && scoredRoutes.length === 1 && (
          <div
            role="status"
            className="rounded-2xl bg-white border border-[#E2DDD5] px-4 py-2.5 flex items-center gap-2 text-xs font-medium text-[#4B635B]"
          >
            <Info className="w-4 h-4 text-[#0D9488] shrink-0" />
            <span>Only one walkable route found for this path.</span>
          </div>
        )}

        {!loading && !error && !hasVerifiedAccessibleOption && (
          <div
            role="status"
            className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3.5 flex items-start gap-3 text-sm text-amber-950"
          >
            <ShieldAlert className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">We couldn&apos;t verify a fully accessible route</div>
              <p className="text-xs text-amber-900 mt-0.5">
                Reported hazards or limited segment coverage affect available paths for {preferences.profile}. Inspect the cautions below before starting.
              </p>
            </div>
          </div>
        )}

        {!loading && !error && scoredRoutes.length > 0 && (
          <div
            className={`grid gap-5 ${
              scoredRoutes.length >= 2 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-3xl mx-auto'
            }`}
          >
            {scoredRoutes.map((item) => {
              const { candidate, breakdown, isRecommended } = item;
              const isExpanded = expandedBreakdownId === candidate.id;
              const routePreviewList: Array<{ candidate: RouteCandidate; isRecommended: boolean; isSelected: boolean }> = [
                { candidate, isRecommended, isSelected: true },
              ];

              return (
                <article
                  key={candidate.id}
                  data-testid={`route-card-${candidate.id}`}
                  className={`rounded-3xl bg-white border p-5 flex flex-col justify-between transition-shadow ${
                    isRecommended
                      ? 'border-[#157A54] shadow-md'
                      : 'border-[#E2DDD5] shadow-sm'
                  }`}
                >
                  <div className="space-y-4">
                    {/* Dedicated map preview for each route half */}
                    <InteractiveMap
                      center={candidate.geometry[0] ?? userLocation}
                      zoom={15}
                      userLocation={userLocation}
                      startPoint={start}
                      destinationPoint={destination}
                      routes={routePreviewList}
                      reports={reports}
                      className="h-56 sm:h-64 w-full"
                      compact
                      testId={`route-preview-map-${candidate.id}`}
                    />

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-xl font-bold text-[#0F3D2E]">
                          {candidate.label}
                        </h2>
                        {isRecommended && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#6EE7B7] text-xs font-bold text-[#0F3D2E]">
                            <ShieldCheck className="w-4 h-4 text-[#157A54]" />
                            <span>Recommended for you</span>
                          </span>
                        )}
                      </div>

                      {/* Clean unboxed tabular metadata */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#112A22] font-semibold tabular-nums">
                        <span>{candidate.metrics.durationMinutes} min</span>
                        <span aria-hidden="true" className="text-[#4B635B]">·</span>
                        <span>{(candidate.metrics.distanceMeters / 1000).toFixed(2)} km</span>
                        <span aria-hidden="true" className="text-[#4B635B]">·</span>
                        <span className={breakdown.hazardExposureCount > 0 ? 'text-[#EA580C]' : 'text-[#157A54]'}>
                          {breakdown.hazardExposureCount} hazard{breakdown.hazardExposureCount === 1 ? '' : 's'}
                        </span>
                        <span aria-hidden="true" className="text-[#4B635B]">·</span>
                        <span className="text-[#0F3D2E]">
                          Score {breakdown.totalScore}/100
                        </span>
                      </div>

                      <div className="mt-1.5 text-xs text-[#4B635B]">
                        Condition: <strong className="text-[#112A22]">{candidate.metrics.roadConditionLabel}</strong>
                        <span aria-hidden="true"> · </span>
                        Data coverage: <strong className="tabular-nums">{breakdown.confidencePercent}%</strong> ({breakdown.confidenceLevel})
                      </div>

                      <div
                        className={`mt-2 text-xs font-semibold ${
                          breakdown.verifiableAccessible ? 'text-[#157A54]' : 'text-[#B45309]'
                        }`}
                      >
                        {breakdown.suitabilityStatement}
                      </div>
                    </div>

                    {/* Why? Plain-language explanation */}
                    <div className="rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] p-3.5 text-xs text-[#112A22] leading-relaxed">
                      <strong className="text-[#0F3D2E]">
                        {isRecommended ? 'Why recommended? ' : 'Route summary: '}
                      </strong>
                      {breakdown.whyRecommended}
                    </div>

                    {/* Warnings */}
                    {breakdown.warnings.length > 0 && (
                      <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#B45309]">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Path Cautions</span>
                        </div>
                        <ul className="space-y-1 text-xs text-amber-950">
                          {breakdown.warnings.map((w, idx) => (
                            <li key={idx}>• {w}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Expandable Score Breakdown */}
                    <div>
                      <button
                        type="button"
                        onClick={() => setExpandedBreakdownId(isExpanded ? null : candidate.id)}
                        aria-expanded={isExpanded}
                        className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:underline"
                      >
                        <span>{isExpanded ? 'Hide score breakdown' : 'View score breakdown'}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {isExpanded && (
                        <div className="mt-2.5 rounded-2xl border border-[#E2DDD5] bg-[#FAF8F5] p-3 space-y-2">
                          {breakdown.factors.map((f) => (
                            <div key={f.key} className="text-xs flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-semibold text-[#0F3D2E]">{f.label}</div>
                                <div className="text-[11px] text-[#4B635B] truncate">{f.note}</div>
                              </div>
                              <div className="text-right font-mono-tabular shrink-0">
                                <span className="font-semibold text-[#112A22]">
                                  {Math.round(f.normalizedValue * 100)}%
                                </span>
                                <span className="text-[11px] text-[#4B635B] block">
                                  wt {Math.round(f.weight * 100)}%
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartNavigation(item)}
                    className={`mt-5 w-full min-h-[48px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                      isRecommended
                        ? 'bg-[#0F3D2E] text-white hover:bg-[#157A54]'
                        : 'bg-[#ECFDF5] text-[#0F3D2E] border border-[#A7F3D0] hover:bg-[#D1FAE5]'
                    }`}
                  >
                    {isRecommended ? <CheckCircle2 className="w-4 h-4" /> : <Navigation className="w-4 h-4" />}
                    <span>Start {candidate.label}</span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
