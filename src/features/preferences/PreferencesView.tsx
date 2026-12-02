import React from 'react';
import { Accessibility, RotateCcw } from 'lucide-react';
import type { AccessibilityPreferences, MobilityProfile } from '../../types';

const PROFILES: Array<{ id: MobilityProfile; desc: string }> = [
  {
    id: 'Wheelchair User',
    desc: 'Hard-avoids stairs, blocked/missing ramps, and steep grades.',
  },
  {
    id: 'Older Adult',
    desc: 'Favors smooth pavements, resting benches, gentle slopes, and safe crossings.',
  },
  {
    id: 'Visually Impaired Pedestrian',
    desc: 'Prioritizes signalized/audible crossings and high-coverage verified footpaths.',
  },
  {
    id: 'Recovering from Injury',
    desc: 'Avoids stairs, uneven surfaces, steep hills, and overly long walks.',
  },
  {
    id: 'General Pedestrian',
    desc: 'Balances travel time with footpath quality and hazard alerts.',
  },
];

interface PreferencesViewProps {
  preferences: AccessibilityPreferences;
  onChange: (next: AccessibilityPreferences) => void;
  onReset: () => void;
}

export const PreferencesView: React.FC<PreferencesViewProps> = ({
  preferences,
  onChange,
  onReset,
}) => {
  const update = <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K],
  ) => {
    onChange({ ...preferences, [key]: value });
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F3D2E]">
            Accessibility Preferences
          </h2>
          <p className="text-xs text-[#4B635B]">
            Updates immediately re-rank routes and adjust display ergonomics.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E2DDD5] bg-white text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-1.5 hover:bg-[#ECFDF5]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* Mobility Profile Selector */}
      <section className="rounded-2xl bg-white border border-[#E2DDD5] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F3D2E]">
          <Accessibility className="w-4 h-4 text-[#157A54]" />
          <span>Mobility Profile</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {PROFILES.map((p) => {
            const active = preferences.profile === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => update('profile', p.id)}
                aria-pressed={active}
                className={`min-h-[64px] p-3.5 rounded-2xl border text-left transition-colors ${
                  active
                    ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
                    : 'bg-[#FAF8F5] text-[#112A22] border-[#E2DDD5] hover:bg-[#ECFDF5]'
                }`}
              >
                <div className="text-sm font-bold">{p.id}</div>
                <div
                  className={`text-xs mt-1 ${active ? 'text-[#D1FAE5]' : 'text-[#4B635B]'}`}
                >
                  {p.desc}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Slope & Path Constraints */}
      <section className="rounded-2xl bg-white border border-[#E2DDD5] p-4 sm:p-5 space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="max-slope-slider" className="text-sm font-bold text-[#0F3D2E]">
              Maximum Preferred Slope
            </label>
            <span className="text-sm font-mono-tabular font-bold text-[#157A54]">
              {preferences.maxSlopePercent}%
            </span>
          </div>
          <input
            id="max-slope-slider"
            type="range"
            min={2}
            max={12}
            step={1}
            value={preferences.maxSlopePercent}
            onChange={(e) => update('maxSlopePercent', Number(e.target.value))}
            className="w-full accent-[#0F3D2E] min-h-[32px]"
          />
          <div className="flex justify-between text-[11px] text-[#4B635B]">
            <span>2% (Flat)</span>
            <span>5% (ADA Gentle)</span>
            <span>12% (Steep Hill)</span>
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#F2EFE9]">
          <ToggleRow
            label="Avoid stairs & steps"
            checked={preferences.avoidStairs}
            onChange={(v) => update('avoidStairs', v)}
          />
          <ToggleRow
            label="Avoid uneven or broken surfaces"
            checked={preferences.avoidUnevenSurfaces}
            onChange={(v) => update('avoidUnevenSurfaces', v)}
          />
          <ToggleRow
            label="Prefer signalized / accessible crossings"
            checked={preferences.preferAccessibleCrossings}
            onChange={(v) => update('preferAccessibleCrossings', v)}
          />
        </div>
      </section>

      {/* Display, Audio, & Language */}
      <section className="rounded-2xl bg-white border border-[#E2DDD5] p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#0F3D2E]">Guidance & Display</h3>
        <ToggleRow
          label="Spoken voice guidance during navigation"
          checked={preferences.voiceGuidance}
          onChange={(v) => update('voiceGuidance', v)}
        />
        <ToggleRow
          label="High-contrast mode"
          checked={preferences.highContrast}
          onChange={(v) => update('highContrast', v)}
        />
        <ToggleRow
          label="Large text mode"
          checked={preferences.largeText}
          onChange={(v) => update('largeText', v)}
        />
        <ToggleRow
          label="Reduced motion"
          checked={preferences.reducedMotion}
          onChange={(v) => update('reducedMotion', v)}
        />

        <div className="pt-2 border-t border-[#F2EFE9] flex items-center justify-between gap-3">
          <label htmlFor="pref-language" className="text-sm font-medium text-[#112A22]">
            App Language
          </label>
          <select
            id="pref-language"
            value={preferences.language}
            onChange={(e) => update('language', e.target.value as 'en' | 'es' | 'hi')}
            className="min-h-[44px] rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] px-3 text-sm font-medium"
          >
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>
      </section>
    </div>
  );
};

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
    <span className="text-sm text-[#112A22]">{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-5 h-5 accent-[#0F3D2E] shrink-0"
    />
  </label>
);
