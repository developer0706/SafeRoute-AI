import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Bookmark,
  Compass,
  Flag,
  HelpCircle,
  History,
  LogOut,
  Settings,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import type { MobilityProfile, SidebarSection, UserSession } from '../../types';
import { SafeRouteLogo } from '../illustrations/HelpingHandsSvg';

interface SidebarDrawerProps {
  open: boolean;
  activeSection: SidebarSection | null;
  onClose: () => void;
  onSelectSection: (section: SidebarSection) => void;
  session: UserSession | null;
  profile: MobilityProfile;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{
  id: SidebarSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'highlights', label: 'Highlights', icon: Sparkles },
  { id: 'community-pulse', label: 'Community Pulse', icon: Activity },
  { id: 'history', label: 'History', icon: History },
  { id: 'my-reports', label: 'My Reports', icon: Flag },
  { id: 'preferences', label: 'Accessibility Preferences', icon: Sliders },
  { id: 'saved-places', label: 'Saved Places', icon: Bookmark },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
];

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  open,
  activeSection,
  onClose,
  onSelectSection,
  session,
  profile,
  onSignOut,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[1000] flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F3D2E]/35 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="relative z-10 w-[300px] max-w-[85vw] h-full bg-[#FAF8F5] border-r border-[#E2DDD5] shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2DDD5] bg-white">
              <SafeRouteLogo />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#0F3D2E] hover:bg-[#ECFDF5] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3.5 border-b border-[#E2DDD5] bg-[#ECFDF5]/60">
              <div className="text-sm font-semibold text-[#0F3D2E] truncate">
                {session?.name || 'Explorer'}
              </div>
              <div className="text-xs text-[#4B635B] mt-0.5">
                Profile: <strong className="text-[#157A54]">{profile}</strong>
              </div>
              <div className="text-[11px] text-[#4B635B] mt-0.5">
                Bengaluru · Kumaraswamy Layout
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Main sidebar sections">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      onClose();
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0F3D2E] text-white shadow-sm'
                        : 'text-[#112A22] hover:bg-[#ECFDF5] hover:text-[#0F3D2E]'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-[#E2DDD5] bg-white">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-[#B91C1C] hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
