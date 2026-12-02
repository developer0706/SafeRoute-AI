import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Compass,
  HeartHandshake,
  MapPin,
  Mic,
  ShieldCheck,
} from 'lucide-react';
import { CURATED_LANDMARK_PLACES } from '../../data/kumaraswamyPlaces';
import { computePriorityAssessment, formatRelativeAge } from '../../lib/scoringEngine';
import { DEMO_ACCESSIBILITY_MARKERS } from '../../mock/seedData';
import type {
  HazardReport,
  LatLng,
  OsmZoneDetailBundle,
  PlacePoint,
} from '../../types';

interface CommunityPulseViewProps {
  reports: HazardReport[];
  osmBundle: OsmZoneDetailBundle | null;
  onFlyToHazard: (coords: LatLng) => void;
  onOpenVoiceReport: () => void;
  onOpenReportsManager: () => void;
  onSelectDestination: (place: PlacePoint) => void;
}

export const CommunityPulseView: React.FC<CommunityPulseViewProps> = ({
  reports,
  osmBundle,
  onFlyToHazard,
  onOpenVoiceReport,
  onOpenReportsManager,
  onSelectDestination,
}) => {
  const [openSections, setOpenSections] = useState({
    updates: true,
    hazards: true,
    contributions: true,
    destinations: true,
  });

  const toggle = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const recentHazards = reports.filter((r) => r.status !== 'Resolved');
  const verifiedCount = reports.filter((r) => r.status === 'Community Verified').length;
  const resolvedCount = reports.filter((r) => r.status === 'Resolved').length;

  const osmFeatures = osmBundle?.features.slice(0, 4) ?? [];
  const destinations =
    osmBundle && osmBundle.landmarks.length > 0
      ? [...osmBundle.landmarks.slice(0, 4), ...CURATED_LANDMARK_PLACES.slice(0, 4)]
      : CURATED_LANDMARK_PLACES.slice(0, 6);

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0F3D2E]">
          Community Pulse · Kumaraswamy Layout
        </h2>
        <p className="text-xs text-[#4B635B] mt-0.5">
          Local accessibility updates, hazards, contributions, and suggested spots.
        </p>
      </div>

      {/* 1. Nearby Accessibility Updates */}
      <CollapsibleSection
        title="Nearby accessibility updates"
        icon={<ShieldCheck className="w-4 h-4 text-[#157A54]" />}
        open={openSections.updates}
        onToggle={() => toggle('updates')}
      >
        {osmBundle?.statusMessage && (
          <div className="mb-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
            {osmBundle.statusMessage}
          </div>
        )}

        {osmFeatures.length === 0 && DEMO_ACCESSIBILITY_MARKERS.length === 0 ? (
          <p className="text-xs text-[#4B635B]">
            No accessibility updates mapped in this area yet.
          </p>
        ) : (
          <ul className="space-y-2.5 text-sm">
            {osmFeatures.map((feat) => (
              <li key={feat.id} className="pb-2.5 border-b border-[#F2EFE9] last:border-0 last:pb-0">
                <div className="font-semibold text-[#0F3D2E]">{feat.label}</div>
                <div className="text-xs text-[#4B635B] mt-0.5">{feat.details}</div>
                <div className="text-[11px] text-[#157A54] mt-0.5">OpenStreetMap Overpass</div>
              </li>
            ))}
            {DEMO_ACCESSIBILITY_MARKERS.map((feat) => (
              <li key={feat.id} className="pb-2.5 border-b border-[#F2EFE9] last:border-0 last:pb-0">
                <div className="font-semibold text-[#0F3D2E]">{feat.label}</div>
                <div className="text-xs text-[#4B635B] mt-0.5">{feat.details}</div>
                <div className="text-[11px] text-[#4B635B] mt-0.5">Demo data · Verified feature</div>
              </li>
            ))}
          </ul>
        )}
      </CollapsibleSection>

      {/* 2. Recently Reported Hazards (tap to fly to it on the map) */}
      <CollapsibleSection
        title={`Recently reported hazards (${recentHazards.length})`}
        icon={<AlertTriangle className="w-4 h-4 text-[#EA580C]" />}
        open={openSections.hazards}
        onToggle={() => toggle('hazards')}
      >
        {recentHazards.length === 0 ? (
          <p className="text-xs text-[#4B635B]">
            No active hazards reported nearby right now.
          </p>
        ) : (
          <div className="space-y-2.5">
            {recentHazards.map((rep) => {
              const priority = computePriorityAssessment(rep);
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => onFlyToHazard(rep.coordinates)}
                  className="w-full min-h-[60px] text-left rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] hover:bg-[#ECFDF5] hover:border-[#157A54] p-3 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#0F3D2E]">{rep.category}</span>
                      <span className="text-xs font-semibold text-[#EA580C]">
                        · {priority.level}
                      </span>
                    </div>
                    <div className="text-xs text-[#4B635B] truncate mt-0.5">
                      {rep.locationPhrase} · {rep.status} · {formatRelativeAge(rep.timestamp)}
                      {rep.isDemo ? ' · Demo data' : ''}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#0D9488] whitespace-nowrap shrink-0">
                    Show on map
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenReportsManager}
              className="min-h-[40px] text-xs font-semibold text-[#0D9488] hover:underline"
            >
              Confirm, dispute, or update reports →
            </button>
          </div>
        )}
      </CollapsibleSection>

      {/* 3. Community Contributions */}
      <CollapsibleSection
        title="Community contributions"
        icon={<HeartHandshake className="w-4 h-4 text-[#0D9488]" />}
        open={openSections.contributions}
        onToggle={() => toggle('contributions')}
      >
        {reports.length === 0 ? (
          <div className="space-y-2">
            <p className="text-xs text-[#4B635B]">No community reports submitted yet.</p>
            <button
              type="button"
              onClick={onOpenVoiceReport}
              className="min-h-[44px] px-4 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              <Mic className="w-4 h-4" />
              <span>Share first update</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#FAF8F5] p-3">
                <div className="font-display text-xl font-bold text-[#0F3D2E] tabular-nums">
                  {reports.length}
                </div>
                <div className="text-[11px] text-[#4B635B]">Total Reports</div>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-3">
                <div className="font-display text-xl font-bold text-[#157A54] tabular-nums">
                  {verifiedCount}
                </div>
                <div className="text-[11px] text-[#4B635B]">Verified</div>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] p-3">
                <div className="font-display text-xl font-bold text-[#0D9488] tabular-nums">
                  {resolvedCount}
                </div>
                <div className="text-[11px] text-[#4B635B]">Resolved</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenVoiceReport}
              className="min-h-[44px] px-4 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#157A54]"
            >
              <Mic className="w-4 h-4" />
              <span>Report a Hazard</span>
            </button>
          </div>
        )}
      </CollapsibleSection>

      {/* 4. Suggested Destinations */}
      <CollapsibleSection
        title="Suggested destinations"
        icon={<Compass className="w-4 h-4 text-[#157A54]" />}
        open={openSections.destinations}
        onToggle={() => toggle('destinations')}
      >
        {destinations.length === 0 ? (
          <p className="text-xs text-[#4B635B]">No suggested destinations available.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {destinations.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => onSelectDestination(place)}
                className="min-h-[58px] text-left rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] hover:bg-[#ECFDF5] hover:border-[#157A54] p-3 flex items-center justify-between gap-2.5 transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-xs sm:text-sm text-[#0F3D2E] truncate">
                    {place.name}
                  </div>
                  <div className="text-[11px] text-[#4B635B] truncate">
                    {place.address}
                    {place.source === 'curated'
                      ? ' · Local Directory'
                      : place.isDemo
                        ? ' · Demo data'
                        : ' · OSM'}
                  </div>
                </div>
                <MapPin className="w-4 h-4 text-[#157A54] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </CollapsibleSection>
    </div>
  );
};

const CollapsibleSection: React.FC<{
  title: string;
  icon: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, icon, open, onToggle, children }) => (
  <section className="rounded-2xl bg-white border border-[#E2DDD5] overflow-hidden">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F5] transition-colors"
    >
      <span className="flex items-center gap-2 font-display text-sm sm:text-base font-bold text-[#0F3D2E]">
        {icon}
        <span>{title}</span>
      </span>
      {open ? (
        <ChevronUp className="w-4 h-4 text-[#4B635B]" />
      ) : (
        <ChevronDown className="w-4 h-4 text-[#4B635B]" />
      )}
    </button>
    {open && <div className="px-4 pb-4 pt-1 border-t border-[#F2EFE9]">{children}</div>}
  </section>
);
