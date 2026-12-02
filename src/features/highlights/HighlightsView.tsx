import React, { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { DEMO_HIGHLIGHTS } from '../../mock/seedData';
import type { PlacePoint } from '../../types';

interface HighlightsViewProps {
  onExplorePlace: (place: PlacePoint) => void;
}

export const HighlightsView: React.FC<HighlightsViewProps> = ({ onExplorePlace }) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F3D2E]">Highlights Around You</h2>
          <p className="text-xs text-[#4B635B] mt-0.5">
            Curated accessible spots to enjoy · Sample demo content
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DEMO_HIGHLIGHTS.map((item) => {
          const imgFailed = failedImages[item.id];
          return (
            <article
              key={item.id}
              className="rounded-3xl bg-white border border-[#E2DDD5] overflow-hidden flex flex-col justify-between shadow-xs"
            >
              <div>
                <div className="relative h-44 bg-[#ECFDF5] overflow-hidden">
                  {!imgFailed ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] text-[#0F3D2E] p-4 text-center">
                      <Compass className="w-8 h-8 mb-1 text-[#157A54]" />
                      <span className="text-xs font-semibold">{item.title}</span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                  <span className="absolute bottom-2.5 left-3.5 text-xs font-semibold text-white">
                    {item.category} · Demo data
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <h3 className="font-display text-base font-bold text-[#0F3D2E]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#4B635B] leading-relaxed">{item.subtitle}</p>
                  <p className="text-xs font-medium text-[#157A54] pt-1">
                    {item.accessibilityHighlight}
                  </p>
                </div>
              </div>

              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={() => onExplorePlace(item.place)}
                  className="w-full min-h-[44px] rounded-xl bg-[#0F3D2E] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#157A54] transition-colors"
                >
                  <span>Explore</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
