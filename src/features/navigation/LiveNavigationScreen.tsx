import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Flag,
  Footprints,
  LocateFixed,
  Mic,
  Navigation,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { InteractiveMap } from '../../components/map/InteractiveMap';
import { haversineMeters } from '../../lib/scoringEngine';
import { DEMO_ACCESSIBILITY_MARKERS } from '../../mock/seedData';
import type {
  HazardReport,
  LatLng,
  MapLayerVisibility,
  PlacePoint,
  ScoredRoute,
} from '../../types';

interface LiveNavigationScreenProps {
  route: ScoredRoute;
  start: PlacePoint;
  destination: PlacePoint;
  reports: HazardReport[];
  layerVisibility: MapLayerVisibility;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onOpenReportModal: (currentCoords: LatLng) => void;
  onEndTrip: () => void;
}

const ENCOURAGEMENTS = [
  "You're doing great! Your destination is getting closer.",
  'Steady pace, Explorer — smooth footpaths ahead.',
  'Looking good! Stay on the accessible side of the walkway.',
];

export const LiveNavigationScreen: React.FC<LiveNavigationScreenProps> = ({
  route,
  start,
  destination,
  reports,
  layerVisibility,
  voiceEnabled,
  onToggleVoice,
  onOpenReportModal,
  onEndTrip,
}) => {
  const pathPoints = route.candidate.geometry;
  const [simIndex, setSimIndex] = useState(0);
  const [livePosition, setLivePosition] = useState<LatLng>(pathPoints[0] ?? start);
  const [recenterTick, setRecenterTick] = useState(0);

  // Watch live geolocation when available, while allowing Simulated Walk demo stepping
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (simIndex === 0) {
          setLivePosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        }
      },
      () => {
        // Ignore denied watchPosition; simulated walk works cleanly
      },
      { enableHighAccuracy: true, maximumAge: 10000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [simIndex]);

  const progressRatio =
    pathPoints.length > 1 ? Math.min(1, simIndex / (pathPoints.length - 1)) : 0;
  const remainingMinutes = Math.max(
    1,
    Math.round(route.candidate.metrics.durationMinutes * (1 - progressRatio)),
  );
  const remainingMeters = Math.max(
    0,
    Math.round(route.candidate.metrics.distanceMeters * (1 - progressRatio)),
  );

  const steps = route.candidate.steps;
  const currentStepIndex = Math.min(
    steps.length - 1,
    Math.floor(progressRatio * steps.length),
  );
  const currentStep = steps[currentStepIndex] ?? {
    instruction: 'Continue along your selected accessible path',
    distanceMeters: remainingMeters,
  };

  // Detect any active hazard within ~50m of current position
  const nearbyWarningHazard = reports.find(
    (r) =>
      r.status !== 'Resolved' &&
      haversineMeters(livePosition, r.coordinates) <= 55,
  );

  const encouragement = ENCOURAGEMENTS[simIndex % ENCOURAGEMENTS.length];

  // Optional Web Speech synthesis guidance
  useEffect(() => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const message = nearbyWarningHazard
      ? `Careful, Explorer! ${nearbyWarningHazard.category} reported ahead near ${nearbyWarningHazard.locationPhrase}.`
      : currentStep.instruction;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(message);
      utter.rate = 0.96;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis errors
    }
  }, [currentStepIndex, nearbyWarningHazard?.id, voiceEnabled]);

  const handleSimulatedStep = () => {
    if (pathPoints.length <= 1) return;
    const nextIdx = Math.min(pathPoints.length - 1, simIndex + 1);
    setSimIndex(nextIdx);
    setLivePosition(pathPoints[nextIdx]);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      {/* Large Next Instruction Card */}
      <header className="bg-[#0F3D2E] text-white px-4 py-4 shadow-md">
        <div className="max-w-5xl mx-auto flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#157A54] flex items-center justify-center shrink-0">
              <Navigation className="w-6 h-6 text-[#D1FAE5]" />
            </div>
            <div>
              <div className="text-xs font-medium text-[#A7F3D0]">
                {route.candidate.label} · {encouragement}
              </div>
              <h1 className="font-display text-lg sm:text-xl font-bold mt-0.5 leading-snug">
                {currentStep.instruction}
              </h1>
              <div className="mt-1 flex items-center gap-3 text-xs text-[#D1FAE5] tabular-nums">
                <span>ETA {remainingMinutes} min</span>
                <span aria-hidden="true">·</span>
                <span>{remainingMeters} m remaining</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 flex flex-col gap-3">
        {/* ~50m Approaching Hazard Alert */}
        {nearbyWarningHazard && (
          <div
            role="alert"
            className="rounded-2xl bg-amber-50 border border-[#EA580C] px-4 py-3 flex items-start gap-3 shadow-sm"
          >
            <AlertTriangle className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-[#9A3412]">
                Careful, Explorer! A {nearbyWarningHazard.category.toLowerCase()} is reported ahead.
              </div>
              <p className="text-xs text-[#7C2D12] mt-0.5">
                {nearbyWarningHazard.locationPhrase} — {nearbyWarningHazard.accessibilityImpact}
              </p>
            </div>
          </div>
        )}

        {/* Live Map */}
        <div className="relative flex-1 min-h-[340px]">
          <InteractiveMap
            key={recenterTick}
            center={livePosition}
            zoom={16}
            userLocation={livePosition}
            startPoint={start}
            destinationPoint={destination}
            routes={[{ candidate: route.candidate, isRecommended: true, isSelected: true }]}
            reports={reports}
            featureMarkers={DEMO_ACCESSIBILITY_MARKERS}
            layerVisibility={layerVisibility}
            className="h-[380px] sm:h-[440px] w-full"
            testId="live-navigation-map"
          />

          {/* Always-visible floating Report a Hazard button */}
          <button
            type="button"
            onClick={() => onOpenReportModal(livePosition)}
            className="absolute left-3 bottom-3 z-[400] min-h-[48px] px-4 py-2.5 rounded-full bg-[#EA580C] text-white font-semibold text-xs sm:text-sm shadow-lg hover:bg-[#C2410C] inline-flex items-center gap-2 transition-colors"
          >
            <Mic className="w-4 h-4" />
            <span>Report a hazard</span>
          </button>
        </div>

        {/* Large accessible control bar */}
        <div className="rounded-2xl bg-white border border-[#E2DDD5] p-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={handleSimulatedStep}
            disabled={simIndex >= pathPoints.length - 1}
            className="min-h-[48px] px-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#0F3D2E] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#D1FAE5] disabled:opacity-50"
          >
            <Footprints className="w-4 h-4 text-[#157A54]" />
            <span>
              {simIndex >= pathPoints.length - 1 ? 'Arrived (Demo)' : 'Simulated Walk +1'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleVoice}
            aria-pressed={!voiceEnabled}
            className="min-h-[48px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-[#0F3D2E] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#ECFDF5]"
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4 text-[#157A54]" /> : <VolumeX className="w-4 h-4 text-[#4B635B]" />}
            <span>{voiceEnabled ? 'Voice On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => setRecenterTick((t) => t + 1)}
            className="min-h-[48px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-[#0F3D2E] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#ECFDF5]"
          >
            <LocateFixed className="w-4 h-4 text-[#2563EB]" />
            <span>Recenter</span>
          </button>

          <button
            type="button"
            onClick={onEndTrip}
            className="min-h-[48px] px-3 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#157A54]"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>End Trip</span>
          </button>
        </div>

        {/* Verified Hazards along this route */}
        <section className="rounded-2xl bg-white border border-[#E2DDD5] p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F3D2E] mb-2">
            <Flag className="w-4 h-4 text-[#EA580C]" />
            <span>Hazards Monitored Along This Route ({route.breakdown.matchedHazards.length})</span>
          </div>
          {route.breakdown.matchedHazards.length === 0 ? (
            <p className="text-xs text-[#4B635B]">
              No active hazards reported along this path right now. Tap &ldquo;Report a hazard&rdquo; anytime if something changed.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {route.breakdown.matchedHazards.map((m) => (
                <li key={m.report.id} className="flex items-center justify-between gap-2 text-[#112A22]">
                  <span>
                    <strong>{m.report.category}</strong> · {m.report.locationPhrase}
                  </span>
                  <span className="text-[#4B635B] tabular-nums">{m.distanceToRouteMeters}m away</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
};
