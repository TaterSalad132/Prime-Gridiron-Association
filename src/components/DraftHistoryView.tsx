import { useMemo, useState } from 'react';
import { ClipboardList, RefreshCw, Search } from 'lucide-react';
import type { SleeperDraftPickView, SleeperHistoryBundle } from '../types';

interface DraftHistoryViewProps {
  bundle: SleeperHistoryBundle | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

const POS_COLOR: Record<string, string> = {
  QB: 'text-[#F87171]',
  RB: 'text-[#34D399]',
  WR: 'text-[#60A5FA]',
  TE: 'text-[#FBBF24]',
  DEF: 'text-[#C084FC]',
  K: 'text-[#CBD5E1]',
};

const POS_RING: Record<string, string> = {
  QB: 'border-[#F87171]/50 bg-[#7F1D1D]/25 text-[#FCA5A5]',
  RB: 'border-[#34D399]/50 bg-[#064E3B]/35 text-[#6EE7B7]',
  WR: 'border-[#60A5FA]/50 bg-[#1E3A8A]/30 text-[#93C5FD]',
  TE: 'border-[#FBBF24]/50 bg-[#78350F]/30 text-[#FDE68A]',
  DEF: 'border-[#C084FC]/50 bg-[#4C1D95]/30 text-[#E9D5FF]',
  K: 'border-[#CBD5E1]/40 bg-white/10 text-[#E2E8F0]',
};

function formatPickLabel(round: number, slot: number): string {
  return `${round}.${String(slot).padStart(2, '0')}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getNflMediaUrl(pick: SleeperDraftPickView): string {
  if (pick.position === 'DEF' && /^[A-Z]{2,3}$/i.test(pick.playerId)) {
    return `https://sleepercdn.com/images/team_logos/nfl/${pick.playerId.toLowerCase()}.png`;
  }
  return `https://sleepercdn.com/content/nfl/players/thumb/${pick.playerId}.jpg`;
}

