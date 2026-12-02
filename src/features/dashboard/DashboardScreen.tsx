import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronUp,
  Compass,
  Layers,
  LocateFixed,
  MapPin,
  Menu,
  Search,
  User,
} from 'lucide-react';
import { DashboardWelcomeSvg } from '../../components/illustrations/HelpingHandsSvg';
import { InteractiveMap } from '../../components/map/InteractiveMap';
import { MapLayerControls } from '../../components/map/MapLayerControls';
import {
  DEMO_ACCESSIBILITY_MARKERS,
  isInsideKumaraswamyZone,
  KUMARASWAMY_CENTER,
} from '../../mock/seedData';
import type {
  AccessibilityPreferences,
  HazardReport,
  LatLng,
  MapLayerVisibility,
  OsmZoneDetailBundle,
  UserSession,
} from '../../types';

interface DashboardScreenProps {
  session: UserSession | null;
  preferences: AccessibilityPreferences;
  mapCenter: LatLng;
  flyToTarget: { coords: LatLng; zoom?: number; nonce: number } | null;
  userLocation: LatLng;
  reports: HazardReport[];
  osmBundle: OsmZoneDetailBundle | null;
  layerVisibility: MapLayerVisibility;
  onChangeLayers: (next: MapLayerVisibility) => void;
  onOpenSidebar: () => void;
  onOpenProfilePrefs: () => void;
  onOpenSearch: () => void;
  onRecenterLocation: () => void;
  onRecenterKumaraswamy: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  session,
  preferences,
  mapCenter,
  flyToTarget,
  userLocation,
  reports,
  osmBundle,
  layerVisibility,
  onChangeLayers,
  onOpenSidebar,
  onOpenProfilePrefs,
  onOpenSearch,
  onRecenterLocation,
  onRecenterKumaraswamy,
}) => {
  const [cardCollapsed, setCardCollapsed] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [viewportCenter, setViewportCenter] = useState<LatLng>(mapCenter);

  useEffect(() => {
    setViewportCenter(mapCenter);
  }, [mapCenter.lat, mapCenter.lng]);

  const inDetailedZone = isInsideKumaraswamyZone(viewportCenter);
  const combinedFeatures = [
    ...DEMO_ACCESSIBILITY_MARKERS,
    ...(osmBundle?.features ?? []),
  ];

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#FAF8F5]">
      {/* Full-screen Bengaluru Map (Kumaraswamy Layout centered) */}
      <InteractiveMap
        center={mapCenter}
        zoom={16}
        flyTo={flyToTarget}
        userLocation={userLocation}
        reports={reports}
        featureMarkers={combinedFeatures}
        osmSegments={osmBundle?.segments ?? []}
        osmStreetLabels={osmBundle?.streetLabels ?? []}
        osmBusStops={osmBundle?.busStops ?? []}
        osmLandmarks={osmBundle?.landmarks ?? []}
        showZoneOutline
        layerVisibility={layerVisibility}
        onUserPan={() => setCardCollapsed(true)}
        onViewportChange={(c) => setViewportCenter(c)}
        controlsPosition="top-right"
        className="h-full w-full"
        testId="dashboard-map"
      />

      {/* Minimalist Floating Top Bar: 3 elements only */}
      <header className="pointer-events-none fixed top-0 inset-x-0 z-[500] px-3 sm:px-5 pt-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2.5 pointer-events-auto">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-full bg-white/95 backdrop-blur-md border border-[#E2DDD5] shadow-md text-[#0F3D2E] hover:bg-[#ECFDF5] transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Where to?"
            className="flex-1 min-w-0 max-w-md min-h-[46px] flex items-center gap-2.5 px-4 rounded-full bg-white/95 backdrop-blur-md border border-[#E2DDD5] shadow-md hover:border-[#157A54] text-left transition-colors"
          >
            <Search className="w-4 h-4 text-[#157A54] shrink-0" />
            <span className="text-sm font-medium text-[#4B635B] truncate">Where to?</span>
          </button>

          <button
            type="button"
            onClick={onOpenProfilePrefs}
            aria-label={`Profile: ${session?.name || 'Explorer'} (${preferences.profile})`}
            className="min-h-[46px] min-w-[46px] w-[46px] h-[46px] flex items-center justify-center rounded-full bg-[#0F3D2E] text-white border-2 border-white shadow-md hover:bg-[#157A54] transition-colors shrink-0"
          >
            <User className="w-5 h-5" />
          </button>
        </div>

        {/* Compact Map Chips below top bar: Kumaraswamy Layout recenter, Locate me, Layers */}
        <div className="max-w-3xl mx-auto mt-2.5 flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              onRecenterKumaraswamy();
              setViewportCenter(KUMARASWAMY_CENTER);
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-full bg-white/92 backdrop-blur-md border border-[#E2DDD5] shadow-sm text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#ECFDF5] whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5 text-[#157A54]" />
            <span>Kumaraswamy Layout</span>
          </button>

          <button
            type="button"
            onClick={onRecenterLocation}
            aria-label="Locate me"
            className="min-h-[40px] px-3 py-1.5 rounded-full bg-white/92 backdrop-blur-md border border-[#E2DDD5] shadow-sm text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#ECFDF5] whitespace-nowrap"
          >
            <LocateFixed className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Locate me</span>
          </button>

          <button
            type="button"
            onClick={() => setLegendOpen((v) => !v)}
            aria-expanded={legendOpen}
            className="min-h-[40px] px-3 py-1.5 rounded-full bg-white/92 backdrop-blur-md border border-[#E2DDD5] shadow-sm text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#ECFDF5] whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-[#0D9488]" />
            <span>Layers</span>
          </button>

          {!inDetailedZone && (
            <span className="px-3 py-1.5 rounded-full bg-amber-50/95 border border-amber-300 text-[11px] font-semibold text-amber-900 shadow-xs whitespace-nowrap">
              Limited accessibility data here
            </span>
          )}
        </div>

        {/* Legend Popover (hidden by default behind Layers button) */}
        <AnimatePresence>
          {legendOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="max-w-3xl mx-auto mt-2 flex justify-center pointer-events-auto"
            >
              <MapLayerControls
                visibility={layerVisibility}
                onChange={onChangeLayers}
                onClose={() => setLegendOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Single Floating Welcome Card (collapses to slim bar on map pan) */}
      <div className="pointer-events-none fixed bottom-14 sm:bottom-9 inset-x-0 z-[500] px-4 flex justify-center">
        <AnimatePresence mode="wait">
          {!cardCollapsed ? (
            <motion.section
              key="welcome-expanded"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto w-full max-w-sm rounded-3xl bg-white/95 backdrop-blur-md border border-[#E2DDD5] shadow-xl p-5 text-center space-y-3"
            >
              <div className="max-w-[200px] mx-auto">
                <DashboardWelcomeSvg />
              </div>
              <h1 className="font-display text-xl font-bold text-[#0F3D2E]">
                Hello, Explorer! 👋
              </h1>
              <button
                type="button"
                onClick={onOpenSearch}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0F3D2E] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#157A54] transition-colors shadow-sm"
              >
                <Compass className="w-4 h-4" />
                <span>Find My Safe Route</span>
              </button>
            </motion.section>
          ) : (
            <motion.div
              key="welcome-slim"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto w-full max-w-md rounded-full bg-white/95 backdrop-blur-md border border-[#E2DDD5] shadow-xl px-4 py-2 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => setCardCollapsed(false)}
                aria-label="Expand welcome card"
                className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-bold text-[#0F3D2E] hover:text-[#157A54]"
              >
                <ChevronUp className="w-4 h-4" />
                <span>Hello, Explorer! 👋</span>
              </button>
              <button
                type="button"
                onClick={onOpenSearch}
                className="min-h-[40px] px-4 rounded-full bg-[#0F3D2E] text-white text-xs font-semibold whitespace-nowrap hover:bg-[#157A54]"
              >
                Find My Safe Route
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tiny single motivational footer line */}
      <footer className="pointer-events-none fixed bottom-6 sm:bottom-2 inset-x-0 z-[450] text-center px-4">
        <p className="text-[11px] font-medium text-[#4B635B] bg-white/85 backdrop-blur-xs inline-block px-3 py-0.5 rounded-full shadow-xs">
          Small reports. Safer streets. Happier journeys.
        </p>
      </footer>
    </div>
  );
};
