import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PGA_LOGO_IMAGE } from '../data/mockLeague';
import type { ActiveTab } from '../types';
import type { HistorySection } from './HistoryView';
import type { RulesSection } from './RulesView';
import type { ZcnSection } from './ZcnView';

interface HeaderProps {
  activeTab: ActiveTab;
  historySection: HistorySection;
  zcnSection: ZcnSection;
  rulesSection: RulesSection;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenHistory: (section: HistorySection) => void;
  onOpenZcn: (section: ZcnSection) => void;
  onOpenRules: (section: RulesSection) => void;
}

interface DropdownItem {
  label: string;
  active: boolean;
  onSelect: () => void;
}

interface NavMenu {
  id: ActiveTab;
  label: string;
  items?: DropdownItem[];
}

export function Header({
  activeTab,
  historySection,
  zcnSection,
  rulesSection,
  onSelectTab,
  onOpenHistory,
  onOpenZcn,
  onOpenRules,
}: HeaderProps) {
  const [openMenu, setOpenMenu] = useState<ActiveTab | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [openMenu]);

  const menus: NavMenu[] = [
    { id: 'home', label: 'Home' },
    { id: 'standings', label: 'Standings' },
    { id: 'matchups', label: 'Matchups' },
    {
      id: 'history',
      label: 'History',
      items: [
        {
          label: 'Trophies & Vault',
          active: activeTab === 'history' && historySection === 'trophies',
          onSelect: () => onOpenHistory('trophies'),
        },
        {
          label: 'Legends Lounge',
          active: activeTab === 'history' && historySection === 'lounge',
          onSelect: () => onOpenHistory('lounge'),
        },
        {
          label: 'Head-to-Head',
          active: activeTab === 'history' && historySection === 'h2h',
          onSelect: () => onOpenHistory('h2h'),
        },
        {
          label: 'Draft History',
          active: activeTab === 'history' && historySection === 'drafts',
          onSelect: () => onOpenHistory('drafts'),
        },
      ],
    },
    {
      id: 'zcn',
      label: 'ZCN',
      items: [
        {
          label: 'Weekly Columns',
          active: activeTab === 'zcn' && zcnSection === 'columns',
          onSelect: () => onOpenZcn('columns'),
        },
        {
          label: 'Chad Blitz',
          active: activeTab === 'zcn' && zcnSection === 'chad',
          onSelect: () => onOpenZcn('chad'),
        },
      ],
    },
    {
      id: 'rules',
      label: 'Rules',
      items: [
        {
          label: 'Constitution',
          active: activeTab === 'rules' && rulesSection === 'constitution',
          onSelect: () => onOpenRules('constitution'),
        },
        {
          label: 'Offseason Votes',
          active: activeTab === 'rules' && rulesSection === 'offseason',
          onSelect: () => onOpenRules('offseason'),
        },
      ],
    },
  ];

  const mobileItems: { id: string; label: string; active: boolean; onClick: () => void }[] = [
    { id: 'home', label: 'Home', active: activeTab === 'home', onClick: () => onSelectTab('home') },
    { id: 'standings', label: 'Standings', active: activeTab === 'standings', onClick: () => onSelectTab('standings') },
    { id: 'matchups', label: 'Matchups', active: activeTab === 'matchups', onClick: () => onSelectTab('matchups') },
    {
      id: 'history',
      label: 'History',
      active: activeTab === 'history' && historySection === 'trophies',
      onClick: () => onOpenHistory('trophies'),
    },
    {
      id: 'lounge',
      label: 'Lounge',
      active: activeTab === 'history' && historySection === 'lounge',
      onClick: () => onOpenHistory('lounge'),
    },
    { id: 'zcn', label: 'ZCN', active: activeTab === 'zcn', onClick: () => onOpenZcn('columns') },
    { id: 'rules', label: 'Rules', active: activeTab === 'rules', onClick: () => onOpenRules('constitution') },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#072116]/92 backdrop-blur-md border-b border-[#D4A843]/25">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Brand mark */}
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            onSelectTab('home');
          }}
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
          <span className="hidden xl:inline">Professional Gridiron Association (The PGA)</span>
          <span className="xl:hidden">The PGA</span>
        </button>

        {/* Desktop clean 6-item navigation with compact dropdown menus */}
        <nav
          ref={navRef}
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-7 h-full"
        >
          {menus.map((menu) => {
            const isActive = activeTab === menu.id;
            const isOpen = openMenu === menu.id;

            if (!menu.items) {
              return (
                <button
                  key={menu.id}
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onSelectTab(menu.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-white ${
                    isActive ? 'text-white' : 'text-[#94A3B8] hover:text-[#ECF3EE]'
                  }`}
                >
                  {menu.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D4A843]"
                    />
                  )}
                </button>
              );
            }

            return (
              <div
                key={menu.id}
                className="relative h-full flex items-center"
                onMouseEnter={() => setOpenMenu(menu.id)}
                onMouseLeave={() => setOpenMenu((prev) => (prev === menu.id ? null : prev))}
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isOpen}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setOpenMenu((prev) => (prev === menu.id ? null : menu.id))}
                  className={`relative h-full inline-flex items-center gap-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-white ${
                    isActive ? 'text-white' : 'text-[#94A3B8] hover:text-[#ECF3EE]'
                  }`}
                >
                  {menu.label}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      isOpen ? 'rotate-180 text-[#E8C15A]' : 'opacity-70'
                    }`}
                    aria-hidden="true"
                  />
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#D4A843]"
                    />
                  )}
                </button>

                {isOpen && (
                  <div
                    role="menu"
                    className={`absolute top-full ${
                      menu.id === 'rules' ? 'right-0' : 'left-0'
                    } pt-1.5 min-w-[180px] z-50`}
                  >
                    <div className="rounded-xl bg-[#0B261A] border border-[#D4A843]/30 shadow-2xl py-1.5 overflow-hidden">
                      {menu.items.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenu(null);
                            item.onSelect();
                          }}
                          className={`w-full text-left px-4 py-2 text-xs sm:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            item.active
                              ? 'bg-[#17402E] text-[#F3D37A]'
                              : 'text-[#D6E4DC] hover:bg-[#133526] hover:text-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Mobile / Tablet compact scrollable tab strip */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden border-t border-white/[0.06] bg-[#06150E] overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center px-3 sm:px-6 min-w-max">
          {mobileItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={`relative px-3 py-2.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-white ${
                item.active
                  ? item.id === 'lounge'
                    ? 'text-[#F3D37A]'
                    : 'text-white'
                  : 'text-[#94A3B8] hover:text-[#ECF3EE]'
              }`}
            >
              {item.label}
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#D4A843]"
                />
              )}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}
