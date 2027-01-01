import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Award, Pencil, Plus, RotateCcw, Search, Shield, Trophy, X } from 'lucide-react';
import { THE_VAULT_QUOTE, type CalculatedMotySeason } from '../data/legends';
import {
  buildProfileFromWinList,
  getDefendingChampionManager,
  getDefendingChampionRow,
  getEffectiveManagerAvatar,
  isDarkBackdropAvatarUrl,
  type ActiveManagerProfile,
} from '../data/managers';
import {
  ALL_TIME_YEARS,
  DEFAULT_SLEEPER_LEAGUE_ID,
  NICOLETTA_MEMORIAL_IMAGE,
  NICOLETTA_MEMORIAL_ORIGIN,
  OFFICIAL_LEADERBOARDS,
  OFFICIAL_WIN_LIST,
  PRESIDENTS_CUP_IMAGE,
} from '../data/mockLeague';
import type { MotyCandidateMetric } from '../services/motyStats';
import { fetchSleeperHistoryBundle } from '../services/sleeperHistory';
import type {
  LeagueRecord,
  RecordLeaderboard,
  SeasonHistoryRow,
  SleeperHistoryBundle,
} from '../types';
import { DraftHistoryView } from './DraftHistoryView';
import { HeadToHeadView } from './HeadToHeadView';
import { LegendsLoungeView } from './LegendsLoungeView';

export type HistorySection = 'trophies' | 'lounge' | 'h2h' | 'drafts';

interface HistoryViewProps {
  section: HistorySection;
  onChangeSection: (section: HistorySection) => void;
  leagueId?: string | null;
  historyRows: SeasonHistoryRow[];
  calculatedMotySeasons?: CalculatedMotySeason[];
  liveMotyMetrics?: MotyCandidateMetric[];
  liveMotySeason?: number;
  liveMotyRegularWeeks?: number;
  liveMotyFinalized?: boolean;
  liveMotyLoading?: boolean;
  records: LeagueRecord[];
  onSaveRow: (row: SeasonHistoryRow) => void;
  onResetDefaults: () => void;
  onOpenManager: (manager: ActiveManagerProfile) => void;
  onViewRules?: () => void;
}

type HistoryFilter = 'all' | 'completed' | 'memorial';
type ManagerFilter = 'all' | 'active' | 'retired' | 'playing';

function getLeaderboardAccent(accent: RecordLeaderboard['accent']) {
  switch (accent) {
    case 'gold':
      return { text: 'text-[#EBC96E]', border: 'border-[#D4A843]/25', bar: 'bg-[#D4A843]/10' };
    case 'emerald':
      return { text: 'text-[#34D399]', border: 'border-[#10B981]/25', bar: 'bg-[#10B981]/10' };
    case 'pink':
      return { text: 'text-[#F472B6]', border: 'border-[#F472B6]/25', bar: 'bg-[#F472B6]/10' };
    case 'blue':
      return { text: 'text-[#60A5FA]', border: 'border-[#3B82F6]/25', bar: 'bg-[#3B82F6]/10' };
  }
}

