import React, { useState } from 'react';
import { RefreshCw, Shield, WifiOff } from 'lucide-react';
import type { AccessibilityPreferences, UserSession } from '../../types';

interface SettingsViewProps {
  session: UserSession | null;
  preferences: AccessibilityPreferences;
  onChangePreferences: (next: AccessibilityPreferences) => void;
  onResetDemoData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  session,
  preferences,
  onChangePreferences,
  onResetDemoData,
}) => {
  const [resetMessage, setResetMessage] = useState('');

  const handleReset = () => {
    onResetDemoData();
    setResetMessage('Demo reports, history, saved places, and preferences restored to defaults.');
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="font-display text-xl font-bold text-[#0F3D2E]">Settings & Privacy</h2>
        <p className="text-xs text-[#4B635B]">
          Manage privacy defaults, demo routing behavior, and local browser data.
        </p>
      </div>

      <section className="rounded-2xl bg-white border border-[#E2DDD5] p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F3D2E]">
          <Shield className="w-4 h-4 text-[#157A54]" />
          <span>Demo Session & Account</span>
        </div>
        <div className="text-xs text-[#4B635B] space-y-1">
          <div>
            Signed in as: <strong className="text-[#112A22]">{session?.name || 'Explorer'}</strong>
          </div>
          <div>
            Auth method: <strong className="uppercase">{session?.authMethod || 'demo'}</strong> (Demo local session)
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white border border-[#E2DDD5] p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#0F3D2E]">Reporting & Network</h3>

        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
          <div>
            <div className="text-sm font-medium text-[#112A22]">Report anonymously by default</div>
            <div className="text-xs text-[#4B635B]">
              Displays &ldquo;Anonymous Explorer&rdquo; on newly submitted hazard reports.
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.anonymousReportingDefault}
            onChange={(e) =>
              onChangePreferences({
                ...preferences,
                anonymousReportingDefault: e.target.checked,
              })
            }
            className="w-5 h-5 accent-[#0F3D2E] shrink-0"
          />
        </label>

        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer pt-2 border-t border-[#F2EFE9]">
          <div>
            <div className="text-sm font-medium text-[#112A22] inline-flex items-center gap-1.5">
              <WifiOff className="w-4 h-4 text-[#0D9488]" />
              <span>Offline Demo Routing Mode</span>
            </div>
            <div className="text-xs text-[#4B635B]">
              Uses deterministic local demo routes instead of calling public OSRM/Nominatim APIs.
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.offlineDemoMode}
            onChange={(e) =>
              onChangePreferences({
                ...preferences,
                offlineDemoMode: e.target.checked,
              })
            }
            className="w-5 h-5 accent-[#0F3D2E] shrink-0"
          />
        </label>
      </section>

      <section className="rounded-2xl bg-white border border-[#E2DDD5] p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#0F3D2E]">Local Storage & Demo Data</h3>
        <p className="text-xs text-[#4B635B]">
          Data is stored behind a clean repository abstraction (`localStorage` today, ready for FastAPI + PostgreSQL/PostGIS).
        </p>
        {resetMessage && (
          <div role="status" className="rounded-xl bg-[#ECFDF5] border border-[#6EE7B7] px-3 py-2 text-xs font-medium text-[#0F3D2E]">
            {resetMessage}
          </div>
        )}
        <button
          type="button"
          onClick={handleReset}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] text-xs font-semibold text-[#0F3D2E] inline-flex items-center gap-2 hover:bg-[#ECFDF5]"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Reset Demo Data to Initial State</span>
        </button>
      </section>
    </div>
  );
};
