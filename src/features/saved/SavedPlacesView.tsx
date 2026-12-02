import React, { useState } from 'react';
import { Bookmark, MapPin, Navigation, Plus, Trash2 } from 'lucide-react';
import { DEFAULT_USER_COORDS } from '../../mock/seedData';
import type { LatLng, PlacePoint, SavedPlace } from '../../types';

interface SavedPlacesViewProps {
  places: SavedPlace[];
  userLocation: LatLng;
  onAddPlace: (place: SavedPlace) => void;
  onRemovePlace: (id: string) => void;
  onNavigate: (place: PlacePoint) => void;
}

export const SavedPlacesView: React.FC<SavedPlacesViewProps> = ({
  places,
  userLocation,
  onAddPlace,
  onRemovePlace,
  onNavigate,
}) => {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [tag, setTag] = useState<SavedPlace['tag']>('Favorite');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please give this saved place a name.');
      return;
    }
    const base = userLocation ?? DEFAULT_USER_COORDS;
    onAddPlace({
      id: `saved-${Date.now()}`,
      name: name.trim(),
      address: address.trim() || 'Saved nearby spot',
      lat: base.lat + 0.0012,
      lng: base.lng + 0.0015,
      tag,
      accessibilityNote: note.trim() || undefined,
      isDemo: false,
    });
    setName('');
    setAddress('');
    setNote('');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0F3D2E]">Saved Places</h2>
        <p className="text-xs text-[#4B635B]">
          Quick access to your home, clinics, transit hubs, and favorite accessible spots.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-white border border-[#E2DDD5] p-4 sm:p-5 space-y-3"
      >
        <div className="text-sm font-bold text-[#0F3D2E]">Add a Saved Place</div>
        {error && (
          <div role="alert" className="text-xs font-medium text-rose-700">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Place name (e.g. Library)"
            aria-label="Place name"
            className="min-h-[44px] rounded-xl border border-[#E2DDD5] px-3 text-sm"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street or landmark"
            aria-label="Street or landmark"
            className="min-h-[44px] rounded-xl border border-[#E2DDD5] px-3 text-sm"
          />
          <select
            value={tag}
            onChange={(e) => setTag(e.target.value as SavedPlace['tag'])}
            aria-label="Place tag"
            className="min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white px-3 text-sm"
          >
            <option value="Home">Home</option>
            <option value="Work">Work</option>
            <option value="Medical">Medical</option>
            <option value="Transit">Transit</option>
            <option value="Favorite">Favorite</option>
          </select>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Accessibility note (optional, e.g. ramp on east door)"
            aria-label="Accessibility note"
            className="flex-1 min-h-[44px] rounded-xl border border-[#E2DDD5] px-3 text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#157A54]"
          >
            <Plus className="w-4 h-4" />
            <span>Save Place</span>
          </button>
        </div>
      </form>

      {places.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2DDD5] p-8 text-center space-y-2">
          <Bookmark className="w-8 h-8 text-[#4B635B] mx-auto" />
          <div className="text-sm font-semibold text-[#0F3D2E]">No saved places yet</div>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {places.map((sp) => (
            <li
              key={sp.id}
              className="rounded-2xl bg-white border border-[#E2DDD5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#157A54] shrink-0" />
                  <span className="font-semibold text-sm text-[#0F3D2E]">{sp.name}</span>
                  <span className="text-xs text-[#4B635B]">· {sp.tag}</span>
                </div>
                <div className="text-xs text-[#4B635B] pl-6">
                  {sp.address}
                  {sp.isDemo ? ' · Demo data' : ''}
                </div>
                {sp.accessibilityNote && (
                  <div className="text-xs text-[#157A54] pl-6">{sp.accessibilityNote}</div>
                )}
              </div>

              <div className="flex items-center gap-2 pl-6 sm:pl-0 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate(sp)}
                  className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#157A54]"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Route</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemovePlace(sp.id)}
                  aria-label={`Remove saved place ${sp.name}`}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-[#E2DDD5] text-[#4B635B] hover:text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
