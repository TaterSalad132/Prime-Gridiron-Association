import { Settings2 } from 'lucide-react';
import { PGA_LOGO_IMAGE } from '../data/mockLeague';
import type { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  isLive: boolean;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'standings', label: 'Standings' },
  { id: 'matchups', label: 'Matchups' },
  { id: 'history', label: 'History' },
  { id: 'zcn', label: 'ZCN' },
];

export function Header({
  activeTab,
  onSelectTab,
  onOpenSettings,
  isLive,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#072116]/92 backdrop-blur-md border-b border-[#D4A843]/25">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Official PGA logo + single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="inline-flex items-center gap-2.5 sm:gap-3 font-display text-xl sm:text-[22px] font-bold tracking-tight text-[#FAF8F2] hover:text-[#F3D37A] transition-colors whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A843] rounded-sm cursor-pointer"
        >
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg overflow-hidden bg-[#05091E] border border-[#D4A843]/35 shrink-0 flex items-center justify-center">
            <img
              src={PGA_LOGO_IMAGE}
              alt="The PGA logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain p-0.5"
            />
          </span>
          <span className="hidden md:inline">Professional Gridiron Association (The PGA)</span>
          <span className="md:hidden">The PGA</span>
        </button>

        {/* Zone 2: Desktop 4 single-line text nav tabs */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-full flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-white ${
                  isActive
                    ? 'text-white'
                    : 'text-[#94A3B8] hover:text-[#ECF3EE]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D4A843]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-[13px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A843] ${
              isLive
                ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#34D399] hover:bg-[#10B981]/15'
                : 'bg-[#0D261B] border-white/12 text-[#ECF3EE] hover:bg-[#133526] hover:border-[#D4A843]/40'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isLive ? 'Sleeper Live' : 'Settings'}</span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet compact scrollable tab strip */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden border-t border-white/[0.06] bg-[#06150E] overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center px-3 sm:px-6 min-w-max">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-3 py-2.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-white ${
                  isActive
                    ? 'text-white'
                    : 'text-[#94A3B8] hover:text-[#ECF3EE]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#D4A843]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
