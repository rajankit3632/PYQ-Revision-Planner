import type { ReactNode } from 'react';
import { Home, Flame, CalendarDays, User } from 'lucide-react';
import type { ScreenRoute, TabId } from '../types';

interface AppShellProps {
  route: ScreenRoute;
  onSelectTab: (tab: TabId) => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
  children: ReactNode;
}

const TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'topics', label: 'Topics', icon: Flame },
  { id: 'plan', label: 'Plan', icon: CalendarDays },
  { id: 'profile', label: 'Profile', icon: User },
];

export function AppShell({
  route,
  onSelectTab,
  onPrimaryAction,
  primaryActionLabel,
  children,
}: AppShellProps) {
  const activeTab: TabId | null = route.type === 'tab' ? route.tab : null;

  return (
    <div className="min-h-dvh bg-[#FFF8F0] text-[#1C1C1E] flex flex-col">
      {/* Desktop Top Navigation Bar — strict 3-zone contract */}
      <header className="hidden md:block sticky top-0 z-30 bg-[#FFF8F0]/90 backdrop-blur-md border-b border-[#EDE2D6]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="font-display text-lg font-bold tracking-tight text-[#1C1C1E] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F97316] transition-colors"
          >
            PYQ Revision Planner
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav className="flex items-center gap-7" aria-label="Primary Navigation">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#1C1C1E]'
                      : 'text-[#6B7280] hover:text-[#1C1C1E]'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      className="absolute left-0 right-0 -bottom-[13px] h-0.5 bg-[#F97316] rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
            >
              {primaryActionLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-12">
        {children}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone Anchor, <= 10% viewport height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EDE2D6] pb-safe"
        aria-label="Bottom Navigation"
      >
        <div className="grid grid-cols-4 items-center h-16 px-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive ? 'text-[#F97316]' : 'text-[#6B7280]'
                }`}
              >
                <Icon
                  className="w-[22px] h-[22px]"
                  strokeWidth={isActive ? 2.4 : 1.9}
                />
                <span
                  className={`text-[11px] leading-none tracking-tight whitespace-nowrap ${
                    isActive ? 'font-semibold text-[#F97316]' : 'font-medium text-[#6B7280]'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
