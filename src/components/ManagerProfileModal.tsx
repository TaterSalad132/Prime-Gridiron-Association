import { useEffect, useMemo } from 'react';
import { Award, Trophy, X } from 'lucide-react';
import {
  NATHAN_GREEN_JACKET_AVATAR,
  type ActiveManagerProfile,
} from '../data/managers';
import {
  ALL_TIME_YEARS,
  OFFICIAL_WIN_LIST,
  PRESIDENTS_CUP_IMAGE,
} from '../data/mockLeague';
import type { SeasonHistoryRow } from '../types';

interface ManagerProfileModalProps {
  manager: ActiveManagerProfile | null;
  historyRows: SeasonHistoryRow[];
  onClose: () => void;
}

function matchesManager(text: string, manager: ActiveManagerProfile): boolean {
  const hay = text.toLowerCase();
  const nameKey = manager.name.toLowerCase();
  const teamKey = manager.teamName.toLowerCase();

  if (nameKey.includes('barker') && (hay.includes('crowther') || hay.includes('riot'))) {
    return false;
  }
  if (nameKey.includes('crowther') && hay.includes('barker')) {
    return false;
  }

  if (hay.includes(nameKey) || hay.includes(teamKey)) return true;
  if (nameKey.includes('michael miller') && hay.includes('white trash')) return true;
  if (nameKey.includes('herb vance') && hay.includes('hern dogs')) return true;
  if (nameKey.includes('jj knotts') && (hay.includes('jj knotts') || hay.includes('jonathan'))) {
    return true;
  }
  return false;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'PG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ManagerProfileModal({
  manager,
  historyRows,
  onClose,
}: ManagerProfileModalProps) {
  useEffect(() => {
    if (!manager) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [manager, onClose]);

  const winListRow = useMemo(() => {
    if (!manager) return undefined;
    return OFFICIAL_WIN_LIST.find(
      (r) => r.name.toLowerCase() === manager.winListName.toLowerCase()
    );
  }, [manager]);

  const championships = useMemo(() => {
    if (!manager) return [];
    return historyRows
      .filter((r) => !r.isMemorialTribute && matchesManager(r.champion, manager))
      .sort((a, b) => a.year - b.year);
  }, [manager, historyRows]);

  const runnerUps = useMemo(() => {
    if (!manager) return [];
    return historyRows
      .filter((r) => !r.isMemorialTribute && matchesManager(r.runnerUp, manager))
      .sort((a, b) => a.year - b.year);
  }, [manager, historyRows]);

  const regSeasonChamps = useMemo(() => {
    if (!manager) return [];
    return historyRows
      .filter(
        (r) =>
          !r.isMemorialTribute &&
          r.year < 2026 &&
          matchesManager(r.regSeasonFirst, manager)
      )
      .sort((a, b) => a.year - b.year);
  }, [manager, historyRows]);

  const lastPlaces = useMemo(() => {
    if (!manager) return [];
    return historyRows
      .filter((r) => !r.isMemorialTribute && matchesManager(r.lastPlace, manager))
      .sort((a, b) => a.year - b.year);
  }, [manager, historyRows]);

  const seasonTimeline = useMemo(() => {
    if (!winListRow) return [];
    return ALL_TIME_YEARS.filter((yr) => winListRow.seasons[yr]).map((yr) => ({
      year: yr,
      ...winListRow.seasons[yr],
    }));
  }, [winListRow]);

  if (!manager) return null;

  const avatarSrc =
    manager.id === 'nathan-crowther'
      ? NATHAN_GREEN_JACKET_AVATAR
      : manager.avatar;

  const isAlumni = manager.status === 'retired';
  const showDistinctTeamName =
    manager.teamName.toLowerCase() !== manager.name.toLowerCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-profile-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-[#0B2318] border border-[#D4A843]/35 shadow-2xl overflow-hidden flex flex-col">
        {/* Header Banner */}
        <header className="px-5 sm:px-7 py-5 bg-[#071B12] border-b border-[#D4A843]/25 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={`${manager.name} portrait`}
                referrerPolicy="no-referrer"
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover object-top border border-[#E8C15A]/45 shrink-0 ${
                  manager.id === 'nathan-crowther'
                    ? 'bg-[#05091E]'
                    : 'bg-[#ECE2C8]'
                }`}
              />
            ) : (
              <div
                aria-hidden="true"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[#E8C15A]/40 bg-[#123826] text-[#F3D37A] font-display text-2xl sm:text-3xl font-bold flex items-center justify-center shrink-0"
              >
                {getInitials(manager.name)}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F3D37A] truncate">
                {isAlumni ? 'PGA Alumni' : 'Manager Profile'}
                {manager.badge && (
                  <>
                    <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                    {manager.badge}
                  </>
                )}
              </p>
              <h2
                id="manager-profile-title"
                className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] leading-tight truncate"
              >
                {manager.teamName}
              </h2>
              <p className="text-xs sm:text-sm text-[#B7CEC0] truncate">
                {showDistinctTeamName ? manager.name : isAlumni ? 'Former PGA Manager' : manager.name}
                {winListRow && (
                  <>
                    <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                    {winListRow.exp} {winListRow.exp === 1 ? 'Season' : 'Seasons'} in The PGA
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close manager profile"
            className="p-2 rounded-lg text-[#9CB8A8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Scrollable Stats Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* Career Totals Strip */}
          {winListRow && (
            <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl bg-[#0E2F21] border border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] overflow-hidden">
              <div className="p-4 text-center">
                <p className="text-[11px] text-[#9CB8A8]">Career Record</p>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] font-mono tabular-nums mt-0.5">
                  {winListRow.record}
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="text-[11px] text-[#9CB8A8]">Win %</p>
                <p
                  className={`font-display text-2xl sm:text-3xl font-bold font-mono tabular-nums mt-0.5 ${
                    winListRow.stillPlaying2026
                      ? 'text-[#60A5FA]'
                      : 'text-[#FAF8F2]'
                  }`}
                >
                  {winListRow.winPct}
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="text-[11px] text-[#9CB8A8]">Championships</p>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#F3D37A] font-mono tabular-nums mt-0.5">
                  {championships.length}
                </p>
              </div>
              <div className="p-4 text-center">
                <p className="text-[11px] text-[#9CB8A8]">Reg. Season #1</p>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#4ADE80] font-mono tabular-nums mt-0.5">
                  {regSeasonChamps.length}
                </p>
              </div>
            </div>
          )}

          {/* Championship Trophies Row (if any) */}
          {championships.length > 0 && (
            <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#0E2F21] border border-[#D4A843]/25 px-4 py-3.5">
              {championships.map((c) => (
                <div key={c.year} className="flex items-center gap-2">
                  <img
                    src={PRESIDENTS_CUP_IMAGE}
                    alt={`${c.year} Presidents Cup`}
                    referrerPolicy="no-referrer"
                    className="w-8 h-9 object-contain shrink-0"
                  />
                  <span className="font-mono text-sm font-bold text-[#F3D37A] tabular-nums">
                    {c.year}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* League History & Accomplishments */}
          <section className="space-y-3">
            <h3 className="font-display text-2xl font-bold text-[#FAF8F2]">
              League History &amp; Accomplishments
            </h3>
            <ul className="space-y-2">
              {(manager.career?.highlights ?? []).map((line, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-sm text-[#D6E4DC] leading-relaxed"
                >
                  <Award className="w-4 h-4 text-[#E8C15A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
              {runnerUps.length > 0 && (
                <li className="flex items-start gap-2.5 text-sm text-[#9CB8A8]">
                  <Trophy className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Runner-Up finishes:{' '}
                    <span className="text-[#FAF8F2] font-mono tabular-nums">
                      {runnerUps.map((r) => r.year).join(', ')}
                    </span>
                  </span>
                </li>
              )}
              {lastPlaces.length > 0 && (
                <li className="text-xs sm:text-sm text-[#F472B6] pl-6">
                  Nicoletta Memorial:{' '}
                  <span className="font-mono tabular-nums">
                    {lastPlaces.map((l) => l.year).join(', ')}
                  </span>
                </li>
              )}
            </ul>
          </section>

          {/* Year-by-Year Records */}
          {seasonTimeline.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-xl font-bold text-[#FAF8F2]">
                  Year-by-Year Records
                </h4>
                <div className="flex items-center gap-3 text-[11px] text-[#9CB8A8]">
                  <span className="text-[#F3D37A]">Champion</span>
                  <span className="text-[#4ADE80]">Playoffs</span>
                </div>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {seasonTimeline.map((entry) => {
                  const isChamp = entry.tag === 'champion';
                  const isPlayoff = entry.tag === 'playoffs';
                  const isMem = entry.tag === 'memorial';
                  return (
                    <div
                      key={entry.year}
                      className={`rounded-lg px-2.5 py-2 border text-center ${
                        isChamp
                          ? 'bg-[#E8C15A]/15 border-[#E8C15A]/45 text-[#F3D37A]'
                          : isPlayoff
                            ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#4ADE80]'
                            : isMem
                              ? 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8]'
                              : 'bg-[#0E2F21] border-white/[0.08] text-[#ECF3EE]'
                      }`}
                    >
                      <p className="text-[11px] font-mono tabular-nums opacity-80">
                        {entry.year}
                      </p>
                      <p className="text-xs sm:text-sm font-mono font-bold tabular-nums mt-0.5">
                        {entry.record}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
