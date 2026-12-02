import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Bookmark,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import { InteractiveMap } from '../../components/map/InteractiveMap';
import { CURATED_LANDMARK_PLACES } from '../../data/kumaraswamyPlaces';
import {
  KUMARASWAMY_CENTER,
} from '../../mock/seedData';
import { searchPlacesNominatim } from '../../services/geoService';
import type { LatLng, PlacePoint, SavedPlace } from '../../types';

interface SearchScreenProps {
  userLocation: LatLng;
  initialStart: PlacePoint | null;
  initialDestination: PlacePoint | null;
  savedPlaces: SavedPlace[];
  osmLandmarks?: PlacePoint[];
  offlineDemoMode: boolean;
  onBack: () => void;
  onUseMyLocation: () => Promise<PlacePoint>;
  onConfirmRouteQuery: (start: PlacePoint, destination: PlacePoint) => void;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({
  userLocation,
  initialStart,
  initialDestination,
  savedPlaces,
  osmLandmarks = [],
  offlineDemoMode,
  onBack,
  onUseMyLocation,
  onConfirmRouteQuery,
}) => {
  const [startPlace, setStartPlace] = useState<PlacePoint>(
    initialStart ?? {
      id: 'current-loc',
      name: 'Kumaraswamy Layout Center (Demo)',
      address: `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`,
      lat: userLocation.lat,
      lng: userLocation.lng,
      isDemo: true,
    },
  );
  const [destPlace, setDestPlace] = useState<PlacePoint | null>(initialDestination);

  const [destQuery, setDestQuery] = useState(initialDestination?.name ?? '');
  const [startQuery, setStartQuery] = useState(startPlace.name);
  const [activeField, setActiveField] = useState<'dest' | 'start'>('dest');
  const [suggestions, setSuggestions] = useState<PlacePoint[]>(() =>
    osmLandmarks.length > 0
      ? osmLandmarks.slice(0, 6)
      : CURATED_LANDMARK_PLACES.slice(0, 6),
  );
  const [suggestionSource, setSuggestionSource] = useState<'nominatim' | 'demo'>('demo');
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [pickOnMapField, setPickOnMapField] = useState<'dest' | 'start' | null>(null);
  const [validationError, setValidationError] = useState('');

  const activeQuery = activeField === 'dest' ? destQuery : startQuery;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      const res = await searchPlacesNominatim(
        activeQuery,
        userLocation,
        offlineDemoMode,
        osmLandmarks,
      );
      if (!cancelled) {
        setSuggestions(res.results);
        setSuggestionSource(res.source);
        setLoadingSuggestions(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeQuery, userLocation.lat, userLocation.lng, offlineDemoMode, osmLandmarks]);

  const handleSelectSuggestion = (place: PlacePoint) => {
    setValidationError('');
    if (activeField === 'dest') {
      setDestPlace(place);
      setDestQuery(place.name);
    } else {
      setStartPlace(place);
      setStartQuery(place.name);
    }
  };

  const handleSwap = () => {
    if (!destPlace) return;
    const prevStart = startPlace;
    const prevDest = destPlace;
    setStartPlace(prevDest);
    setStartQuery(prevDest.name);
    setDestPlace(prevStart);
    setDestQuery(prevStart.name);
  };

  const handleCurrentLocation = async () => {
    const loc = await onUseMyLocation();
    setStartPlace(loc);
    setStartQuery(loc.name);
    setActiveField('dest');
  };

  const handleMapPick = (coords: LatLng) => {
    const picked: PlacePoint = {
      id: `picked-${Date.now()}`,
      name: `Pinned point (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
      address: 'Selected directly on map',
      lat: coords.lat,
      lng: coords.lng,
    };
    if (pickOnMapField === 'start') {
      setStartPlace(picked);
      setStartQuery(picked.name);
    } else {
      setDestPlace(picked);
      setDestQuery(picked.name);
    }
    setPickOnMapField(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!destPlace) {
      setValidationError('Please choose a destination from the suggestions or pick one on the map.');
      return;
    }
    onConfirmRouteQuery(startPlace, destPlace);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2DDD5]">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to dashboard"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2DDD5] text-[#0F3D2E] hover:bg-[#ECFDF5]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-[#0F3D2E]">Plan Your Safe Route</h1>
            <p className="text-xs text-[#4B635B]">
              Destination first, then confirm your starting point
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-5 space-y-5">
        <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-[#E2DDD5] p-5 shadow-sm space-y-4">
          <div className="flex items-stretch gap-2.5">
            <div className="flex-1 space-y-3">
              {/* Destination field on TOP */}
              <div>
                <label htmlFor="search-dest" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                  Where are we heading?
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#E11D48] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="search-dest"
                    type="text"
                    value={destQuery}
                    onFocus={() => setActiveField('dest')}
                    onChange={(e) => {
                      setDestQuery(e.target.value);
                      setActiveField('dest');
                      if (destPlace && e.target.value !== destPlace.name) setDestPlace(null);
                    }}
                    placeholder="Where are we heading? (e.g. Dayananda Sagar College, 14th Cross...)"
                    className="w-full min-h-[46px] rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] pl-10 pr-3.5 text-sm text-[#112A22] focus:bg-white focus:border-[#157A54]"
                  />
                </div>
              </div>

              {/* Start field just BELOW */}
              <div>
                <label htmlFor="search-start" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                  Starting Point
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#0F3D2E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="search-start"
                    type="text"
                    value={startQuery}
                    onFocus={() => setActiveField('start')}
                    onChange={(e) => {
                      setStartQuery(e.target.value);
                      setActiveField('start');
                    }}
                    placeholder="Starting street or landmark in Bengaluru"
                    className="w-full min-h-[46px] rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] pl-10 pr-3.5 text-sm text-[#112A22] focus:bg-white focus:border-[#157A54]"
                  />
                </div>
              </div>
            </div>

            {/* Swap button */}
            <div className="flex items-center pt-5">
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Swap starting point and destination"
                disabled={!destPlace}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-[#0F3D2E] hover:bg-[#ECFDF5] disabled:opacity-40"
              >
                <ArrowUpDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCurrentLocation}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-2 hover:bg-[#D1FAE5]"
            >
              <LocateFixed className="w-4 h-4 text-[#2563EB]" />
              <span>Use my location</span>
            </button>
            <button
              type="button"
              onClick={() => setPickOnMapField(activeField)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                pickOnMapField
                  ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                  : 'bg-white text-[#0F3D2E] border-[#E2DDD5] hover:bg-[#FAF8F5]'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>
                {pickOnMapField
                  ? `Tap map to set ${pickOnMapField === 'start' ? 'start' : 'destination'}`
                  : 'Pick on map'}
              </span>
            </button>
            <button
              type="submit"
              className="ml-auto min-h-[44px] px-5 py-2 rounded-xl bg-[#0F3D2E] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#157A54]"
            >
              <Navigation className="w-4 h-4" />
              <span>Compare Safe Routes</span>
            </button>
          </div>

          {validationError && (
            <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {validationError}
            </div>
          )}
        </form>

        {/* Interactive map for picking or previewing points */}
        <InteractiveMap
          center={destPlace ?? startPlace ?? KUMARASWAMY_CENTER}
          zoom={15}
          showZoneOutline
          userLocation={userLocation}
          startPoint={startPlace}
          destinationPoint={destPlace}
          pickMode={pickOnMapField !== null}
          onMapPick={handleMapPick}
          className="h-56 w-full"
          testId="search-map"
        />

        {/* Saved Places + Autocomplete Results */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="rounded-2xl bg-white border border-[#E2DDD5] p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="font-display text-sm font-bold text-[#0F3D2E]">Saved Places</h2>
              <Bookmark className="w-4 h-4 text-[#157A54]" aria-hidden="true" />
            </div>
            {savedPlaces.length === 0 ? (
              <p className="text-xs text-[#4B635B]">No saved places yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {savedPlaces.map((sp) => (
                  <li key={sp.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectSuggestion(sp)}
                      className="w-full min-h-[48px] text-left px-3 py-2 rounded-xl hover:bg-[#ECFDF5] transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#112A22] truncate">
                          {sp.name}
                        </div>
                        <div className="text-xs text-[#4B635B] truncate">
                          {sp.tag} · {sp.address}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#0D9488] shrink-0">Select</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl bg-white border border-[#E2DDD5] p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="font-display text-sm font-bold text-[#0F3D2E]">
                Suggestions ({activeField === 'dest' ? 'Destination' : 'Start'})
              </h2>
              <span className="text-[11px] text-[#4B635B]">
                {loadingSuggestions
                  ? 'Searching...'
                  : suggestionSource === 'nominatim'
                    ? 'OpenStreetMap Nominatim'
                    : 'Demo fallback list'}
              </span>
            </div>
            <ul className="space-y-1.5">
              {suggestions.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(place)}
                    className="w-full min-h-[48px] text-left px-3 py-2 rounded-xl hover:bg-[#ECFDF5] transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#112A22] truncate">
                        {place.name}
                      </div>
                      <div className="text-xs text-[#4B635B] truncate">
                        {place.address}
                        {place.isDemo ? ' · Demo data' : ''}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#157A54] shrink-0">Choose</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
};
