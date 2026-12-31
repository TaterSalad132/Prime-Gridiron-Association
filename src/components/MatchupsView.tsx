import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Settings2,
  X,
} from 'lucide-react';
import { buildSampleMatchups } from '../data/mockLeague';
import { fetchSleeperMatchups } from '../services/sleeper';
import type { HeadToHeadMatchup, LeagueSnapshot, LeagueTeam, SeasonHistoryRow } from '../types';
import { TeamAvatar } from './TeamAvatar';

interface MatchupsViewProps {
  snapshot: LeagueSnapshot;
  historyRows?: SeasonHistoryRow[];
  selectedWeek: number;
  onSelectWeek: (week: number) => void;
  onOpenSettings: () => void;
}

const ALL_WEEKS = Array.from({ length: 18 }, (_, i) => i + 1);

function formatRecord(team: LeagueTeam): string {
  return team.ties > 0 ? `${team.wins}-${team.losses}-${team.ties}` : `${team.wins}-${team.losses}`;
}

function getTeamPpg(team: LeagueTeam): number {
  const games = team.wins + team.losses + team.ties;
  return games > 0 ? team.pointsFor / games : 0;
}

export function MatchupsView({
  snapshot,
  historyRows,
  selectedWeek,
  onSelectWeek,
  onOpenSettings,
}: MatchupsViewProps) {
  const [matchups, setMatchups] = useState<HeadToHeadMatchup[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeMatchup, setActiveMatchup] = useState<HeadToHeadMatchup | null>(null);

  const loadWeek = async (week: number) => {
    if (!snapshot.isLive || !snapshot.leagueId) {
      setError(null);
      setLoading(false);
      setMatchups(buildSampleMatchups(week, snapshot.teams));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchSleeperMatchups(snapshot.leagueId, week, snapshot.teams);
      setMatchups(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load matchups for this week from Sleeper.'
      );
      setMatchups([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWeek(selectedWeek);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWeek, snapshot.leagueId, snapshot.isLive, snapshot.teams]);

  useEffect(() => {
    if (!activeMatchup) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveMatchup(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeMatchup]);

  const weekStats = useMemo(() => {
    const scoredPairs = matchups.filter((m) => m.teamB !== null);
    if (matchups.length === 0) return null;

    const allSides = matchups.flatMap((m) => (m.teamB ? [m.teamA, m.teamB] : [m.teamA]));
    const totalPts = allSides.reduce((sum, s) => sum + s.points, 0);
    const hasScores = totalPts > 0;
    const highSide = [...allSides].sort((a, b) => b.points - a.points)[0];

    let closest: { label: string; margin: number } | null = null;
    if (hasScores && scoredPairs.length > 0) {
      const best = [...scoredPairs].sort(
        (a, b) =>
          Math.abs(a.teamA.points - a.teamB!.points) -
          Math.abs(b.teamA.points - b.teamB!.points)
      )[0];
      closest = {
        label: `${best.teamA.team.teamName} vs. ${best.teamB!.team.teamName}`,
        margin: Math.abs(best.teamA.points - best.teamB!.points),
      };
    }

    return {
      hasScores,
      highSide,
      avgScore: allSides.length > 0 ? totalPts / allSides.length : 0,
      closest,
    };
  }, [matchups]);

  const isPlayoffWeek = selectedWeek > snapshot.regularSeasonWeeks;

  return (
    <div className="space-y-6">
      {/* Header & Week Selector */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs font-medium text-[#EBC96E] mb-1.5">
            {snapshot.season} Season
            <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
            {isPlayoffWeek ? 'Postseason' : 'Regular Season'}
            <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
            {snapshot.isLive ? 'Live Sleeper Data' : 'Sample Matchups'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-none">
            Week {selectedWeek} Matchups
          </h1>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => onSelectWeek(Math.max(1, selectedWeek - 1))}
            disabled={selectedWeek <= 1}
            aria-label="Previous week"
            className="p-2.5 rounded-lg bg-[#0D261B] border border-white/10 text-[#CBD5E1] hover:text-white hover:bg-[#133526] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <label htmlFor="week-selector" className="sr-only">
            Select NFL week
          </label>
          <select
            id="week-selector"
            value={selectedWeek}
            onChange={(e) => onSelectWeek(Number(e.target.value))}
            className="px-4 py-2.5 rounded-lg bg-[#0D261B] border border-white/12 text-white text-sm font-medium focus:outline-none focus:border-[#D4A843] cursor-pointer min-w-[148px]"
          >
            {ALL_WEEKS.map((week) => (
              <option key={week} value={week} className="bg-[#0D261B] text-white">
                Week {week} {week === snapshot.currentWeek ? '(Current)' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onSelectWeek(Math.min(18, selectedWeek + 1))}
            disabled={selectedWeek >= 18}
            aria-label="Next week"
            className="p-2.5 rounded-lg bg-[#0D261B] border border-white/10 text-[#CBD5E1] hover:text-white hover:bg-[#133526] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {snapshot.isLive && (
            <button
              type="button"
              onClick={() => loadWeek(selectedWeek)}
              disabled={loading}
              aria-label="Refresh matchups"
              className="p-2.5 rounded-lg bg-[#0D261B] border border-white/10 text-[#CBD5E1] hover:text-white hover:bg-[#133526] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </section>

      {/* Week Summary Strip */}
      {weekStats && weekStats.hasScores && !loading && (
        <section className="grid grid-cols-1 sm:grid-cols-3 rounded-xl bg-[#0D261B] border border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
          <div className="px-5 py-4">
            <p className="text-xs text-[#94A3B8]">High Score</p>
            <p className="font-display text-2xl font-bold text-[#EBC96E] mt-0.5 truncate">
              {weekStats.highSide.team.teamName}
            </p>
            <p className="text-xs font-mono tabular-nums text-[#CBD5E1] mt-0.5">
              {weekStats.highSide.points.toFixed(2)} pts
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-[#94A3B8]">Closest Finish</p>
            <p className="text-sm font-semibold text-white mt-1 truncate">
              {weekStats.closest ? weekStats.closest.label : '—'}
            </p>
            <p className="text-xs font-mono tabular-nums text-[#34D399] mt-1">
              {weekStats.closest ? `Margin: ${weekStats.closest.margin.toFixed(2)} pts` : 'Pending kickoff'}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-[#94A3B8]">Week Average</p>
            <p className="font-display text-2xl font-bold text-white mt-0.5 font-mono tabular-nums">
              {weekStats.avgScore.toFixed(2)}
            </p>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Points per active roster
            </p>
          </div>
        </section>
      )}

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 text-sm text-[#FCA5A5]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadWeek(selectedWeek)}
            className="px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/15 rounded-md transition-colors self-start sm:self-auto cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Matchup Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#0D261B] border border-white/[0.08] p-5 space-y-4 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-20 bg-white/10 rounded" />
                <div className="h-3 w-14 bg-white/10 rounded" />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white/10" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-32 bg-white/10 rounded" />
                    <div className="h-3 w-20 bg-white/5 rounded" />
                  </div>
                </div>
                <div className="h-6 w-16 bg-white/10 rounded" />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white/10" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-28 bg-white/10 rounded" />
                    <div className="h-3 w-20 bg-white/5 rounded" />
                  </div>
                </div>
                <div className="h-6 w-16 bg-white/10 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : matchups.length === 0 ? (
        <div className="rounded-xl bg-[#0D261B] border border-white/[0.08] px-6 py-14 text-center">
          <p className="font-display text-2xl font-bold text-white">
            No Matchups Scheduled for Week {selectedWeek}
          </p>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-md mx-auto">
            This week may fall outside your league&apos;s regular season or playoff schedule. Try another week from the dropdown above.
          </p>
          {!snapshot.isLive && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] rounded-lg transition-colors cursor-pointer"
            >
              <Settings2 className="w-4 h-4" />
              Connect Sleeper ID
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {matchups.map((matchup) => {
            const { teamA, teamB } = matchup;
            const totalScore = teamA.points + (teamB?.points ?? 0);
            const shareA = totalScore > 0 ? Math.round((teamA.points / totalScore) * 100) : 50;
            const hasScore = totalScore > 0;
            const aWinning = teamB !== null && hasScore && teamA.points > teamB.points;
            const bWinning = teamB !== null && hasScore && teamB.points > teamA.points;
            const margin = teamB ? Math.abs(teamA.points - teamB.points) : 0;

            return (
              <button
                key={`${matchup.week}-${matchup.matchupId}-${teamA.rosterId}`}
                type="button"
                onClick={() => setActiveMatchup(matchup)}
                className="text-left rounded-xl bg-[#0D261B] hover:bg-[#133526] border border-white/[0.08] hover:border-[#D4A843]/35 p-5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A843]"
              >
                <div className="flex items-center justify-between text-xs text-[#94A3B8] mb-4">
                  <span>
                    {teamB ? `Matchup ${matchup.matchupId}` : 'Playoff Bye Week'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {!teamB
                      ? 'Bye'
                      : hasScore
                        ? margin === 0
                          ? 'Tie'
                          : `Margin ${margin.toFixed(2)}`
                        : 'Scheduled'}
                  </span>
                </div>

                {/* Team A Row */}
                <div className="flex items-center justify-between gap-3 py-1.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamAvatar
                      name={teamA.team.teamName}
                      avatarUrl={teamA.team.avatarUrl}
                      historyRows={historyRows}
                      size="md"
                      accent={aWinning ? 'emerald' : 'default'}
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-[15px] font-semibold truncate ${
                          bWinning ? 'text-[#94A3B8]' : 'text-white'
                        }`}
                      >
                        {teamA.team.teamName}
                      </p>
                      <p className="text-xs text-[#94A3B8] truncate">
                        {teamA.team.ownerName}
                        <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatRecord(teamA.team)}</span>
                        {aWinning && (
                          <>
                            <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
                            <span className="text-[#34D399] font-medium">Win</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`font-mono text-2xl font-bold tabular-nums shrink-0 ${
                      aWinning ? 'text-[#34D399]' : bWinning ? 'text-[#64748B]' : 'text-white'
                    }`}
                  >
                    {teamA.points.toFixed(2)}
                  </p>
                </div>

                {/* Team B Row */}
                {teamB ? (
                  <div className="flex items-center justify-between gap-3 py-1.5 mt-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <TeamAvatar
                        name={teamB.team.teamName}
                        avatarUrl={teamB.team.avatarUrl}
                        historyRows={historyRows}
                        size="md"
                        accent={bWinning ? 'emerald' : 'default'}
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-[15px] font-semibold truncate ${
                            aWinning ? 'text-[#94A3B8]' : 'text-white'
                          }`}
                        >
                          {teamB.team.teamName}
                        </p>
                        <p className="text-xs text-[#94A3B8] truncate">
                          {teamB.team.ownerName}
                          <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{formatRecord(teamB.team)}</span>
                          {bWinning && (
                            <>
                              <span className="mx-1.5 text-[#475569]" aria-hidden="true">·</span>
                              <span className="text-[#34D399] font-medium">Win</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <p
                      className={`font-mono text-2xl font-bold tabular-nums shrink-0 ${
                        bWinning ? 'text-[#34D399]' : aWinning ? 'text-[#64748B]' : 'text-white'
                      }`}
                    >
                      {teamB.points.toFixed(2)}
                    </p>
                  </div>
                ) : (
                  <div className="py-3 mt-1 text-xs text-[#94A3B8] border-t border-white/[0.06]">
                    No opponent scheduled — automatic advancement week.
                  </div>
                )}

                {/* Head-to-head Share Bar */}
                {teamB && (
                  <div className="mt-4 pt-3 border-t border-white/[0.06]">
                    <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden flex">
                      <div
                        className={`h-full transition-all duration-300 ${
                          aWinning ? 'bg-[#10B981]' : bWinning ? 'bg-[#475569]' : 'bg-[#D4A843]'
                        }`}
                        style={{ width: `${shareA}%` }}
                      />
                      <div
                        className={`h-full transition-all duration-300 ${
                          bWinning ? 'bg-[#10B981]' : aWinning ? 'bg-[#475569]' : 'bg-[#D4A843]/60'
                        }`}
                        style={{ width: `${100 - shareA}%` }}
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Matchup Comparison Modal */}
      {activeMatchup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="matchup-detail-title"
          onClick={() => setActiveMatchup(null)}
        >
          <div
            className="w-full max-w-xl rounded-xl bg-[#0D261B] border border-white/10 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
              <div>
                <p className="text-xs text-[#EBC96E] font-medium">
                  Week {activeMatchup.week} Comparison
                </p>
                <h2
                  id="matchup-detail-title"
                  className="font-display text-2xl font-bold text-white"
                >
                  {activeMatchup.teamB ? 'Head-to-Head Breakdown' : 'Bye Week Summary'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveMatchup(null)}
                aria-label="Close matchup breakdown"
                className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
                <div className="flex flex-col items-center gap-2 min-w-0">
                  <TeamAvatar
                    name={activeMatchup.teamA.team.teamName}
                    avatarUrl={activeMatchup.teamA.team.avatarUrl}
                    historyRows={historyRows}
                    size="lg"
                    accent="gold"
                  />
                  <p className="text-sm font-semibold text-white truncate max-w-full">
                    {activeMatchup.teamA.team.teamName}
                  </p>
                  <p className="text-xs text-[#94A3B8] truncate max-w-full">
                    {activeMatchup.teamA.team.ownerName}
                  </p>
                  <p className="font-mono text-3xl font-bold text-white tabular-nums mt-1">
                    {activeMatchup.teamA.points.toFixed(2)}
                  </p>
                </div>

                <span className="font-display text-xl font-bold text-[#64748B]">
                  {activeMatchup.teamB ? 'VS' : 'BYE'}
                </span>

                {activeMatchup.teamB ? (
                  <div className="flex flex-col items-center gap-2 min-w-0">
                    <TeamAvatar
                      name={activeMatchup.teamB.team.teamName}
                      avatarUrl={activeMatchup.teamB.team.avatarUrl}
                      historyRows={historyRows}
                      size="lg"
                      accent="emerald"
                    />
                    <p className="text-sm font-semibold text-white truncate max-w-full">
                      {activeMatchup.teamB.team.teamName}
                    </p>
                    <p className="text-xs text-[#94A3B8] truncate max-w-full">
                      {activeMatchup.teamB.team.ownerName}
                    </p>
                    <p className="font-mono text-3xl font-bold text-white tabular-nums mt-1">
                      {activeMatchup.teamB.points.toFixed(2)}
                    </p>
                  </div>
                ) : (
                  <div className="text-xs text-[#94A3B8] px-2">
                    Rest Week
                  </div>
                )}
              </div>

              {activeMatchup.teamB && (
                <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.08] text-sm">
                  {[
                    {
                      label: 'Season Record',
                      a: formatRecord(activeMatchup.teamA.team),
                      b: formatRecord(activeMatchup.teamB.team),
                    },
                    {
                      label: 'Playoff Seed',
                      a: `#${activeMatchup.teamA.team.playoffSeed}`,
                      b: `#${activeMatchup.teamB.team.playoffSeed}`,
                    },
                    {
                      label: 'Season Points For',
                      a: activeMatchup.teamA.team.pointsFor.toFixed(2),
                      b: activeMatchup.teamB.team.pointsFor.toFixed(2),
                    },
                    {
                      label: 'Season Points Against',
                      a: activeMatchup.teamA.team.pointsAgainst.toFixed(2),
                      b: activeMatchup.teamB.team.pointsAgainst.toFixed(2),
                    },
                    {
                      label: 'Avg Points / Game',
                      a: getTeamPpg(activeMatchup.teamA.team).toFixed(2),
                      b: getTeamPpg(activeMatchup.teamB.team).toFixed(2),
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5"
                    >
                      <span className="font-mono tabular-nums text-white text-left">
                        {row.a}
                      </span>
                      <span className="text-xs text-[#94A3B8] text-center">
                        {row.label}
                      </span>
                      <span className="font-mono tabular-nums text-white text-right">
                        {row.b}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveMatchup(null)}
                  className="px-4 py-2 text-sm font-medium text-[#ECF3EE] bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
