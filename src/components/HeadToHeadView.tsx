import { useMemo, useState } from 'react';
import { RefreshCw, Swords } from 'lucide-react';
import type { SleeperHeadToHeadOwner, SleeperHistoryBundle } from '../types';

interface HeadToHeadViewProps {
  bundle: SleeperHistoryBundle | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function winPct(wins: number, losses: number, ties: number): string {
  const gp = wins + losses + ties;
  if (gp === 0) return '—';
  return `${(((wins + ties * 0.5) / gp) * 100).toFixed(1)}%`;
}

function OpponentRows({
  selectedOwner,
  opponents,
}: {
  selectedOwner: SleeperHeadToHeadOwner;
  opponents: SleeperHeadToHeadOwner[];
}) {
  return (
    <>
      {opponents.map((opp) => {
        const cell = selectedOwner.versus[opp.ownerId];
        const leading = cell && cell.wins > cell.losses;
        const trailing = cell && cell.losses > cell.wins;
        return (
          <tr key={opp.ownerId} className="hover:bg-[#133526] transition-colors">
            <td className="py-2.5 pl-5 pr-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#FAF8F2]">{opp.name}</span>
                {!opp.isActive && (
                  <span className="text-[10px] font-medium text-[#94A3B8]">
                    Former
                  </span>
                )}
              </div>
              <span className="block text-[11px] text-[#94A3B8] truncate">
                {opp.teamName}
              </span>
            </td>
            <td
              className={`py-2.5 px-2 text-center font-mono tabular-nums font-bold ${
                leading
                  ? 'text-[#4ADE80]'
                  : trailing
                    ? 'text-[#FCA5A5]'
                    : 'text-[#CBD5E1]'
              }`}
            >
              {cell
                ? `${cell.wins}–${cell.losses}${cell.ties ? `–${cell.ties}` : ''}`
                : '0–0'}
            </td>
            <td className="py-2.5 px-2 text-center font-mono tabular-nums">
              {cell ? (
                <span
                  className={
                    cell.streak.startsWith('W')
                      ? 'text-[#4ADE80]'
                      : cell.streak.startsWith('L')
                        ? 'text-[#FCA5A5]'
                        : 'text-[#CBD5E1]'
                  }
                >
                  {cell.streak}
                </span>
              ) : (
                '—'
              )}
            </td>
            <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#ECF3EE]">
              {cell ? cell.pointsFor.toFixed(2) : '—'}
            </td>
            <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#94A3B8]">
              {cell ? cell.pointsAgainst.toFixed(2) : '—'}
            </td>
            <td className="py-2.5 pl-2 pr-5 text-right font-mono tabular-nums text-[#CBD5E1] whitespace-nowrap">
              {cell?.lastScore ? (
                <>
                  <span
                    className={
                      cell.lastResult === 'W'
                        ? 'text-[#4ADE80] font-semibold mr-1.5'
                        : cell.lastResult === 'L'
                          ? 'text-[#FCA5A5] font-semibold mr-1.5'
                          : 'mr-1.5'
                    }
                  >
                    {cell.lastResult}
                  </span>
                  {cell.lastScore}
                </>
              ) : (
                '—'
              )}
            </td>
          </tr>
        );
      })}
    </>
  );
}

export function HeadToHeadView({
  bundle,
  loading,
  error,
  onRefresh,
}: HeadToHeadViewProps) {
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [showFormer, setShowFormer] = useState(true);

  const activeOwners = useMemo(
    () => (bundle ? bundle.owners.filter((o) => o.isActive) : []),
    [bundle]
  );

  const selectedOwner = useMemo(() => {
    if (activeOwners.length === 0) return null;
    if (selectedOwnerId) {
      return activeOwners.find((o) => o.ownerId === selectedOwnerId) ?? activeOwners[0];
    }
    return activeOwners[0];
  }, [activeOwners, selectedOwnerId]);

  const activeOpponents = useMemo(
    () =>
      selectedOwner
        ? activeOwners.filter((o) => o.ownerId !== selectedOwner.ownerId)
        : [],
    [activeOwners, selectedOwner]
  );

  const formerOpponentsPlayed = useMemo(() => {
    if (!bundle || !selectedOwner) return [];
    return bundle.owners
      .filter((o) => !o.isActive && Boolean(selectedOwner.versus[o.ownerId]))
      .sort((a, b) => {
        const gpA =
          (selectedOwner.versus[a.ownerId]?.wins ?? 0) +
          (selectedOwner.versus[a.ownerId]?.losses ?? 0) +
          (selectedOwner.versus[a.ownerId]?.ties ?? 0);
        const gpB =
          (selectedOwner.versus[b.ownerId]?.wins ?? 0) +
          (selectedOwner.versus[b.ownerId]?.losses ?? 0) +
          (selectedOwner.versus[b.ownerId]?.ties ?? 0);
        if (gpB !== gpA) return gpB - gpA;
        return a.name.localeCompare(b.name);
      });
  }, [bundle, selectedOwner]);

  const seasonRange = useMemo(() => {
    if (!bundle || bundle.seasons.length === 0) return 'Sleeper Era';
    const minYr = Math.min(...bundle.seasons);
    const maxYr = Math.max(...bundle.seasons);
    return minYr === maxYr ? `${minYr} Season` : `${minYr}–${maxYr}`;
  }, [bundle]);

  if (loading && !bundle) {
    return (
      <div className="rounded-2xl bg-[#0D261B] border border-white/[0.08] px-6 py-16 text-center space-y-3">
        <RefreshCw className="w-6 h-6 text-[#E8C15A] animate-spin mx-auto" aria-hidden="true" />
        <p className="font-display text-2xl font-bold text-[#FAF8F2]">
          Loading Head-to-Head Matrix...
        </p>
        <p className="text-xs sm:text-sm text-[#9CB8A8]">
          Pulling 2024–2026 matchups across both PGA Sleeper leagues.
        </p>
      </div>
    );
  }

  if (error && !bundle) {
    return (
      <div className="rounded-2xl bg-[#0D261B] border border-[#F87171]/30 px-6 py-12 text-center space-y-4">
        <p className="font-display text-2xl font-bold text-[#FAF8F2]">
          Couldn&apos;t Load Sleeper Matchups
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

  if (!bundle || activeOwners.length === 0) {
    return (
      <div className="rounded-2xl bg-[#0D261B] border border-white/[0.08] px-6 py-12 text-center space-y-2">
        <p className="font-display text-2xl font-bold text-[#FAF8F2]">
          No Sleeper Matchups Yet
        </p>
        <p className="text-xs sm:text-sm text-[#9CB8A8]">
          Once regular-season or playoff games are scored on Sleeper, active head-to-head records and streaks will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Summary */}
      <section className="rounded-2xl bg-[radial-gradient(ellipse_at_top_left,_rgba(232,193,90,0.10)_0%,_rgba(13,38,27,0.98)_60%)] border border-[#D4A843]/25 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E8C15A] tracking-wide">
            <Swords className="w-4 h-4" aria-hidden="true" />
            Sleeper Archive · {seasonRange}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] leading-tight">
            Active Manager Head-to-Head
          </h2>
          <p className="text-xs sm:text-sm text-[#C8DBD0]">
            Showing only the <span className="font-semibold text-[#FAF8F2]">{activeOwners.length} active managers</span> across{' '}
            <span className="font-mono text-[#FAF8F2] tabular-nums">{bundle.gamesCount}</span>{' '}
            Sleeper games involving an active owner. Earlier ESPN seasons aren&apos;t included; future Sleeper years add automatically.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#FAF8F2] bg-[#082016] hover:bg-[#133526] border border-white/12 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Sync Sleeper
        </button>
      </section>

      {/* Active Manager Spotlight Selector */}
      {selectedOwner && (
        <section className="rounded-2xl bg-[#0D261B] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 bg-[#0A1E15] border-b border-white/[0.08] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#9CB8A8]">
                Select an active manager to inspect their matchups (active &amp; former opponents)
              </p>
              <span className="text-xs font-mono text-[#F3D37A] tabular-nums">
                {selectedOwner.totalWins}–{selectedOwner.totalLosses}
                {selectedOwner.totalTies ? `–${selectedOwner.totalTies}` : ''} ({winPct(selectedOwner.totalWins, selectedOwner.totalLosses, selectedOwner.totalTies)})
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeOwners.map((owner) => {
                const active = owner.ownerId === selectedOwner.ownerId;
                return (
                  <button
                    key={owner.ownerId}
                    type="button"
                    onClick={() => setSelectedOwnerId(owner.ownerId)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#17402E] border-[#D4A843]/55 text-[#F3D37A]'
                        : 'bg-[#082016] border-white/[0.08] text-[#C8DBD0] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {shortName(owner.name)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto w-full max-w-full">
            <table className="w-full text-left border-collapse text-xs min-w-[600px]">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-[#94A3B8]">
                  <th className="py-2.5 pl-5 pr-2">Opponent</th>
                  <th className="py-2.5 px-2 text-center">Series W–L</th>
                  <th className="py-2.5 px-2 text-center">Streak</th>
                  <th className="py-2.5 px-2 text-right">PF</th>
                  <th className="py-2.5 px-2 text-right">PA</th>
                  <th className="py-2.5 pl-2 pr-5 text-right">Last Meeting</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                <OpponentRows selectedOwner={selectedOwner} opponents={activeOpponents} />

                {formerOpponentsPlayed.length > 0 && (
                  <>
                    <tr className="bg-[#0A1E15]/80">
                      <td colSpan={6} className="px-5 py-2">
                        <button
                          type="button"
                          onClick={() => setShowFormer((prev) => !prev)}
                          className="text-[11px] font-semibold text-[#E8C15A] hover:text-[#FAF8F2] transition-colors cursor-pointer"
                        >
                          {showFormer ? 'Hide' : 'Show'} Former / Inactive Opponents Played ({formerOpponentsPlayed.length})
                        </button>
                      </td>
                    </tr>
                    {showFormer && (
                      <OpponentRows
                        selectedOwner={selectedOwner}
                        opponents={formerOpponentsPlayed}
                      />
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Clean 10x10 Active vs. Active Matrix */}
      <section className="rounded-2xl bg-[#0D261B] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0A1E15] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#FAF8F2]">
              Active vs. Active Matrix (Read Row vs. Column)
            </h3>
            <p className="text-[11px] text-[#9CB8A8] mt-0.5">
              Green = winning series · Red = trailing · Slate = even · Inactive vs. inactive excluded
            </p>
          </div>
        </div>

        <div className="overflow-x-auto w-full max-w-full">
          <table className="w-full border-collapse text-[11px] min-w-[780px]">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#0A1E15] text-[#94A3B8]">
                <th className="py-2.5 pl-4 pr-2 text-left sticky left-0 bg-[#0A1E15] z-10 min-w-[130px] border-r border-white/[0.06]">
                  Active Manager
                </th>
                {activeOwners.map((opp) => (
                  <th
                    key={opp.ownerId}
                    className="py-2.5 px-1.5 text-center font-medium whitespace-nowrap"
                    title={`${opp.name} (${opp.teamName})`}
                  >
                    {shortName(opp.name)}
                  </th>
                ))}
                <th className="py-2.5 pl-2 pr-4 text-right border-l border-white/[0.06]">
                  All H2H
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {activeOwners.map((rowOwner) => (
                <tr key={rowOwner.ownerId} className="hover:bg-[#133526]/60 transition-colors">
                  <td className="py-2 pl-4 pr-2 font-semibold text-[#FAF8F2] whitespace-nowrap sticky left-0 bg-[#0D261B] z-10 border-r border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => setSelectedOwnerId(rowOwner.ownerId)}
                      className={`hover:text-[#F3D37A] transition-colors cursor-pointer text-left ${
                        selectedOwner?.ownerId === rowOwner.ownerId ? 'text-[#F3D37A]' : ''
                      }`}
                    >
                      {shortName(rowOwner.name)}
                    </button>
                  </td>
                  {activeOwners.map((colOwner) => {
                    if (rowOwner.ownerId === colOwner.ownerId) {
                      return (
                        <td
                          key={colOwner.ownerId}
                          className="py-2 px-1.5 text-center bg-white/[0.03] text-[#334155] font-mono"
                        >
                          —
                        </td>
                      );
                    }
                    const cell = rowOwner.versus[colOwner.ownerId];
                    if (!cell) {
                      return (
                        <td
                          key={colOwner.ownerId}
                          className="py-2 px-1.5 text-center text-[#475569] font-mono"
                        >
                          0–0
                        </td>
                      );
                    }
                    const toneClass =
                      cell.wins > cell.losses
                        ? 'bg-[#10B981]/15 text-[#4ADE80]'
                        : cell.losses > cell.wins
                          ? 'bg-[#EF4444]/12 text-[#FCA5A5]'
                          : 'bg-white/[0.04] text-[#CBD5E1]';
                    return (
                      <td
                        key={colOwner.ownerId}
                        title={`${rowOwner.name} vs ${colOwner.name}: ${cell.wins}-${cell.losses}${cell.ties ? `-${cell.ties}` : ''} · PF ${cell.pointsFor.toFixed(2)} · Streak ${cell.streak}`}
                        className={`py-2 px-1.5 text-center font-mono tabular-nums font-semibold whitespace-nowrap ${toneClass}`}
                      >
                        {cell.wins}–{cell.losses}
                      </td>
                    );
                  })}
                  <td
                    title="Total 2024–present Sleeper record vs. active and former opponents"
                    className="py-2 pl-2 pr-4 text-right font-mono tabular-nums font-bold text-[#F3D37A] whitespace-nowrap border-l border-white/[0.06]"
                  >
                    {rowOwner.totalWins}–{rowOwner.totalLosses}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
