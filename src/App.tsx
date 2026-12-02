import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Menu } from 'lucide-react';
import { SidebarDrawer } from './components/layout/SidebarDrawer';
import { LoginScreen } from './features/auth/LoginScreen';
import { DashboardScreen } from './features/dashboard/DashboardScreen';
import { ExploreView } from './features/explore/ExploreView';
import { HelpView } from './features/help/HelpView';
import { HighlightsView } from './features/highlights/HighlightsView';
import { HistoryView } from './features/history/HistoryView';
import { JourneyCompleteScreen } from './features/journey/JourneyCompleteScreen';
import { LiveNavigationScreen } from './features/navigation/LiveNavigationScreen';
import { PreferencesView } from './features/preferences/PreferencesView';
import { CommunityPulseView } from './features/pulse/CommunityPulseView';
import { VoiceReportModal } from './features/reporting/VoiceReportModal';
import { ReportsView } from './features/reports/ReportsView';
import { RouteComparisonScreen } from './features/routes/RouteComparisonScreen';
import { SavedPlacesView } from './features/saved/SavedPlacesView';
import { SearchScreen } from './features/search/SearchScreen';
import { SettingsView } from './features/settings/SettingsView';
import { rankRoutesForProfile } from './lib/scoringEngine';
import {
  KUMARASWAMY_CENTER,
  KUMARASWAMY_ZONE_BOUNDS,
} from './mock/seedData';
import {
  fetchAccessibleWalkingRoutes,
  geocodeKumaraswamyLayout,
  requestBrowserLocation,
} from './services/geoService';
import { loadKumaraswamyOsmDetail } from './services/overpassService';
import {
  HistoryRepository,
  PreferencesRepository,
  ReportsRepository,
  resetAllDemoData,
  RouteConfidenceRepository,
  SavedPlacesRepository,
  SessionRepository,
} from './services/repository';
import type {
  AccessibilityPreferences,
  ActiveScreen,
  HazardReport,
  HistoryEntry,
  JourneyFeedback,
  LatLng,
  MapLayerVisibility,
  MobilityProfile,
  OsmZoneDetailBundle,
  PlacePoint,
  RouteCandidate,
  RouteConfidenceRecord,
  SavedPlace,
  ScoredRoute,
  SidebarSection,
  UserSession,
} from './types';

