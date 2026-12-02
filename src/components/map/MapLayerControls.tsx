import React from 'react';
import { Layers, X } from 'lucide-react';
import type { MapLayerVisibility } from '../../types';

interface MapLayerControlsProps {
  visibility: MapLayerVisibility;
  onChange: (next: MapLayerVisibility) => void;
  onClose?: () => void;
}

const LAYER_ITEMS: Array<{
  key: keyof MapLayerVisibility;
  label: string;
  markerColor: string;
  glyph: string;
}> = [
  { key: 'verifiedHazards', label: 'Verified hazards', markerColor: '#EA580C', glyph: '!' },
  { key: 'unverifiedReports', label: 'Unverified reports', markerColor: '#CA8A04', glyph: '?' },
  { key: 'resolvedReports', label: 'Resolved', markerColor: '#10B981', glyph: '✓' },
  { key: 'ramps', label: 'Curb ramps', markerColor: '#0D9488', glyph: 'R' },
  { key: 'crossings', label: 'Safe crossings', markerColor: '#157A54', glyph: 'C' },
  { key: 'accessiblePaths', label: 'Accessible paths', markerColor: '#059669', glyph: 'P' },
  { key: 'construction', label: 'Construction', markerColor: '#D97706', glyph: 'W' },
  { key: 'busStops', label: 'Bus stops', markerColor: '#0284C7', glyph: 'B' },
  { key: 'streetLamps', label: 'Street lamps', markerColor: '#EAB308', glyph: 'L' },
];

export const MapLayerControls: React.FC<MapLayerControlsProps> = ({
  visibility,
  onChange,
  onClose,
}) => {
  const toggle = (key: keyof MapLayerVisibility) => {
    onChange({ ...visibility, [key]: !visibility[key] });
  };

  return (
    <div className="rounded-2xl border border-[#E2DDD5] bg-white/95 backdrop-blur-md p-3.5 shadow-lg max-w-sm">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0F3D2E]">
          <Layers className="w-4 h-4 text-[#157A54]" />
          <span>Map Layers & Legend</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close map layers legend"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#4B635B] hover:bg-[#ECFDF5]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {LAYER_ITEMS.map((item) => {
          const active = visibility[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => toggle(item.key)}
              aria-pressed={active}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#ECFDF5] text-[#0F3D2E] border-[#157A54]'
                  : 'bg-[#FAF8F5] text-[#4B635B] border-[#E2DDD5] opacity-75 hover:opacity-100'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-4 h-4 rounded-full text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: item.markerColor }}
              >
                {item.glyph}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