export function HistoryView({
  section,
  onChangeSection,
  leagueId,
  historyRows,
  calculatedMotySeasons = [],
  liveMotyMetrics = [],
  liveMotySeason = 2026,
  liveMotyRegularWeeks = 14,
  liveMotyFinalized = true,
  liveMotyLoading = false,
  records,
  onSaveRow,
  onResetDefaults,
  onOpenManager,
  onViewRules,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [managerFilter, setManagerFilter] = useState<ManagerFilter>('all');
  const [managerSearch, setManagerSearch] = useState('');
  const [editingRow, setEditingRow] = useState<SeasonHistoryRow | null>(null);
  const [cupImgFailed, setCupImgFailed] = useState(false);
  const [nicImgFailed, setNicImgFailed] = useState(false);

  const [sleeperBundle, setSleeperBundle] = useState<SleeperHistoryBundle | null>(null);
  const [bundleLoading, setBundleLoading] = useState(false);
  const [bundleError, setBundleError] = useState<string | null>(null);

  const activeLeagueId = leagueId || DEFAULT_SLEEPER_LEAGUE_ID;

  const loadSleeperBundle = useCallback(
    async (force = false) => {
      setBundleLoading(true);
      setBundleError(null);
      try {
        const data = await fetchSleeperHistoryBundle(activeLeagueId, force);
        setSleeperBundle(data);
      } catch (err) {
        setBundleError(
          err instanceof Error
            ? err.message
            : 'Unable to load historical data from Sleeper right now.'
        );
      } finally {
        setBundleLoading(false);
      }
    },
    [activeLeagueId]
  );

  useEffect(() => {
    if ((section === 'h2h' || section === 'drafts') && !sleeperBundle && !bundleLoading) {
      void loadSleeperBundle(false);
    }
  }, [section, sleeperBundle, bundleLoading, loadSleeperBundle]);

  const sortedHistory = useMemo(
    () => [...historyRows].sort((a, b) => b.year - a.year),
    [historyRows]
  );

  const defendingRow = useMemo(() => getDefendingChampionRow(historyRows), [historyRows]);
  const defendingChamp = useMemo(() => getDefendingChampionManager(historyRows), [historyRows]);
  const defendingChampAvatar = defendingChamp
    ? getEffectiveManagerAvatar(defendingChamp, historyRows)
    : null;
  const defendingAvatarIsDark = isDarkBackdropAvatarUrl(defendingChampAvatar);

  const filteredHistory = useMemo(() => {
    if (filter === 'completed') return sortedHistory.filter((r) => !r.isMemorialTribute);
    if (filter === 'memorial') return sortedHistory.filter((r) => r.isMemorialTribute);
    return sortedHistory;
  }, [sortedHistory, filter]);

  const filteredManagers = useMemo(() => {
    const q = managerSearch.trim().toLowerCase();
    return OFFICIAL_WIN_LIST.filter((m) => {
      if (managerFilter === 'active' && m.status !== 'active') return false;
      if (managerFilter === 'retired' && m.status !== 'retired') return false;
      if (managerFilter === 'playing' && !m.stillPlaying2026) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [managerFilter, managerSearch]);

  const presidentsCupWinners = useMemo(
    () =>
      sortedHistory.filter(
        (r) =>
          !r.isMemorialTribute &&
          r.champion &&
          r.champion !== 'In Progress' &&
          r.champion !== 'No Season Played' &&
          r.champion !== 'TBD' &&
          r.champion !== '—'
      ),
    [sortedHistory]
  );

  const nicolettaRecipients = useMemo(
    () =>
      sortedHistory.filter(
        (r) =>
          !r.isMemorialTribute &&
          r.lastPlace &&
          r.lastPlace !== 'TBD' &&
          r.lastPlace !== '—'
      ),
    [sortedHistory]
  );

  const activeCount = useMemo(
    () => OFFICIAL_WIN_LIST.filter((m) => m.status === 'active').length,
    []
  );
  const retiredCount = useMemo(
    () => OFFICIAL_WIN_LIST.filter((m) => m.status === 'retired').length,
    []
  );
  const playingCount = useMemo(
    () => OFFICIAL_WIN_LIST.filter((m) => m.stillPlaying2026).length,
    []
  );

  const openNewSeason = () => {
    const maxYear = sortedHistory.reduce((max, r) => Math.max(max, r.year), 2025);
    setEditingRow({
      id: `season-${Date.now()}`,
      year: maxYear + 1,
      champion: '',
      runnerUp: '',
      lastPlace: '',
      regSeasonFirst: '',
      notes: '',
      isMemorialTribute: false,
      memorialTitle: '',
      memorialMessage: '',
    });
  };

  return (
    <div className="space-y-10 min-w-0 w-full max-w-full">
      {/* Page Title & Dedicated Section Switcher */}
      <section className="flex flex-col gap-5 pb-5 border-b border-white/[0.08] min-w-0 w-full max-w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#EBC96E] mb-1.5">
              Est. 2012
              <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
              {OFFICIAL_WIN_LIST.length} All-Time Managers
              <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
              Through Week 16 of &apos;26
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-none">
              {section === 'lounge'
                ? 'Legends Lounge'
                : section === 'h2h'
                  ? 'Head-to-Head Records'
                  : section === 'drafts'
                    ? 'Draft History'
                    : 'History & Trophies'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto w-full sm:w-auto max-w-full min-w-0">
            <div
              role="tablist"
              aria-label="History sections"
              className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0E2F21] border border-white/[0.08] w-full sm:w-auto max-w-full"
            >
              {(
                [
                  { id: 'trophies', label: 'Trophies & Vault' },
                  { id: 'lounge', label: 'Legends Lounge' },
                  { id: 'h2h', label: 'Head-to-Head' },
                  { id: 'drafts', label: 'Draft History' },
                ] as { id: HistorySection; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={section === tab.id}
                  onClick={() => onChangeSection(tab.id)}
                  className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    section === tab.id
                      ? tab.id === 'lounge'
                        ? 'bg-[#17402E] text-[#F3D37A] shadow-sm'
                        : 'bg-[#17402E] text-[#FAF8F2] shadow-sm'
                      : 'text-[#9CB8A8] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {section === 'trophies' && (
              <button
                type="button"
                onClick={openNewSeason}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Season
              </button>
            )}
          </div>
        </div>
      </section>

      {section === 'lounge' ? (
        <LegendsLoungeView
          historyRows={historyRows}
          calculatedMotySeasons={calculatedMotySeasons}
          liveMotyMetrics={liveMotyMetrics}
          liveMotySeason={liveMotySeason}
          liveMotyRegularWeeks={liveMotyRegularWeeks}
          liveMotyFinalized={liveMotyFinalized}
          liveMotyLoading={liveMotyLoading}
          onOpenManagerProfile={(row) => onOpenManager(buildProfileFromWinList(row))}
        />
      ) : section === 'h2h' ? (
        <HeadToHeadView
          bundle={sleeperBundle}
          loading={bundleLoading}
          error={bundleError}
          onRefresh={() => void loadSleeperBundle(true)}
        />
      ) : section === 'drafts' ? (
        <DraftHistoryView
          bundle={sleeperBundle}
          loading={bundleLoading}
          error={bundleError}
          onRefresh={() => void loadSleeperBundle(true)}
        />
      ) : (
        <>

      {/* Trophy Room Display Shelf */}
      <section aria-labelledby="trophy-room-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#E8C15A] tracking-wide mb-1">
              Permanent League Showcase
            </p>
            <h2
              id="trophy-room-heading"
              className="font-display text-3xl font-bold tracking-tight text-white"
            >
              Trophy Case
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1">
              The highest honor and the heaviest burden in the Prime Gridiron Association.
            </p>
          </div>
          <span className="text-xs font-mono text-[#9CB8A8] tabular-nums">
            {presidentsCupWinners.length} Titles Engraved
          </span>
        </div>

        {/* Clean architectural display shelf wrapping both signature trophies */}
        <div className="rounded-2xl overflow-hidden border border-[#D4A843]/35 bg-[#082016] shadow-[0_24px_50px_rgba(0,0,0,0.45)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#D4A843]/20">
            {/* Case Bay 1: The Presidents Cup */}
            <article className="flex flex-col">
              <div className="relative h-[300px] sm:h-[340px] w-full flex items-center justify-center p-6 sm:p-8 bg-[radial-gradient(ellipse_at_top,_rgba(232,193,90,0.16)_0%,_rgba(10,36,24,0.96)_58%,_rgba(6,21,14,1)_100%)]">
                {!cupImgFailed ? (
                  <img
                    src={PRESIDENTS_CUP_IMAGE}
                    alt="The Presidents Cup green championship trophy for the Prime Gridiron Association"
                    referrerPolicy="no-referrer"
                    onError={() => setCupImgFailed(true)}
                    className="max-h-full max-w-full w-auto h-auto object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.72)]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#34D399]">
                    <Trophy className="w-16 h-16 stroke-[1.5]" />
                    <span className="font-display text-xl mt-3 tracking-wide">
                      The Presidents Cup
                    </span>
                  </div>
                )}
              </div>

              {/* Clean walnut/brass shelf plank directly under the trophy */}
              <div
                aria-hidden="true"
                className="h-3.5 w-full bg-gradient-to-b from-[#6B4A26] via-[#432D17] to-[#211509] border-y border-[#E8C15A]/40"
              />

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5 bg-[#0D261B]">
                <div>
                  <p className="text-xs font-medium text-[#34D399]">
                    Championship Hardware
                    <span className="mx-2 text-[#475569]" aria-hidden="true">·</span>
                    <span className="text-[#EBC96E]">Green Jacket Classic</span>
                  </p>
                  <h3 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight mt-1">
                    The Presidents Cup
                  </h3>
                  <p className="text-sm text-[#CBD5E1] leading-relaxed mt-2">
                    Awarded annually to the winner of the{' '}
                    <span className="text-white font-medium">Green Jacket Classic</span>, the PGA championship game since 2012.
                  </p>
                </div>

                {defendingRow && (
                  <div className="flex items-center gap-3.5 rounded-lg bg-[#082016] border border-[#D4A843]/30 p-3">
                    {defendingChampAvatar && (
                      <img
                        src={defendingChampAvatar}
                        alt={`${defendingChamp?.name ?? defendingRow.champion} wearing the Green Jacket`}
                        referrerPolicy="no-referrer"
                        className={`w-12 h-12 rounded-lg border border-[#D4A843]/45 shrink-0 ${
                          defendingAvatarIsDark
                            ? 'bg-[#05091E] object-cover object-top'
                            : 'bg-[#ECE2C8] object-contain p-0.5'
                        }`}
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#E8C15A]">
                        Defending Champion · Wearing the Green Jacket
                      </p>
                      <p className="text-sm font-semibold text-[#FAF8F2] truncate">
                        {defendingRow.champion} · {defendingRow.year}
                      </p>
                    </div>
                  </div>
                )}

                {/* Engraved brass champion plaques */}
                <div className="border-t border-white/[0.08] pt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                    <span className="font-medium text-[#ECF3EE]">Engraved Plaques</span>
                    <span className="font-mono tabular-nums text-[#EBC96E]">
                      {presidentsCupWinners.length} Engraved
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[210px] overflow-y-auto pr-1">
                    {presidentsCupWinners.map((row) => (
                      <div
                        key={row.id}
                        className="rounded-md bg-gradient-to-b from-[#2A1E10] to-[#171008] border border-[#D4A843]/45 px-2.5 py-2 text-center"
                      >
                        <p className="font-mono text-[10px] font-bold text-[#F3D37A] tabular-nums">
                          {row.year}
                        </p>
                        <p className="text-[11px] font-semibold text-[#FAF8F2] truncate mt-0.5">
                          {row.champion}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>

            {/* Case Bay 2: The Nicoletta Memorial */}
            <article className="flex flex-col">
              <div className="relative h-[300px] sm:h-[340px] w-full flex items-center justify-center p-5 sm:p-6 bg-[#FFE2FB]">
                {!nicImgFailed ? (
                  <img
                    src={NICOLETTA_MEMORIAL_IMAGE}
                    alt="The Nicoletta Memorial pink last-place fantasy football trophy"
                    referrerPolicy="no-referrer"
                    onError={() => setNicImgFailed(true)}
                    className="max-h-full max-w-full w-auto h-auto object-contain drop-shadow-[0_14px_22px_rgba(131,24,67,0.28)]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#BE185D]">
                    <Trophy className="w-16 h-16 stroke-[1.5]" />
                    <span className="font-display text-xl mt-3 tracking-wide">
                      The Nicoletta Memorial
                    </span>
                  </div>
                )}
              </div>

              {/* Clean walnut/brass shelf plank directly under the trophy */}
              <div
                aria-hidden="true"
                className="h-3.5 w-full bg-gradient-to-b from-[#6B4A26] via-[#432D17] to-[#211509] border-y border-[#E8C15A]/40"
              />

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5 bg-[#0D261B]">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-[#F472B6]">
                      Last-Place Meme Hardware
                      <span className="mx-2 text-[#475569]" aria-hidden="true">·</span>
                      <span className="text-[#F9A8D4]">Est. 2019</span>
                    </p>
                    <h3 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight mt-1">
                      The Nicoletta Memorial
                    </h3>
                    <p className="text-sm text-[#CBD5E1] leading-relaxed mt-2">
                      {NICOLETTA_MEMORIAL_ORIGIN.tagline}
                    </p>
                  </div>

                  {/* Authentic 2019 Origin Story */}
                  <div className="border-t border-[#F472B6]/20 pt-3.5 space-y-2">
                    <p className="text-xs font-semibold text-[#F9A8D4]">
                      {NICOLETTA_MEMORIAL_ORIGIN.originTitle}
                    </p>
                    {NICOLETTA_MEMORIAL_ORIGIN.paragraphs.map((para, idx) => (
                      <p
                        key={idx}
                        className="text-xs sm:text-[13px] text-[#C8DBD0] leading-relaxed"
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Engraved blush plaques */}
                <div className="border-t border-white/[0.08] pt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                    <span className="font-medium text-[#ECF3EE]">Engraved Plaques</span>
                    <span className="font-mono tabular-nums text-[#F472B6]">
                      {nicolettaRecipients.length} Recorded
                    </span>
                  </div>
                  {nicolettaRecipients.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[210px] overflow-y-auto pr-1">
                      {nicolettaRecipients.map((row) => (
                        <div
                          key={row.id}
                          className="rounded-md bg-gradient-to-b from-[#3B122A] to-[#220918] border border-[#F472B6]/45 px-2.5 py-2 text-center"
                        >
                          <p className="font-mono text-[10px] font-bold text-[#F9A8D4] tabular-nums">
                            {row.year}
                          </p>
                          <p className="text-[11px] font-semibold text-[#FCE7F3] truncate mt-0.5">
                            {row.lastPlace}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#94A3B8] leading-relaxed py-2">
                      Edit any season row in the Year-by-Year History table below to engrave past Nicoletta Memorial recipients.
                    </p>
                  )}
                </div>
              </div>
            </article>
          </div>

          {/* Lower Display Shelf Reserved for Offseason Rivalry Trophies */}
          <div className="bg-[#0A1E15] border-t border-[#D4A843]/25 px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 text-[#C8DBD0]">
              <Shield className="w-4 h-4 text-[#E8C15A] shrink-0" aria-hidden="true" />
              <span>
                <span className="font-semibold text-[#F3D37A]">Rivalry Shelf:</span>{' '}
                Space reserved for official rivalry matchup trophies once the offseason report arrives.
              </span>
            </div>
            <span className="font-mono text-[11px] text-[#9CB8A8] whitespace-nowrap">
              Coming Offseason
            </span>
          </div>
        </div>
      </section>

      {/* Dedicated Entry Banner to Legends Lounge (Owner Hall of Fame) */}
      <section>
        <button
          type="button"
          onClick={() => {
            onChangeSection('lounge');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="w-full group text-left rounded-2xl bg-[radial-gradient(ellipse_at_left,_rgba(232,193,90,0.12)_0%,_rgba(13,43,29,0.98)_65%)] border border-[#D4A843]/35 hover:border-[#F4D67E]/70 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors cursor-pointer"
        >
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#D4A843]/15 border border-[#D4A843]/35 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-[#F3D37A]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#E8C15A] tracking-wide">
                PGA Owner Hall of Fame · Class of 2024
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] leading-tight group-hover:text-[#F3D37A] transition-colors">
                Enter the Legends Lounge
              </h2>
              <p className="text-xs sm:text-sm text-[#C8DBD0] mt-0.5">
                Walk the bronze bust gallery by induction class, read full bios, and track lifetime HoF scores.
              </p>
            </div>
          </div>
          <span className="text-sm font-semibold text-[#F3D37A] group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0 self-start sm:self-center">
            View Hall of Fame →
          </span>
        </button>
      </section>

      {/* The Vault (Official Record Room) */}
      <section aria-labelledby="records-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#E8C15A] tracking-wide mb-1">
              Official Record Room of The PGA
            </p>
            <h2
              id="records-heading"
              className="font-display text-3xl font-bold tracking-tight text-white"
            >
              The Vault
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1">
              Official league benchmarks through Week 16 of 2026.
            </p>
          </div>
          <p className="text-xs sm:text-sm italic text-[#C8DBD0]">
            &ldquo;{THE_VAULT_QUOTE}&rdquo;
            <span className="not-italic text-[#E8C15A] ml-1.5">— Chad Blitz</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {records.map((record) => (
            <div
              key={record.id}
              className="rounded-xl bg-[#0D261B] border border-white/[0.08] p-5 flex flex-col justify-between gap-3"
            >
              <p className="text-xs font-medium text-[#94A3B8]">
                {record.label}
              </p>
              <div>
                <p
                  className={`font-display text-4xl font-bold tracking-tight tabular-nums leading-none ${
                    record.accent === 'gold'
                      ? 'text-[#EBC96E]'
                      : record.accent === 'emerald'
                        ? 'text-[#34D399]'
                        : record.accent === 'pink'
                          ? 'text-[#F472B6]'
                          : record.accent === 'blue'
                            ? 'text-[#60A5FA]'
                            : 'text-white'
                  }`}
                >
                  {record.value}
                </p>
                <p className="text-sm font-semibold text-white mt-2.5">
                  {record.holder}
                </p>
                <p className="text-xs text-[#94A3B8] mt-0.5 leading-relaxed">
                  {record.context}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* 6 Top-5 Official Record Leaderboards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pt-2">
          {OFFICIAL_LEADERBOARDS.map((board) => {
            const style = getLeaderboardAccent(board.accent);
            return (
              <div
                key={board.id}
                className={`rounded-xl bg-[#0D261B] border ${style.border} p-5 flex flex-col gap-4`}
              >
                <div>
                  <h3 className={`font-display text-2xl font-bold tracking-tight ${style.text}`}>
                    {board.title}
                  </h3>
                  {board.subtitle && (
                    <p className="text-xs text-[#94A3B8] mt-0.5">{board.subtitle}</p>
                  )}
                </div>

                {/* #1 Hero Slot */}
                <div className={`rounded-lg ${style.bar} px-4 py-3 flex items-center justify-between gap-3`}>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#94A3B8]">#1 Record Holder</p>
                    <p className="text-sm font-semibold text-white truncate mt-0.5">
                      {board.hero.name}
                    </p>
                    {board.hero.meta && (
                      <p className="text-[11px] text-[#CBD5E1] mt-0.5">
                        {board.hero.meta}
                      </p>
                    )}
                  </div>
                  <p className="font-mono text-2xl font-bold text-white tabular-nums shrink-0">
                    {board.hero.value}
                  </p>
                </div>

                {/* Ranks 2–5 */}
                <div className="divide-y divide-white/[0.06] text-xs">
                  {board.entries.map((entry, idx) => (
                    <div
                      key={`${board.id}-${entry.rank}-${idx}`}
                      className="flex items-center justify-between gap-2 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono tabular-nums text-[#64748B] w-4 shrink-0">
                          {entry.rank}
                        </span>
                        <div className="min-w-0">
                          <span className="text-[#ECF3EE] font-medium truncate block">
                            {entry.name}
                          </span>
                          {entry.meta && (
                            <span className="text-[11px] text-[#64748B] block">
                              {entry.meta}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-white font-semibold shrink-0">
                        {entry.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full 33-Manager All-Time Win List Spreadsheet */}
      <section
        aria-labelledby="win-list-heading"
        className="rounded-xl bg-[#0D261B] border border-white/[0.08] overflow-hidden min-w-0 w-full max-w-full"
      >
        <div className="px-4 sm:px-6 py-4 border-b border-white/[0.08] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2
                id="win-list-heading"
                className="font-display text-2xl font-bold tracking-tight text-white"
              >
                All-Time Win List (2012–2026)
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Through Week 16 of &apos;26. Blue WIN% marks the 4 teams still playing one final week before final updates.
              </p>
            </div>

            <div className="relative w-full md:w-64">
              <Search
                className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={managerSearch}
                onChange={(e) => setManagerSearch(e.target.value)}
                placeholder="Filter manager..."
                aria-label="Filter manager by name"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#06150E] border border-white/[0.08] text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#D4A843]"
              />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#06150E] rounded-lg border border-white/[0.06] self-start">
              {(
                [
                  { id: 'all', label: `All (${OFFICIAL_WIN_LIST.length})` },
                  { id: 'active', label: `Active (${activeCount})` },
                  { id: 'retired', label: `Retired (${retiredCount})` },
                  { id: 'playing', label: `Still Playing (${playingCount})` },
                ] as { id: ManagerFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setManagerFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    managerFilter === item.id
                      ? 'bg-[#17402E] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#94A3B8]">
              <span>
                <span className="text-[#EBC96E] font-semibold">Gold</span> Champion
              </span>
              <span>
                <span className="text-[#22D3EE] font-semibold">Teal</span> Playoffs
              </span>
              <span>
                <span className="text-[#34D399] font-semibold">Green</span> Active
              </span>
              <span>
                <span className="text-[#60A5FA] font-semibold">Blue WIN%</span> 1 wk left
              </span>
              <span className="text-[#B7CEC0]">
                Click any manager for profile
              </span>
              {onViewRules && (
                <button
                  type="button"
                  onClick={onViewRules}
                  className="text-[#E8C15A] hover:text-[#FAF8F2] transition-colors cursor-pointer"
                >
                  Constitution →
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto w-full max-w-full">
          <table className="w-full text-left border-collapse text-xs min-w-[1180px]">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#0A1E15] text-[11px] font-medium text-[#94A3B8]">
                <th className="py-2.5 pl-4 pr-2 sticky left-0 bg-[#0A1E15] z-10 w-10">#</th>
                <th className="py-2.5 px-2 sticky left-10 bg-[#0A1E15] z-10 min-w-[155px] border-r border-white/[0.06]">
                  Manager
                </th>
                {ALL_TIME_YEARS.map((yr) => (
                  <th
                    key={yr}
                    className={`py-2.5 px-1.5 text-center font-mono tabular-nums ${
                      yr === 2017 || yr === 2023 ? 'text-[#64748B]' : ''
                    }`}
                  >
                    {yr}
                  </th>
                ))}
                <th className="py-2.5 px-2.5 text-right border-l border-white/[0.06]">
                  Record
                </th>
                <th className="py-2.5 px-2 text-right">GP</th>
                <th className="py-2.5 px-2 text-right">WIN%</th>
                <th className="py-2.5 px-2 text-right">EXP</th>
                <th className="py-2.5 pl-2 pr-4 text-right">Rings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredManagers.map((manager) => (
                <tr
                  key={manager.name}
                  className="hover:bg-[#133526] transition-colors"
                >
                  <td className="py-2 pl-4 pr-2 font-mono tabular-nums text-[#64748B] sticky left-0 bg-[#0D261B] z-10">
                    {manager.rank}
                  </td>
                  <td
                    className={`py-2 px-2 font-semibold whitespace-nowrap sticky left-10 bg-[#0D261B] z-10 border-r border-white/[0.06] ${
                      manager.status === 'active' ? 'text-[#34D399]' : 'text-[#CBD5E1]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenManager(buildProfileFromWinList(manager))}
                      className="hover:underline hover:text-[#F3D37A] transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:text-[#F3D37A]"
                    >
                      {manager.name}
                    </button>
                  </td>
                  {ALL_TIME_YEARS.map((yr) => {
                    const cell = manager.seasons[yr];
                    if (!cell) {
                      return (
                        <td
                          key={yr}
                          className={`py-2 px-1.5 text-center font-mono text-[#334155] ${
                            yr === 2017 || yr === 2023 ? 'bg-white/[0.025]' : ''
                          }`}
                        >
                          —
                        </td>
                      );
                    }
                    let cellClass = 'text-[#CBD5E1]';
                    if (cell.tag === 'champion') {
                      cellClass = 'bg-[#D4A843]/22 text-[#FDE68A] font-bold';
                    } else if (cell.tag === 'playoffs') {
                      cellClass = 'bg-[#06B6D4]/15 text-[#67E8F9] font-medium';
                    } else if (cell.tag === 'memorial') {
                      cellClass = 'bg-white/[0.04] text-[#94A3B8]';
                    }
                    return (
                      <td
                        key={yr}
                        className={`py-2 px-1.5 text-center font-mono tabular-nums whitespace-nowrap ${cellClass}`}
                      >
                        {cell.record}
                      </td>
                    );
                  })}
                  <td className="py-2 px-2.5 text-right font-mono tabular-nums font-semibold text-white whitespace-nowrap border-l border-white/[0.06]">
                    {manager.record}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-[#94A3B8]">
                    {manager.gp}
                  </td>
                  <td
                    className={`py-2 px-2 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                      manager.stillPlaying2026
                        ? 'bg-[#3B82F6]/20 text-[#93C5FD]'
                        : 'text-[#CBD5E1]'
                    }`}
                    title={
                      manager.stillPlaying2026
                        ? 'Still playing 1 more week in 2026 — will update after championship weekend'
                        : undefined
                    }
                  >
                    {manager.winPct}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-[#94A3B8]">
                    {manager.exp}
                  </td>
                  <td
                    className={`py-2 pl-2 pr-4 text-right font-mono tabular-nums font-bold ${
                      manager.rings > 0 ? 'text-[#EBC96E]' : 'text-[#475569]'
                    }`}
                  >
                    {manager.rings}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Year-by-Year History Table */}
      <section
        aria-labelledby="history-table-heading"
        className="rounded-xl bg-[#0D261B] border border-white/[0.08] overflow-hidden min-w-0 w-full max-w-full"
      >
        <div className="px-4 sm:px-6 py-4 border-b border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2
              id="history-table-heading"
              className="font-display text-2xl font-bold tracking-tight text-white"
            >
              Year-by-Year History
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Official champions verified from 2012–2026. Click any row&apos;s edit icon to fill in Runner-Up, Last Place, or notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 max-w-full min-w-0">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#06150E] rounded-lg border border-white/[0.06] max-w-full">
              {(
                [
                  { id: 'all', label: 'All Seasons' },
                  { id: 'completed', label: 'Completed' },
                  { id: 'memorial', label: 'Memorial / No Season' },
                ] as { id: HistoryFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === item.id
                      ? 'bg-[#17402E] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
              title="Reset history table to default official archive"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="overflow-x-auto w-full max-w-full">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#0A1E15] text-xs font-medium text-[#94A3B8]">
                <th className="py-3 pl-4 sm:pl-6 pr-3 w-20">Year</th>
                <th className="py-3 px-3">Champion</th>
                <th className="py-3 px-3">Runner-Up</th>
                <th className="py-3 px-3">Last Place</th>
                <th className="py-3 px-3">Best Record</th>
                <th className="py-3 px-3">Notes</th>
                <th className="py-3 pl-2 pr-4 sm:pr-6 w-12 text-right">
                  <span className="sr-only">Edit</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredHistory.map((row) =>
                row.isMemorialTribute ? (
                  <tr
                    key={row.id}
                    className={
                      /rip|memory|memorial/i.test(row.memorialTitle || '')
                        ? 'bg-[#D4A843]/[0.06]'
                        : 'bg-[#F87171]/[0.04]'
                    }
                  >
                    <td
                      className={`py-4 pl-4 sm:pl-6 pr-3 font-mono text-sm font-bold tabular-nums align-top ${
                        /rip|memory|memorial/i.test(row.memorialTitle || '')
                          ? 'text-[#EBC96E]'
                          : 'text-[#F87171]'
                      }`}
                    >
                      {row.year}
                    </td>
                    <td colSpan={5} className="py-4 px-3 align-top">
                      <p
                        className={`text-sm font-semibold ${
                          /rip|memory|memorial/i.test(row.memorialTitle || '')
                            ? 'text-[#EBC96E]'
                            : 'text-[#FCA5A5]'
                        }`}
                      >
                        {row.memorialTitle || `${row.year} Memorial Tribute · Season Cancelled`}
                      </p>
                      <p className="text-xs sm:text-[13px] text-[#CBD5E1] mt-1 leading-relaxed max-w-3xl">
                        {row.memorialMessage || row.notes || 'Season paused without awarding annual trophies.'}
                      </p>
                      {row.regSeasonFirst && row.regSeasonFirst !== '—' && (
                        <p className="text-xs text-[#94A3B8] mt-1.5">
                          Best record at pause:{' '}
                          <span className="text-[#ECF3EE]">{row.regSeasonFirst}</span>
                        </p>
                      )}
                    </td>
                    <td className="py-4 pl-2 pr-4 sm:pr-6 text-right align-top">
                      <button
                        type="button"
                        onClick={() => setEditingRow(row)}
                        aria-label={`Edit ${row.year} season`}
                        className="p-1.5 rounded-md text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={row.id}
                    className="hover:bg-[#133526] transition-colors text-sm"
                  >
                    <td className="py-3.5 pl-4 sm:pl-6 pr-3 font-mono font-semibold text-white tabular-nums">
                      {row.year}
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-[#EBC96E]">
                      {row.champion || '—'}
                    </td>
                    <td className="py-3.5 px-3 text-[#CBD5E1]">
                      {row.runnerUp || '—'}
                    </td>
                    <td className="py-3.5 px-3 text-[#F9A8D4]">
                      {row.lastPlace || '—'}
                    </td>
                    <td className="py-3.5 px-3 text-[#CBD5E1]">
                      {row.regSeasonFirst || '—'}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#94A3B8] max-w-[280px]">
                      {row.notes || '—'}
                    </td>
                    <td className="py-3.5 pl-2 pr-4 sm:pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingRow(row)}
                        aria-label={`Edit ${row.year} season`}
                        className="p-1.5 rounded-md text-[#64748B] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}

      {/* Edit / Add Season Modal */}
      {editingRow && (
        <SeasonEditModal
          initialRow={editingRow}
          onClose={() => setEditingRow(null)}
          onSave={(saved) => {
            onSaveRow(saved);
            setEditingRow(null);
          }}
        />
      )}
    </div>
  );
}

interface SeasonEditModalProps {
  initialRow: SeasonHistoryRow;
  onClose: () => void;
  onSave: (row: SeasonHistoryRow) => void;
}

function SeasonEditModal({ initialRow, onClose, onSave }: SeasonEditModalProps) {
  const [form, setForm] = useState<SeasonHistoryRow>({ ...initialRow });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      year: Number(form.year) || new Date().getFullYear(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="season-edit-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-[#0D261B] border border-white/10 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <h2 id="season-edit-title" className="font-display text-2xl font-bold text-white">
            {initialRow.champion ? `Edit ${initialRow.year} Season` : 'Add League Season'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Season Year
              </label>
              <input
                type="number"
                required
                min={1990}
                max={2100}
                value={form.year}
                onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm font-mono focus:outline-none focus:border-[#D4A843]"
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2.5 text-sm text-[#ECF3EE] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(form.isMemorialTribute)}
                  onChange={(e) =>
                    setForm({ ...form, isMemorialTribute: e.target.checked })
                  }
                  className="w-4 h-4 rounded accent-[#D4A843]"
                />
                Memorial Tribute Row
              </label>
            </div>
          </div>

          {form.isMemorialTribute ? (
            <>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Tribute Heading
                </label>
                <input
                  type="text"
                  value={form.memorialTitle ?? ''}
                  onChange={(e) => setForm({ ...form, memorialTitle: e.target.value })}
                  placeholder="In Memoriam & Cancelled Season Tribute"
                  className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Memorial Note
                </label>
                <textarea
                  rows={3}
                  value={form.memorialMessage ?? ''}
                  onChange={(e) => setForm({ ...form, memorialMessage: e.target.value })}
                  placeholder="Share why this season is honored as a memorial tribute..."
                  className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Best Record at Pause (Optional)
                </label>
                <input
                  type="text"
                  value={form.regSeasonFirst}
                  onChange={(e) => setForm({ ...form, regSeasonFirst: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Champion (Presidents Cup)
                  </label>
                  <input
                    type="text"
                    value={form.champion}
                    onChange={(e) => setForm({ ...form, champion: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Runner-Up
                  </label>
                  <input
                    type="text"
                    value={form.runnerUp}
                    onChange={(e) => setForm({ ...form, runnerUp: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Last Place (Nicoletta Memorial)
                  </label>
                  <input
                    type="text"
                    value={form.lastPlace}
                    onChange={(e) => setForm({ ...form, lastPlace: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Best Regular Season Record
                  </label>
                  <input
                    type="text"
                    value={form.regSeasonFirst}
                    onChange={(e) => setForm({ ...form, regSeasonFirst: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Notes
                </label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Memorable moments, rule changes, or scoring notes"
                  className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] rounded-lg transition-colors cursor-pointer"
            >
              Save Season
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