function PlayerAvatar({
  pick,
  size = 'sm',
}: {
  pick: SleeperDraftPickView;
  size?: 'sm' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const ringStyle = POS_RING[pick.position] ?? POS_RING.K;
  const dimensions = size === 'lg' ? 'w-16 h-16' : 'w-8 h-8';
  const textSize = size === 'lg' ? 'text-base' : 'text-[10px]';
  const isDef = pick.position === 'DEF';

  if (failed || !pick.playerId) {
    return (
      <div
        aria-hidden="true"
        className={`${dimensions} rounded-full border flex items-center justify-center font-mono font-bold shrink-0 ${ringStyle} ${textSize}`}
      >
        {isDef ? pick.playerId.slice(0, 3).toUpperCase() : getInitials(pick.playerName)}
      </div>
    );
  }

  return (
    <div
      className={`${dimensions} rounded-full border overflow-hidden shrink-0 flex items-center justify-center transition-transform duration-200 ${ringStyle} ${
        isDef ? 'bg-[#082016] p-1' : 'bg-[#0B2218]'
      }`}
    >
      <img
        src={getNflMediaUrl(pick)}
        alt={pick.playerName}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full ${isDef ? 'object-contain' : 'object-cover object-top'}`}
      />
    </div>
  );
}

export function DraftHistoryView({
  bundle,
  loading,
  error,
  onRefresh,
}: DraftHistoryViewProps) {
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);
  const [selectedRound, setSelectedRound] = useState<number | 'all'>('all');
  const [selectedPosition, setSelectedPosition] = useState<string>('ALL');
  const [selectedOwner, setSelectedOwner] = useState<string>('ALL');
  const [query, setQuery] = useState('');

  const activeDraft = useMemo(() => {
    if (!bundle || bundle.drafts.length === 0) return null;
    if (selectedDraftId) {
      return bundle.drafts.find((d) => d.draftId === selectedDraftId) ?? bundle.drafts[0];
    }
    return bundle.drafts[0];
  }, [bundle, selectedDraftId]);

  const roundOnePicks = useMemo(() => {
    if (!activeDraft) return [];
    return activeDraft.picks.filter((p) => p.round === 1);
  }, [activeDraft]);

  const ownerOptions = useMemo(() => {
    if (!activeDraft) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const p of activeDraft.picks) {
      if (!seen.has(p.ownerName)) {
        seen.add(p.ownerName);
        list.push(p.ownerName);
      }
    }
    return list.sort((a, b) => a.localeCompare(b));
  }, [activeDraft]);

  const filteredPicks = useMemo(() => {
    if (!activeDraft) return [];
    const q = query.trim().toLowerCase();
    return activeDraft.picks.filter((p) => {
      if (selectedRound !== 'all' && p.round !== selectedRound) return false;
      if (selectedPosition !== 'ALL' && p.position !== selectedPosition) return false;
      if (selectedOwner !== 'ALL' && p.ownerName !== selectedOwner) return false;
      if (
        q &&
        !p.playerName.toLowerCase().includes(q) &&
        !p.nflTeam.toLowerCase().includes(q) &&
        !p.ownerName.toLowerCase().includes(q) &&
        !p.teamName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeDraft, selectedRound, selectedPosition, selectedOwner, query]);

  if (loading && !bundle) {
    return (
      <div className="rounded-2xl bg-[#0D261B] border border-white/[0.08] px-6 py-16 text-center space-y-3">
        <RefreshCw className="w-6 h-6 text-[#E8C15A] animate-spin mx-auto" aria-hidden="true" />
        <p className="font-display text-2xl font-bold text-[#FAF8F2]">
          Loading Draft Archive...
        </p>
        <p className="text-xs sm:text-sm text-[#9CB8A8]">
          Pulling completed Sleeper draft boards round by round.
        </p>
      </div>
    );
  }

  if (error && !bundle) {
    return (
      <div className="rounded-2xl bg-[#0D261B] border border-[#F87171]/30 px-6 py-12 text-center space-y-4">
        <p className="font-display text-2xl font-bold text-[#FAF8F2]">
          Couldn&apos;t Load Draft History
        </p>
        <p className="text-xs sm:text-sm text-[#FCA5A5] max-w-md mx-auto">{error}</p>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] rounded-lg transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Try Again
        </button>
      </div>
    );
  }

  if (!bundle || bundle.drafts.length === 0 || !activeDraft) {
    return (
      <div className="rounded-2xl bg-[#0D261B] border border-white/[0.08] px-6 py-12 text-center space-y-2">
        <p className="font-display text-2xl font-bold text-[#FAF8F2]">
          No Completed Drafts Yet
        </p>
        <p className="text-xs sm:text-sm text-[#9CB8A8]">
          Every completed Sleeper startup and May rookie draft will automatically archive here.
        </p>
      </div>
    );
  }

  const roundsList = Array.from({ length: activeDraft.rounds }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl bg-[radial-gradient(ellipse_at_top_left,_rgba(232,193,90,0.10)_0%,_rgba(13,38,27,0.98)_60%)] border border-[#D4A843]/25 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E8C15A] tracking-wide">
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            Sleeper Draft Archive
            <span className="text-[#6E927E]" aria-hidden="true">·</span>
            <span className="capitalize">{activeDraft.type}</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] leading-tight">
            {activeDraft.label}
          </h2>
          <p className="text-xs sm:text-sm text-[#C8DBD0]">
            {activeDraft.rounds} Rounds · {activeDraft.picks.length} Picks recorded from Sleeper. Future May rookie drafts add automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
          {bundle.drafts.length > 1 && (
            <select
              aria-label="Select draft"
              value={activeDraft.draftId}
              onChange={(e) => {
                setSelectedDraftId(e.target.value);
                setSelectedRound('all');
              }}
              className="px-3 py-2 rounded-lg bg-[#082016] border border-[#D4A843]/35 text-xs text-[#FAF8F2] focus:outline-none focus:border-[#E8C15A]"
            >
              {bundle.drafts.map((d) => (
                <option key={d.draftId} value={d.draftId}>
                  {d.label} ({d.rounds} Rds)
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#FAF8F2] bg-[#082016] hover:bg-[#133526] border border-white/12 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Sync
          </button>
        </div>
      </section>

      {/* Round 1 Spotlight Card Strip */}
      {roundOnePicks.length > 0 && (
        <section aria-labelledby="round-one-spotlight" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3
              id="round-one-spotlight"
              className="font-display text-2xl font-bold text-[#F3D37A] tracking-tight"
            >
              Round 1 Spotlight
            </h3>
            <span className="text-[11px] font-mono text-[#9CB8A8] tabular-nums">
              Top {roundOnePicks.length} Selections
            </span>
          </div>

          <div className="flex flex-nowrap gap-3 overflow-x-auto w-full max-w-full pb-2 snap-x snap-mandatory">
            {roundOnePicks.map((pick) => (
              <div
                key={`r1-${activeDraft.draftId}-${pick.pickNo}`}
                className="group snap-start shrink-0 w-[148px] rounded-xl bg-[radial-gradient(ellipse_at_top,_rgba(232,193,90,0.10)_0%,_rgba(11,35,24,0.98)_72%)] border border-[#D4A843]/30 hover:border-[#F4D67E] p-3.5 text-center flex flex-col items-center gap-2 transition-all duration-200 hover:-translate-y-1 shadow-[0_8px_18px_rgba(0,0,0,0.28)]"
              >
                <div className="w-full flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span className="font-bold text-[#F3D37A]">
                    {formatPickLabel(pick.round, pick.draftSlot)}
                  </span>
                  <span className={`font-bold ${POS_COLOR[pick.position] ?? 'text-[#CBD5E1]'}`}>
                    {pick.position}
                  </span>
                </div>

                <div className="group-hover:scale-105 transition-transform duration-200">
                  <PlayerAvatar pick={pick} size="lg" />
                </div>

                <div className="w-full min-w-0">
                  <p className="text-xs font-semibold text-[#FAF8F2] truncate leading-snug">
                    {pick.playerName}
                  </p>
                  <p className="text-[10px] font-mono text-[#9CB8A8] mt-0.5">
                    {pick.nflTeam}
                  </p>
                </div>

                <div className="w-full pt-2 mt-auto border-t border-white/[0.08]">
                  <p className="text-[10px] text-[#C8DBD0] truncate">
                    {pick.ownerName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filters Toolbar */}
      <section className="rounded-xl bg-[#0D261B] border border-white/[0.08] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by round"
            value={selectedRound === 'all' ? 'all' : String(selectedRound)}
            onChange={(e) =>
              setSelectedRound(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="px-3 py-1.5 rounded-lg bg-[#082016] border border-white/12 text-xs text-[#FAF8F2] focus:outline-none focus:border-[#D4A843]"
          >
            <option value="all">All Rounds ({activeDraft.rounds})</option>
            {roundsList.map((r) => (
              <option key={r} value={String(r)}>
                Round {r}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by position"
            value={selectedPosition}
            onChange={(e) => setSelectedPosition(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#082016] border border-white/12 text-xs text-[#FAF8F2] focus:outline-none focus:border-[#D4A843]"
          >
            {['ALL', 'QB', 'RB', 'WR', 'TE', 'DEF'].map((pos) => (
              <option key={pos} value={pos}>
                {pos === 'ALL' ? 'All Positions' : pos}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by manager"
            value={selectedOwner}
            onChange={(e) => setSelectedOwner(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#082016] border border-white/12 text-xs text-[#FAF8F2] focus:outline-none focus:border-[#D4A843]"
          >
            <option value="ALL">All Managers</option>
            {ownerOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-60">
            <Search
              className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search player or team..."
              aria-label="Search draft picks"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#082016] border border-white/12 text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#D4A843]"
            />
          </div>
          <span className="text-[11px] font-mono text-[#9CB8A8] whitespace-nowrap tabular-nums">
            {filteredPicks.length} picks
          </span>
        </div>
      </section>

      {/* Draft Board Table */}
      <section className="rounded-2xl bg-[#0D261B] border border-white/[0.08] overflow-hidden min-w-0 w-full max-w-full">
        <div className="overflow-x-auto w-full max-w-full max-h-[640px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[640px]">
            <thead className="sticky top-0 z-10 bg-[#0A1E15] border-b border-white/[0.08]">
              <tr className="text-[11px] text-[#94A3B8]">
                <th className="py-2.5 pl-5 pr-2 w-20">Pick</th>
                <th className="py-2.5 px-2 w-16 text-center">Overall</th>
                <th className="py-2.5 px-2">Player</th>
                <th className="py-2.5 px-2 w-16 text-center">Pos</th>
                <th className="py-2.5 px-2 w-16 text-center">NFL</th>
                <th className="py-2.5 pl-2 pr-5">Drafted By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredPicks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#9CB8A8]">
                    No picks match your current filters.
                  </td>
                </tr>
              ) : (
                filteredPicks.map((pick) => (
                  <tr
                    key={`${activeDraft.draftId}-${pick.pickNo}`}
                    className="group hover:bg-[#133526] transition-colors"
                  >
                    <td className="py-2 pl-5 pr-2 font-mono font-bold text-[#F3D37A] tabular-nums">
                      {formatPickLabel(pick.round, pick.draftSlot)}
                    </td>
                    <td className="py-2 px-2 text-center font-mono text-[#94A3B8] tabular-nums">
                      #{pick.pickNo}
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex items-center gap-2.5">
                        <div className="group-hover:scale-110 transition-transform duration-150">
                          <PlayerAvatar pick={pick} size="sm" />
                        </div>
                        <span className="font-semibold text-[#FAF8F2]">
                          {pick.playerName}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`py-2 px-2 text-center font-mono font-bold ${
                        POS_COLOR[pick.position] ?? 'text-[#CBD5E1]'
                      }`}
                    >
                      {pick.position}
                    </td>
                    <td className="py-2 px-2 text-center font-mono text-[#CBD5E1]">
                      {pick.nflTeam}
                    </td>
                    <td className="py-2 pl-2 pr-5">
                      <span className="font-medium text-[#ECF3EE]">{pick.ownerName}</span>
                      {pick.teamName !== pick.ownerName && (
                        <span className="text-[11px] text-[#94A3B8] ml-2">
                          {pick.teamName}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
