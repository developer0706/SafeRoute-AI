import React, { useEffect, useState } from 'react';
import {
  Coffee,
  ExternalLink,
  Fuel,
  Hospital,
  Hotel,
  MapPin,
  Navigation,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Utensils,
} from 'lucide-react';
import { InteractiveMap } from '../../components/map/InteractiveMap';
import { CURATED_EXPLORE_POIS } from '../../data/kumaraswamyPlaces';
import { fetchExplorePOIs } from '../../services/geoService';
import type { ExploreCategory, ExplorePOI, LatLng, PlacePoint } from '../../types';

const CATEGORIES: Array<{
  name: ExploreCategory;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { name: 'Hospitals', icon: Hospital },
  { name: 'Restaurants', icon: Utensils },
  { name: 'Shopping', icon: ShoppingBag },
  { name: 'Hotels', icon: Hotel },
  { name: 'Clothing', icon: Shirt },
  { name: 'Petrol Stations', icon: Fuel },
  { name: 'Coffee Shops', icon: Coffee },
  { name: 'Groceries', icon: ShoppingCart },
];

interface ExploreViewProps {
  userLocation: LatLng;
  offlineDemoMode: boolean;
  onNavigateToPlace: (place: PlacePoint) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  userLocation,
  offlineDemoMode,
  onNavigateToPlace,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ExploreCategory | null>('Restaurants');
  const [pois, setPois] = useState<ExplorePOI[]>(CURATED_EXPLORE_POIS.Restaurants);
  const [source, setSource] = useState<'curated+overpass' | 'curated' | 'overpass' | 'demo'>(
    'curated',
  );
  const [loading, setLoading] = useState(false);
  const [selectedPoi, setSelectedPoi] = useState<ExplorePOI | null>(
    CURATED_EXPLORE_POIS.Restaurants[0] ?? null,
  );

  const handleSelectCategory = async (category: ExploreCategory) => {
    setSelectedCategory(category);
    const immediateCurated = CURATED_EXPLORE_POIS[category] ?? [];
    setPois(immediateCurated);
    setSelectedPoi(immediateCurated[0] ?? null);
    setLoading(true);
    const res = await fetchExplorePOIs(category, userLocation, offlineDemoMode);
    setPois(res.pois);
    setSource(res.source);
    setLoading(false);
    if (res.pois.length > 0) {
      setSelectedPoi(res.pois[0]);
    }
  };

  useEffect(() => {
    handleSelectCategory('Restaurants');
  }, [offlineDemoMode]);

  const sourceLabel =
    source === 'curated+overpass'
      ? 'Kumaraswamy Directory + OSM'
      : source === 'curated'
        ? 'Kumaraswamy Directory'
        : source === 'overpass'
          ? 'Live Overpass OSM'
          : 'Demo fallback data';

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0F3D2E]">Explore Accessible Places</h2>
        <p className="text-xs text-[#4B635B] mt-0.5">
          Pick a category to explore real Kumaraswamy Layout &amp; South Bengaluru spots and plan a safer walk.
        </p>
      </div>

      {/* 8 Category Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = selectedCategory === cat.name;
          const curatedCount = CURATED_EXPLORE_POIS[cat.name]?.length ?? 0;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => handleSelectCategory(cat.name)}
              aria-pressed={active}
              className={`min-h-[64px] p-3 rounded-2xl border text-left flex items-center gap-2.5 transition-colors ${
                active
                  ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                  : 'bg-white text-[#112A22] border-[#E2DDD5] hover:bg-[#ECFDF5]'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-[#157A54] text-white' : 'bg-[#ECFDF5] text-[#157A54]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold leading-tight truncate">{cat.name}</span>
                <span
                  className={`block text-[11px] tabular-nums ${
                    active ? 'text-[#D1FAE5]' : 'text-[#4B635B]'
                  }`}
                >
                  {curatedCount} {curatedCount === 1 ? 'spot' : 'spots'}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Map */}
      <InteractiveMap
        center={selectedPoi?.coordinates ?? userLocation}
        zoom={15}
        userLocation={userLocation}
        explorePois={pois}
        onSelectPoi={setSelectedPoi}
        className="h-72 w-full"
        testId="explore-map"
      />

      {loading && (
        <div className="rounded-2xl bg-white border border-[#E2DDD5] p-3 text-xs text-[#4B635B]">
          Checking OpenStreetMap for extra nearby {selectedCategory}...
        </div>
      )}

      {selectedCategory && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border border-[#E2DDD5] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#0F3D2E]">
                {selectedCategory} ({pois.length})
              </h3>
              <span className="text-[11px] text-[#157A54] font-medium">{sourceLabel}</span>
            </div>

            {pois.length === 0 ? (
              <p className="text-xs text-[#4B635B]">No places found nearby for this category.</p>
            ) : (
              <ul className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {pois.map((poi) => (
                  <li key={poi.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedPoi(poi)}
                      className={`w-full min-h-[48px] text-left px-3 py-2 rounded-xl border transition-colors ${
                        selectedPoi?.id === poi.id
                          ? 'bg-[#ECFDF5] border-[#157A54]'
                          : 'bg-[#FAF8F5] border-transparent hover:border-[#E2DDD5]'
                      }`}
                    >
                      <div className="text-sm font-semibold text-[#0F3D2E]">{poi.name}</div>
                      <div className="text-xs text-[#4B635B] truncate">{poi.address}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {selectedPoi && (
            <div className="rounded-2xl bg-white border border-[#157A54] p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#157A54]">
                  {selectedPoi.category} ·{' '}
                  {selectedPoi.source === 'overpass'
                    ? 'OpenStreetMap'
                    : selectedPoi.source === 'curated'
                      ? 'Kumaraswamy Local Place'
                      : 'Demo data'}
                </div>
                <h3 className="font-display text-lg font-bold text-[#0F3D2E] mt-1">
                  {selectedPoi.name}
                </h3>
                <p className="text-xs text-[#4B635B] flex items-start gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{selectedPoi.address}</span>
                </p>
                <div className="mt-3 rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] p-3 text-xs text-[#112A22]">
                  <strong className="text-[#0F3D2E]">Accessibility Note: </strong>
                  {selectedPoi.hasReportedAccessibility
                    ? selectedPoi.accessibilityNote
                    : 'Accessibility not yet reported'}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    onNavigateToPlace({
                      id: selectedPoi.id,
                      name: selectedPoi.name,
                      address: selectedPoi.address,
                      lat: selectedPoi.coordinates.lat,
                      lng: selectedPoi.coordinates.lng,
                      isDemo: selectedPoi.source === 'demo',
                      source: selectedPoi.source === 'overpass' ? 'osm' : selectedPoi.source,
                      mapUrl: selectedPoi.mapUrl,
                    })
                  }
                  className="w-full min-h-[46px] rounded-xl bg-[#0F3D2E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#157A54]"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Navigate Here Safely</span>
                </button>

                {selectedPoi.mapUrl && (
                  <a
                    href={selectedPoi.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[42px] rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-xs font-semibold text-[#0F3D2E] inline-flex items-center justify-center gap-1.5 hover:bg-[#ECFDF5]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Place Link</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
