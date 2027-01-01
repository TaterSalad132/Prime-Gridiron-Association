import { useEffect, useMemo } from 'react';
import {
  Award,
  Flame,
  Shield,
  Skull,
  Star,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  computeManagerMedals,
  type AchievementMedal,
  type MedalTone,
} from '../data/achievements';
import {
  getEffectiveManagerAvatar,
  isDarkBackdropAvatarUrl,
  type ActiveManagerProfile,
} from '../data/managers';
import {
  getManagerMotyAwards,
  getManagerRookieOfTheYear,
  type CalculatedMotySeason,
} from '../data/legends';
import {
  ALL_TIME_YEARS,
  MOTY_TROPHY_IMAGE,
  NICOLETTA_MEMORIAL_IMAGE,
  OFFICIAL_WIN_LIST,
  PRESIDENTS_CUP_IMAGE,
  ROTY_TROPHY_IMAGE,
} from '../data/mockLeague';
import type { SeasonHistoryRow } from '../types';

interface ManagerProfileModalProps {
  manager: ActiveManagerProfile | null;
  historyRows: SeasonHistoryRow[];
  calculatedMotySeasons?: CalculatedMotySeason[];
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

function MedalIcon({ icon, className }: { icon: AchievementMedal['icon']; className: string }) {
  switch (icon) {
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'trophy':
      return <Trophy className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'zap':
      return <Zap className={className} aria-hidden="true" />;
    case 'skull':
      return <Skull className={className} aria-hidden="true" />;
    case 'target':
      return <Target className={className} aria-hidden="true" />;
  }
}

const MEDAL_STYLES: Record<MedalTone, { border: string; icon: string; title: string }> = {
  gold: {
    border: 'border-[#D4A843]/40 bg-[#D4A843]/[0.08]',
    icon: 'text-[#F3D37A]',
    title: 'text-[#FDE68A]',
  },
  emerald: {
    border: 'border-[#10B981]/35 bg-[#10B981]/[0.08]',
    icon: 'text-[#34D399]',
    title: 'text-[#A7F3D0]',
  },
  blue: {
    border: 'border-[#3B82F6]/35 bg-[#3B82F6]/[0.08]',
    icon: 'text-[#60A5FA]',
    title: 'text-[#BFDBFE]',
  },
  pink: {
    border: 'border-[#F472B6]/35 bg-[#F472B6]/[0.08]',
    icon: 'text-[#F472B6]',
    title: 'text-[#FBCFE8]',
  },
};

export function ManagerProfileModal({
  manager,
  historyRows,
  calculatedMotySeasons = [],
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

  const rotyAward = useMemo(() => {
    if (!winListRow) return undefined;
    return getManagerRookieOfTheYear(winListRow.name, historyRows);
  }, [winListRow, historyRows]);

  const motyAwards = useMemo(() => {
    if (!winListRow) return [];
    return getManagerMotyAwards(winListRow.name, historyRows, calculatedMotySeasons);
  }, [winListRow, historyRows, calculatedMotySeasons]);

  const medals = useMemo(() => {
    if (!manager) return [];
    return computeManagerMedals(
      manager.name,
      winListRow,
      historyRows,
      championships.length,
      regSeasonChamps.length,
      lastPlaces.length,
      calculatedMotySeasons
    );
  }, [
    manager,
    winListRow,
    historyRows,
    championships.length,
    regSeasonChamps.length,
    lastPlaces.length,
    calculatedMotySeasons,
  ]);

  if (!manager) return null;

  const avatarSrc = getEffectiveManagerAvatar(manager, historyRows);
  const isDarkBackdrop = isDarkBackdropAvatarUrl(avatarSrc);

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
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-[#E8C15A]/45 shrink-0 ${
                  isDarkBackdrop
                    ? 'bg-[#05091E] object-cover object-top'
                    : 'bg-[#ECE2C8] object-contain p-0.5'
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
                {seasonTimeline.length > 0 && (() => {
                  const firstYr = seasonTimeline[0].year;
                  const lastYr = seasonTimeline[seasonTimeline.length - 1].year;
                  const count = seasonTimeline.length;
                  const tenureLabel = isAlumni
                    ? firstYr === lastYr
                      ? `${firstYr}`
                      : `${firstYr}–${lastYr}`
                    : count === 1
                      ? `Joined ${firstYr}`
                      : `Since ${firstYr}`;
                  return (
                    <>
                      <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                      <span className="tabular-nums">{tenureLabel}</span>
                      <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {count} {count === 1 ? 'Season' : 'Seasons'}
                      </span>
                    </>
                  );
                })()}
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

          {/* Personal Trophy Shelf */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-2xl font-bold text-[#FAF8F2]">
                Personal Trophy Shelf
              </h3>
              <span className="text-[11px] font-mono text-[#9CB8A8] tabular-nums">
                {championships.length + motyAwards.length + (rotyAward ? 1 : 0) + lastPlaces.length + regSeasonChamps.length}{' '}
                {championships.length + motyAwards.length + (rotyAward ? 1 : 0) + lastPlaces.length + regSeasonChamps.length === 1
                  ? 'Honor'
                  : 'Honors'}
              </span>
            </div>

            <div className="rounded-xl bg-[radial-gradient(ellipse_at_top,_rgba(232,193,90,0.09)_0%,_rgba(9,29,20,0.98)_70%)] border border-[#D4A843]/30 overflow-hidden">
              {championships.length === 0 &&
              motyAwards.length === 0 &&
              !rotyAward &&
              lastPlaces.length === 0 ? (
                <div className="px-5 py-7 text-center text-xs text-[#9CB8A8]">
                  Shelf is polished and waiting for its first PGA trophy.
                </div>
              ) : (
                <div className="px-5 pt-5 pb-4 grid grid-cols-2 sm:flex sm:flex-wrap sm:items-start sm:justify-start gap-4 sm:gap-5">
                  {championships.length > 0 && (
                    <div className="flex flex-col items-center text-center sm:w-[138px]">
                      <div className="w-[72px] h-[78px] flex items-center justify-center">
                        <img
                          src={PRESIDENTS_CUP_IMAGE}
                          alt="The Presidents Cup trophy"
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.6)]"
                        />
                      </div>
                      <p className="mt-2 text-xs font-bold text-[#FDE68A] tracking-tight whitespace-nowrap">
                        {championships.length > 1
                          ? `${championships.length}× Champion`
                          : 'Champion'}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] leading-relaxed text-[#C8DBD0] tabular-nums">
                        {championships.map((c) => c.year).join(', ')}
                      </p>
                    </div>
                  )}

                  {motyAwards.length > 0 && (
                    <div className="flex flex-col items-center text-center sm:w-[138px]">
                      <div className="w-[72px] h-[78px] flex items-center justify-center">
                        <img
                          src={MOTY_TROPHY_IMAGE}
                          alt="PGA Manager of the Year trophy"
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.6)]"
                        />
                      </div>
                      <p className="mt-2 text-xs font-bold text-[#A7F3D0] tracking-tight whitespace-nowrap">
                        {motyAwards.length > 1
                          ? `${motyAwards.length}× MOTY`
                          : 'Manager of the Year'}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] leading-relaxed text-[#C8DBD0] tabular-nums">
                        {motyAwards.map((m) => m.year).join(', ')}
                      </p>
                    </div>
                  )}

                  {rotyAward && (
                    <div className="flex flex-col items-center text-center sm:w-[138px]">
                      <div className="w-[72px] h-[78px] flex items-center justify-center">
                        <img
                          src={ROTY_TROPHY_IMAGE}
                          alt="PGA Rookie of the Year trophy"
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.6)]"
                        />
                      </div>
                      <p className="mt-2 text-xs font-bold text-[#FDE68A] tracking-tight whitespace-nowrap">
                        Rookie of the Year
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] leading-relaxed text-[#C8DBD0] tabular-nums">
                        {rotyAward.year}
                      </p>
                    </div>
                  )}

                  {lastPlaces.length > 0 && (
                    <div className="flex flex-col items-center text-center sm:w-[138px]">
                      <div className="w-[72px] h-[78px] rounded-lg bg-[#FFE2FB] border border-[#F472B6]/45 p-1 flex items-center justify-center shadow-[0_8px_14px_rgba(0,0,0,0.45)]">
                        <img
                          src={NICOLETTA_MEMORIAL_IMAGE}
                          alt="The Nicoletta Memorial trophy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <p className="mt-2 text-xs font-bold text-[#FBCFE8] tracking-tight whitespace-nowrap">
                        {lastPlaces.length > 1
                          ? `${lastPlaces.length}× Nicoletta`
                          : 'Nicoletta'}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] leading-relaxed text-[#F9A8D4]/90 tabular-nums">
                        {lastPlaces.map((l) => l.year).join(', ')}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Clean walnut/brass shelf plank */}
              <div
                aria-hidden="true"
                className="h-3 w-full bg-gradient-to-b from-[#6B4A26] via-[#432D17] to-[#24180B] border-t border-[#E8C15A]/35"
              />

              {/* Compact Regular Season #1 Seeds ledger line beneath the trophy shelf */}
              {regSeasonChamps.length > 0 && (
                <div className="px-4 sm:px-5 py-2.5 bg-[#071A11] border-t border-white/[0.06] flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[11px]">
                  <span className="font-semibold text-[#A7F3D0] whitespace-nowrap">
                    Regular Season #1 Seed{regSeasonChamps.length > 1 ? `s (${regSeasonChamps.length}×)` : ''}
                  </span>
                  <span className="font-mono text-[#C8DBD0] tabular-nums">
                    {regSeasonChamps.map((rs) => rs.year).join(', ')}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Achievement Medals / Milestone Badges */}
          {medals.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="font-display text-xl font-bold text-[#FAF8F2]">
                Achievement Medals
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {medals.map((medal) => {
                  const style = MEDAL_STYLES[medal.tone];
                  return (
                    <div
                      key={medal.id}
                      className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-3 ${style.border}`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#06150E]/70 border border-white/10 flex items-center justify-center shrink-0">
                        <MedalIcon icon={medal.icon} className={`w-4 h-4 ${style.icon}`} />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${style.title}`}>
                          {medal.title}
                        </p>
                        <p className="text-[11px] text-[#B7CEC0] truncate">
                          {medal.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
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
              {motyAwards.length > 0 && (
                <li className="flex items-start gap-2.5 text-sm text-[#A7F3D0] leading-relaxed">
                  <Award className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {motyAwards.length > 1
                      ? `${motyAwards.length}× Manager of the Year`
                      : 'Manager of the Year'}{' '}
                    (<span className="font-mono tabular-nums">{motyAwards.map((m) => m.year).join(', ')}</span>)
                  </span>
                </li>
              )}
              {rotyAward && (
                <li className="flex items-start gap-2.5 text-sm text-[#FDE68A] leading-relaxed">
                  <Star className="w-4 h-4 text-[#F3D37A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <span className="font-mono tabular-nums">{rotyAward.year}</span> Rookie of the Year (
                    <span className="font-mono tabular-nums">{rotyAward.record}</span>
                    {rotyAward.isChampion ? ' · Presidents Cup Champion' : ''})
                  </span>
                </li>
              )}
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
