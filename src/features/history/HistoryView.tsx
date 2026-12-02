import React, { useState } from 'react';
import { History, RotateCcw, Search, Star, Trash2 } from 'lucide-react';
import type { HistoryEntry, PlacePoint } from '../../types';

interface HistoryViewProps {
  entries: HistoryEntry[];
  onRevisit: (start: PlacePoint, destination: PlacePoint) => void;
  onClearHistory: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  entries,
  onRevisit,
  onClearHistory,
}) => {
  const [query, setQuery] = useState('');

  const filtered = entries.filter(
    (e) =>
      e.destinationName.toLowerCase().includes(query.toLowerCase()) ||
      e.startName.toLowerCase().includes(query.toLowerCase()) ||
      e.routeLabel.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F3D2E]">Journey History</h2>
          <p className="text-xs text-[#4B635B]">
            Your past trips, route choices, and feedback
          </p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-800 inline-flex items-center gap-1.5 hover:bg-rose-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#4B635B] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search past journeys..."
          aria-label="Search past journeys"
          className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white pl-10 pr-3.5 text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2DDD5] p-8 text-center space-y-2">
          <History className="w-8 h-8 text-[#4B635B] mx-auto" />
          <div className="text-sm font-semibold text-[#0F3D2E]">
            {entries.length === 0 ? 'No journeys recorded yet' : 'No matching trips'}
          </div>
          <p className="text-xs text-[#4B635B]">
            Completed walks will appear here so you can easily revisit safe routes.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((entry) => (
            <li
              key={entry.id}
              className="rounded-2xl bg-white border border-[#E2DDD5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="font-semibold text-sm text-[#0F3D2E]">
                  {entry.startName} → {entry.destinationName}
                </div>
                <div className="text-xs text-[#4B635B] tabular-nums">
                  {new Date(entry.timestamp).toLocaleString()} · {entry.routeLabel} ·{' '}
                  {entry.durationMinutes} min · {(entry.distanceMeters / 1000).toFixed(2)} km
                  {entry.isDemo ? ' · Demo data' : ''}
                </div>
                <div className="text-xs text-[#157A54]">
                  Profile: {entry.profileUsed}
                </div>
                {entry.feedback && (
                  <div className="text-xs text-[#112A22] pt-1 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-[#EAB308] fill-[#EAB308] shrink-0" />
                    <span className="font-semibold">{entry.feedback.rating}/5</span>
                    {entry.feedback.comment && (
                      <span className="text-[#4B635B]">— &ldquo;{entry.feedback.comment}&rdquo;</span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onRevisit(
                    {
                      id: `${entry.id}-start`,
                      name: entry.startName,
                      address: entry.startName,
                      ...entry.startCoords,
                    },
                    {
                      id: `${entry.id}-dest`,
                      name: entry.destinationName,
                      address: entry.destinationName,
                      ...entry.destinationCoords,
                    },
                  )
                }
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#0F3D2E] inline-flex items-center justify-center gap-1.5 hover:bg-[#D1FAE5] shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Revisit Route</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