const DEFAULT_LAYERS: MapLayerVisibility = {
  verifiedHazards: true,
  unverifiedReports: true,
  resolvedReports: false,
  ramps: true,
  crossings: true,
  construction: true,
  accessiblePaths: true,
  busStops: true,
  streetLamps: false,
};

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [session, setSession] = useState<UserSession | null>(() => {
    const existing = SessionRepository.getSession();
    if (existing) return existing;
    if (autostart) {
      return SessionRepository.saveSession({
        id: 'demo-explorer-autostart',
        name: 'Explorer',
        authMethod: 'demo',
        signedInAt: new Date().toISOString(),
        isDemoSession: true,
      });
    }
    return null;
  });

  const [screen, setScreen] = useState<ActiveScreen>(session ? 'dashboard' : 'login');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSidebarSection, setActiveSidebarSection] = useState<SidebarSection | null>(null);

  const [preferences, setPreferences] = useState<AccessibilityPreferences>(() =>
    PreferencesRepository.get(),
  );
  const [reports, setReports] = useState<HazardReport[]>(() => ReportsRepository.list());
  const [history, setHistory] = useState<HistoryEntry[]>(() => HistoryRepository.list());
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>(() => SavedPlacesRepository.list());
  const [confidenceRecords, setConfidenceRecords] = useState<RouteConfidenceRecord[]>(() =>
    RouteConfidenceRepository.list(),
  );

  const [mapCenter, setMapCenter] = useState<LatLng>(KUMARASWAMY_CENTER);
  const [flyToTarget, setFlyToTarget] = useState<{
    coords: LatLng;
    zoom?: number;
    nonce: number;
  } | null>(null);
  const [userLocation, setUserLocation] = useState<LatLng>(KUMARASWAMY_CENTER);
  const [osmBundle, setOsmBundle] = useState<OsmZoneDetailBundle | null>(null);
  const [layerVisibility, setLayerVisibility] = useState<MapLayerVisibility>(DEFAULT_LAYERS);

  const [routeStart, setRouteStart] = useState<PlacePoint>({
    id: 'current-loc',
    name: 'Kumaraswamy Layout Center (Demo)',
    address: `${KUMARASWAMY_CENTER.lat.toFixed(4)}, ${KUMARASWAMY_CENTER.lng.toFixed(4)}`,
    lat: KUMARASWAMY_CENTER.lat,
    lng: KUMARASWAMY_CENTER.lng,
    isDemo: true,
  });
  const [routeDest, setRouteDest] = useState<PlacePoint | null>(null);

  const [rawRoutes, setRawRoutes] = useState<RouteCandidate[]>([]);
  const [routingSource, setRoutingSource] = useState<'osrm' | 'demo'>('demo');
  const [routingNotice, setRoutingNotice] = useState<string | undefined>(undefined);
  const [routesLoading, setRoutesLoading] = useState(false);
  const [routesError, setRoutesError] = useState('');

  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportModalCoords, setReportModalCoords] = useState<LatLng>(KUMARASWAMY_CENTER);
  const [voteNotice, setVoteNotice] = useState('');

  // Geocode Kumaraswamy Layout via Nominatim on load & fetch detailed OSM data via Overpass
  useEffect(() => {
    let cancelled = false;

    geocodeKumaraswamyLayout(preferences.offlineDemoMode).then((geo) => {
      if (cancelled || !geo.correctedFromNominatim) return;
      setMapCenter(geo.coords);
      setUserLocation(geo.coords);
      setRouteStart((prev) =>
        prev.id === 'current-loc'
          ? {
              ...prev,
              lat: geo.coords.lat,
              lng: geo.coords.lng,
              address: `${geo.coords.lat.toFixed(4)}, ${geo.coords.lng.toFixed(4)}`,
            }
          : prev,
      );
    });

    loadKumaraswamyOsmDetail(KUMARASWAMY_ZONE_BOUNDS, preferences.offlineDemoMode).then(
      (bundle) => {
        if (!cancelled) setOsmBundle(bundle);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [preferences.offlineDemoMode]);

  // Apply high-contrast, large-text, reduced-motion classes to document root
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast', preferences.highContrast);
    root.classList.toggle('large-text', preferences.largeText);
    root.classList.toggle('reduced-motion', preferences.reducedMotion);
  }, [preferences.highContrast, preferences.largeText, preferences.reducedMotion]);

  // Recompute route scores immediately whenever rawRoutes, reports, preferences, or feedback change
  const rankedResult = useMemo(
    () => rankRoutesForProfile(rawRoutes, reports, preferences, confidenceRecords),
    [rawRoutes, reports, preferences, confidenceRecords],
  );

  const activeNavRoute: ScoredRoute | null = useMemo(() => {
    if (rankedResult.scoredRoutes.length === 0) return null;
    return (
      rankedResult.scoredRoutes.find((r) => r.candidate.id === selectedRouteId) ??
      rankedResult.scoredRoutes.find((r) => r.isRecommended) ??
      rankedResult.scoredRoutes[0]
    );
  }, [rankedResult.scoredRoutes, selectedRouteId]);

  const handleAuthenticated = (newSession: UserSession) => {
    SessionRepository.saveSession(newSession);
    setSession(newSession);
    setScreen('dashboard');
  };

  const handleSignOut = () => {
    SessionRepository.clearSession();
    setSession(null);
    setActiveSidebarSection(null);
    setSidebarOpen(false);
    setScreen('login');
  };

  const handleRecenterLocation = async () => {
    const res = await requestBrowserLocation();
    setUserLocation(res.coords);
    setFlyToTarget({ coords: res.coords, zoom: 16, nonce: Date.now() });
    setRouteStart({
      id: 'current-loc',
      name: res.isDemoFallback ? 'Kumaraswamy Layout Center (Demo)' : 'Your current GPS location',
      address: `${res.coords.lat.toFixed(4)}, ${res.coords.lng.toFixed(4)}`,
      lat: res.coords.lat,
      lng: res.coords.lng,
      isDemo: res.isDemoFallback,
    });
  };

  const handleRecenterKumaraswamy = () => {
    setFlyToTarget({ coords: mapCenter, zoom: 16, nonce: Date.now() });
  };

  const handleUseMyLocationForSearch = async (): Promise<PlacePoint> => {
    const res = await requestBrowserLocation();
    setUserLocation(res.coords);
    return {
      id: 'current-loc',
      name: res.isDemoFallback ? 'Kumaraswamy Layout Center (Demo)' : 'Your current location',
      address: `${res.coords.lat.toFixed(4)}, ${res.coords.lng.toFixed(4)}`,
      lat: res.coords.lat,
      lng: res.coords.lng,
      isDemo: res.isDemoFallback,
    };
  };

  const loadRoutes = async (start: PlacePoint, dest: PlacePoint) => {
    setRouteStart(start);
    setRouteDest(dest);
    setActiveSidebarSection(null);
    setScreen('comparison');
    setRoutesLoading(true);
    setRoutesError('');

    try {
      const res = await fetchAccessibleWalkingRoutes(
        start,
        dest,
        preferences.offlineDemoMode,
        osmBundle?.segments ?? [],
      );
      setRawRoutes(res.routes);
      setRoutingSource(res.source);
      setRoutingNotice(res.notice);
    } catch {
      setRoutesError('Could not load walking routes right now. Please try again.');
    } finally {
      setRoutesLoading(false);
    }
  };

  const handleSelectSuggestedDestination = (place: PlacePoint) => {
    loadRoutes(routeStart, place);
  };

  const handleUpdatePreferences = (next: AccessibilityPreferences) => {
    setPreferences(PreferencesRepository.save(next));
  };

  const handleQuickProfileChange = (profile: MobilityProfile) => {
    handleUpdatePreferences({ ...preferences, profile });
  };

  const handleAddReport = (report: HazardReport) => {
    const updated = ReportsRepository.addReport(report);
    setReports(updated);
    setVoteNotice('Thank you! Your hazard report was added and route scores updated.');
  };

  const handleVoteReport = (reportId: string, action: 'confirm' | 'dispute') => {
    const userId = session?.id ?? 'demo-explorer';
    const res = ReportsRepository.voteReport(reportId, userId, action);
    setReports(res.reports);
    setVoteNotice(
      res.blockedDuplicate
        ? 'You have already recorded your vote on this report.'
        : action === 'confirm'
          ? 'Report confirmed — route scores updated.'
          : 'Report disputed — scoring weight lowered.',
    );
  };

  const handleMarkResolved = (reportId: string) => {
    const updated = ReportsRepository.markResolved(reportId, session?.name || 'Explorer');
    setReports(updated);
    setVoteNotice('Marked resolved — hazard removed from active route penalties.');
  };

  const handleUpdateCondition = (reportId: string, note: string) => {
    const updated = ReportsRepository.addConditionUpdate(
      reportId,
      note,
      session?.name || 'Explorer',
    );
    setReports(updated);
    setVoteNotice('Condition update added.');
  };

  const handleSubmitJourneyFeedback = (feedback: JourneyFeedback) => {
    if (!activeNavRoute || !routeDest) return;
    const entry: HistoryEntry = {
      id: `hist-${Date.now()}`,
      startName: routeStart.name,
      destinationName: routeDest.name,
      startCoords: { lat: routeStart.lat, lng: routeStart.lng },
      destinationCoords: { lat: routeDest.lat, lng: routeDest.lng },
      routeLabel: activeNavRoute.candidate.label,
      profileUsed: preferences.profile,
      durationMinutes: activeNavRoute.candidate.metrics.durationMinutes,
      distanceMeters: activeNavRoute.candidate.metrics.distanceMeters,
      timestamp: new Date().toISOString(),
      feedback,
      isDemo: activeNavRoute.candidate.source === 'demo',
    };
    setHistory(HistoryRepository.add(entry));

    if (typeof feedback.accessibilityAccurate === 'boolean') {
      setConfidenceRecords(
        RouteConfidenceRepository.recordAccuracy(
          activeNavRoute.candidate.id,
          feedback.accessibilityAccurate,
        ),
      );
    }
  };

  const handleResetDemoData = () => {
    resetAllDemoData();
    setPreferences(PreferencesRepository.get());
    setReports(ReportsRepository.list());
    setHistory(HistoryRepository.list());
    setSavedPlaces(SavedPlacesRepository.list());
    setConfidenceRecords(RouteConfidenceRepository.list());
  };

  if (screen === 'login' && !session) {
    return <LoginScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#112A22]">
      <SidebarDrawer
        open={sidebarOpen}
        activeSection={activeSidebarSection}
        onClose={() => setSidebarOpen(false)}
        onSelectSection={(sec) => setActiveSidebarSection(sec)}
        session={session}
        profile={preferences.profile}
        onSignOut={handleSignOut}
      />

      {/* Sidebar Full Section Shell when a sidebar item is active */}
      {activeSidebarSection !== null ? (
        <div className="min-h-screen flex flex-col">
          <header className="sticky top-0 z-30 bg-white border-b border-[#E2DDD5]">
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open navigation menu"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2DDD5] text-[#0F3D2E] hover:bg-[#ECFDF5]"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSidebarSection(null)}
                  className="min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#ECFDF5]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Map</span>
                </button>
              </div>
              <span className="text-xs font-semibold text-[#157A54] whitespace-nowrap">
                {preferences.profile}
              </span>
            </div>
          </header>

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
            {activeSidebarSection === 'community-pulse' && (
              <CommunityPulseView
                reports={reports}
                osmBundle={osmBundle}
                onFlyToHazard={(coords) => {
                  setActiveSidebarSection(null);
                  setScreen('dashboard');
                  setFlyToTarget({ coords, zoom: 17, nonce: Date.now() });
                }}
                onOpenVoiceReport={() => {
                  setReportModalCoords(userLocation);
                  setReportModalOpen(true);
                }}
                onOpenReportsManager={() => setActiveSidebarSection('my-reports')}
                onSelectDestination={handleSelectSuggestedDestination}
              />
            )}
            {activeSidebarSection === 'explore' && (
              <ExploreView
                userLocation={userLocation}
                offlineDemoMode={preferences.offlineDemoMode}
                onNavigateToPlace={handleSelectSuggestedDestination}
              />
            )}
            {activeSidebarSection === 'highlights' && (
              <HighlightsView onExplorePlace={handleSelectSuggestedDestination} />
            )}
            {activeSidebarSection === 'history' && (
              <HistoryView
                entries={history}
                onRevisit={(s, d) => loadRoutes(s, d)}
                onClearHistory={() => setHistory(HistoryRepository.clear())}
              />
            )}
            {activeSidebarSection === 'my-reports' && (
              <ReportsView
                reports={reports}
                currentUserId={session?.id ?? 'demo-explorer'}
                voteNotice={voteNotice}
                onOpenNewReport={() => {
                  setReportModalCoords(userLocation);
                  setReportModalOpen(true);
                }}
                onVoteReport={handleVoteReport}
                onMarkResolved={handleMarkResolved}
                onUpdateCondition={handleUpdateCondition}
              />
            )}
            {activeSidebarSection === 'preferences' && (
              <PreferencesView
                preferences={preferences}
                onChange={handleUpdatePreferences}
                onReset={() => handleUpdatePreferences(PreferencesRepository.reset())}
              />
            )}
            {activeSidebarSection === 'saved-places' && (
              <SavedPlacesView
                places={savedPlaces}
                userLocation={userLocation}
                onAddPlace={(p) => setSavedPlaces(SavedPlacesRepository.add(p))}
                onRemovePlace={(id) => setSavedPlaces(SavedPlacesRepository.remove(id))}
                onNavigate={handleSelectSuggestedDestination}
              />
            )}
            {activeSidebarSection === 'settings' && (
              <SettingsView
                session={session}
                preferences={preferences}
                onChangePreferences={handleUpdatePreferences}
                onResetDemoData={handleResetDemoData}
              />
            )}
            {activeSidebarSection === 'help' && <HelpView />}
          </main>
        </div>
      ) : (
        <>
          {screen === 'dashboard' && (
            <DashboardScreen
              session={session}
              preferences={preferences}
              mapCenter={mapCenter}
              flyToTarget={flyToTarget}
              userLocation={userLocation}
              reports={reports}
              osmBundle={osmBundle}
              layerVisibility={layerVisibility}
              onChangeLayers={setLayerVisibility}
              onOpenSidebar={() => setSidebarOpen(true)}
              onOpenProfilePrefs={() => setActiveSidebarSection('preferences')}
              onOpenSearch={() => setScreen('search')}
              onRecenterLocation={handleRecenterLocation}
              onRecenterKumaraswamy={handleRecenterKumaraswamy}
            />
          )}

          {screen === 'search' && (
            <SearchScreen
              userLocation={userLocation}
              initialStart={routeStart}
              initialDestination={routeDest}
              savedPlaces={savedPlaces}
              osmLandmarks={osmBundle?.landmarks ?? []}
              offlineDemoMode={preferences.offlineDemoMode}
              onBack={() => setScreen('dashboard')}
              onUseMyLocation={handleUseMyLocationForSearch}
              onConfirmRouteQuery={loadRoutes}
            />
          )}

          {screen === 'comparison' && routeDest && (
            <RouteComparisonScreen
              start={routeStart}
              destination={routeDest}
              userLocation={userLocation}
              preferences={preferences}
              reports={reports}
              scoredRoutes={rankedResult.scoredRoutes}
              hasVerifiedAccessibleOption={rankedResult.hasVerifiedAccessibleOption}
              comparisonSummary={rankedResult.comparisonSummary}
              routingSource={routingSource}
              routingNotice={routingNotice}
              loading={routesLoading}
              error={routesError}
              onBack={() => setScreen('search')}
              onRetry={() => loadRoutes(routeStart, routeDest)}
              onChangeProfile={handleQuickProfileChange}
              onStartNavigation={(chosen) => {
                setSelectedRouteId(chosen.candidate.id);
                setScreen('navigation');
              }}
            />
          )}

          {screen === 'navigation' && activeNavRoute && routeDest && (
            <LiveNavigationScreen
              route={activeNavRoute}
              start={routeStart}
              destination={routeDest}
              reports={reports}
              layerVisibility={layerVisibility}
              voiceEnabled={preferences.voiceGuidance}
              onToggleVoice={() =>
                handleUpdatePreferences({
                  ...preferences,
                  voiceGuidance: !preferences.voiceGuidance,
                })
              }
              onOpenReportModal={(coords) => {
                setReportModalCoords(coords);
                setReportModalOpen(true);
              }}
              onEndTrip={() => setScreen('journey-complete')}
            />
          )}

          {screen === 'journey-complete' && activeNavRoute && routeDest && (
            <JourneyCompleteScreen
              route={activeNavRoute}
              start={routeStart}
              destination={routeDest}
              onSubmitFeedback={handleSubmitJourneyFeedback}
              onSkipToDashboard={() => setScreen('dashboard')}
            />
          )}
        </>
      )}

      <VoiceReportModal
        open={reportModalOpen}
        initialCoords={reportModalCoords}
        existingReports={reports}
        session={session}
        anonymousDefault={preferences.anonymousReportingDefault}
        activeProfile={preferences.profile}
        rateLimitStatus={ReportsRepository.canSubmitReport()}
        onClose={() => setReportModalOpen(false)}
        onSubmitReport={handleAddReport}
        onConfirmExistingReport={(id) => handleVoteReport(id, 'confirm')}
      />
    </div>
  );
}
