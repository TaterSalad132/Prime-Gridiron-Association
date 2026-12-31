import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  RefreshCw,
} from 'lucide-react';
import { CHAD_BLITZ_PORTRAIT } from '../data/chadBlitz';
import { PRESIDENTS_CUP_IMAGE } from '../data/mockLeague';
import {
  findActiveManagerByIdOrName,
  type ActiveManagerProfile,
} from '../data/managers';
import { calculateWinPct } from '../services/sleeper';
import type { BanterPost, LeagueSnapshot, LeagueTeam, SeasonHistoryRow } from '../types';
import { TeamAvatar } from './TeamAvatar';

interface StandingsViewProps {
  snapshot: LeagueSnapshot;
  historyRows?: SeasonHistoryRow[];
  loading: boolean;
  error: string | null;
  latestPost?: BanterPost;
  onRefresh: () => void;
  onOpenSettings: () => void;
  onViewMatchups: () => void;
  onViewHistory: () => void;
  onViewBanter: () => void;
  onOpenArticle: (postId: string) => void;
  onOpenManager: (manager: ActiveManagerProfile) => void;
}

type SortKey = 'rank' | 'winPct' | 'pf' | 'pa' | 'diff';
type SortDir = 'asc' | 'desc';

export function StandingsView({
  snapshot,
  historyRows,
  loading,
  error,
  latestPost,
  onRefresh,
  onOpenSettings,
  onViewMatchups,
  onViewHistory,
  onViewBanter,
  onOpenArticle,
  onOpenManager,
}: StandingsViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [trophyImgFailed, setTrophyImgFailed] = useState(false);
  const [chadImgFailed, setChadImgFailed] = useState(false);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'rank' || key === 'pa' ? 'asc' : 'desc');
    }
  };

  const sortedTeams = useMemo(() => {
    const list = [...snapshot.teams];
    list.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'rank':
          cmp = a.playoffSeed - b.playoffSeed;
          break;
        case 'winPct':
          cmp = calculateWinPct(a) - calculateWinPct(b);
          if (Math.abs(cmp) < 0.0001) cmp = a.pointsFor - b.pointsFor;
          break;
        case 'pf':
          cmp = a.pointsFor - b.pointsFor;
          break;
        case 'pa':
          cmp = a.pointsAgainst - b.pointsAgainst;
          break;
        case 'diff':
          cmp = a.pointsFor - a.pointsAgainst - (b.pointsFor - b.pointsAgainst);
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [snapshot.teams, sortKey, sortDir]);

  const stats = useMemo(() => {
    const teams = snapshot.teams;
    if (teams.length === 0) {
      return null;
    }
    const leader = teams[0];
    const highScorer = [...teams].sort((a, b) => b.pointsFor - a.pointsFor)[0];
    const totalGames = teams.reduce((sum, t) => sum + t.wins + t.losses + t.ties, 0);
    const totalPts = teams.reduce((sum, t) => sum + t.pointsFor, 0);
    const avgPpg = totalGames > 0 ? totalPts / totalGames : 0;
    const cutoffTeam = teams[Math.min(snapshot.playoffTeams - 1, teams.length - 1)];

    return { leader, highScorer, avgPpg, cutoffTeam };
  }, [snapshot.teams, snapshot.playoffTeams]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-[#475569]" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#EBC96E]" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#EBC96E]" aria-hidden="true" />
    );
  };

  const formatRecord = (team: LeagueTeam) =>
    team.ties > 0 ? `${team.wins}-${team.losses}-${team.ties}` : `${team.wins}-${team.losses}`;

  const getStatusLabel = (team: LeagueTeam) => {
    if (team.stillPlaying) return { text: '1 Wk Left', className: 'text-[#60A5FA]' };
    if (team.playoffSeed === 1) return { text: 'Top Seed', className: 'text-[#EBC96E]' };
    if (team.playoffSeed <= snapshot.playoffTeams) {
      return { text: 'Playoffs', className: 'text-[#34D399]' };
    }
    return { text: 'Season Complete', className: 'text-[#94A3B8]' };
  };

  return (
    <div className="space-y-6">
      {/* Compact Standings Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D4A843]/20 pb-5">
        <div>
          <p className="text-xs font-medium text-[#E8C15A] tracking-wide mb-1.5">
            {snapshot.season} Season
            <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
            Week {snapshot.currentWeek}
            <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
            {snapshot.totalRosters} Teams
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#FAF8F2] leading-[1.02]">
            {snapshot.isLive ? `${snapshot.leagueName} Standings` : 'League Standings'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {snapshot.isLive && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#ECF3EE] bg-[#0E2F21] hover:bg-[#14402D] border border-white/12 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
          <button
            type="button"
            onClick={onViewMatchups}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Week {snapshot.currentWeek} Matchups
          </button>
        </div>
      </section>

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 text-sm text-[#FCA5A5]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/15 rounded-md transition-colors cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-3 py-1.5 text-xs font-medium text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] rounded-md transition-colors cursor-pointer"
            >
              Settings
            </button>
          </div>
        </div>
      )}

      {/* 4-Column Season Snapshot Strip */}
      {stats && (
        <section
          aria-label="Season snapshot"
          className="grid grid-cols-2 lg:grid-cols-4 rounded-xl bg-[#0D261B] border border-white/[0.08] divide-y lg:divide-y-0 divide-x divide-white/[0.06] overflow-hidden"
        >
          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#94A3B8] font-medium">Season Leader</p>
            <p className="font-display text-2xl font-bold text-[#EBC96E] mt-1 truncate">
              {stats.leader.teamName}
            </p>
            <p className="text-xs text-[#94A3B8] mt-1 font-mono tabular-nums">
              {formatRecord(stats.leader)} · {stats.leader.pointsFor.toFixed(2)} PF
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#94A3B8] font-medium">Points Leader</p>
            <p className="font-display text-2xl font-bold text-white mt-1 truncate">
              {stats.highScorer.teamName}
            </p>
            <p className="text-xs text-[#34D399] mt-1 font-mono tabular-nums">
              {stats.highScorer.pointsFor.toFixed(2)} PF
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#94A3B8] font-medium">League Avg PPG</p>
            <p className="font-display text-2xl font-bold text-white mt-1 font-mono tabular-nums">
              {stats.avgPpg.toFixed(2)}
            </p>
            <p className="text-xs text-[#94A3B8] mt-1">
              Points per team game
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs text-[#94A3B8] font-medium">
              {snapshot.isLive ? `Playoff Cutoff (#${snapshot.playoffTeams})` : 'Championship Stage'}
            </p>
            <p className="font-display text-2xl font-bold text-white mt-1 truncate">
              {snapshot.isLive ? stats.cutoffTeam.teamName : 'Green Jacket XIII'}
            </p>
            <p className="text-xs text-[#94A3B8] mt-1 font-mono tabular-nums">
              {snapshot.isLive
                ? `${formatRecord(stats.cutoffTeam)} · ${stats.cutoffTeam.pointsFor.toFixed(2)} PF`
                : 'Presidents Cup Final'}
            </p>
          </div>
        </section>
      )}

      {/* Standings Table */}
      <section className="rounded-xl bg-[#0D261B] border border-white/[0.08] overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              {snapshot.season} Standings
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Click any column header to sort by rank, win percentage, PF, PA, or point differential.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
            <span><span className="text-[#60A5FA] font-medium">1 Wk Left</span> Active</span>
            <span><span className="text-[#34D399] font-medium">Playoffs</span> Top {snapshot.playoffTeams}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#0A1E15] text-xs font-medium text-[#94A3B8]">
                <th className="py-3 pl-4 sm:pl-6 pr-3 w-16">
                  <button
                    type="button"
                    onClick={() => toggleSort('rank')}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
                  >
                    Rank {renderSortIcon('rank')}
                  </button>
                </th>
                <th className="py-3 px-3">Team / Owner</th>
                <th className="py-3 px-3 text-right">W-L-T</th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('winPct')}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors ml-auto cursor-pointer"
                  >
                    Win % {renderSortIcon('winPct')}
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('pf')}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors ml-auto cursor-pointer"
                  >
                    PF {renderSortIcon('pf')}
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('pa')}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors ml-auto cursor-pointer"
                  >
                    PA {renderSortIcon('pa')}
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('diff')}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors ml-auto cursor-pointer"
                  >
                    Diff {renderSortIcon('diff')}
                  </button>
                </th>
                <th className="py-3 px-3 text-right">Streak</th>
                <th className="py-3 pl-3 pr-4 sm:pr-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loading
                ? Array.from({ length: 8 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-3.5 pl-4 sm:pl-6 pr-3">
                        <div className="h-4 w-6 bg-white/10 rounded" />
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-white/10" />
                          <div className="space-y-1.5">
                            <div className="h-3.5 w-32 bg-white/10 rounded" />
                            <div className="h-2.5 w-20 bg-white/5 rounded" />
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3"><div className="h-3.5 w-10 bg-white/10 rounded ml-auto" /></td>
                      <td className="py-3.5 px-3"><div className="h-3.5 w-12 bg-white/10 rounded ml-auto" /></td>
                      <td className="py-3.5 px-3"><div className="h-3.5 w-16 bg-white/10 rounded ml-auto" /></td>
                      <td className="py-3.5 px-3"><div className="h-3.5 w-16 bg-white/10 rounded ml-auto" /></td>
                      <td className="py-3.5 px-3"><div className="h-3.5 w-14 bg-white/10 rounded ml-auto" /></td>
                      <td className="py-3.5 px-3"><div className="h-3.5 w-8 bg-white/10 rounded ml-auto" /></td>
                      <td className="py-3.5 pl-3 pr-4 sm:pr-6"><div className="h-3.5 w-14 bg-white/10 rounded ml-auto" /></td>
                    </tr>
                  ))
                : sortedTeams.map((team, index) => {
                    const winPct = calculateWinPct(team);
                    const diff = team.pointsFor - team.pointsAgainst;
                    const status = getStatusLabel(team);
                    const isPlayoffDivider =
                      sortKey === 'rank' &&
                      sortDir === 'asc' &&
                      team.playoffSeed === snapshot.playoffTeams &&
                      index < sortedTeams.length - 1;

                    return (
                      <tr
                        key={team.rosterId}
                        className={`hover:bg-[#133526] transition-colors ${
                          isPlayoffDivider ? 'border-b-2 border-b-[#10B981]/35' : ''
                        }`}
                      >
                        <td className="py-3.5 pl-4 sm:pl-6 pr-3 font-mono text-sm font-semibold tabular-nums">
                          <span
                            className={
                              team.playoffSeed === 1
                                ? 'text-[#EBC96E]'
                                : team.playoffSeed <= snapshot.playoffTeams
                                  ? 'text-[#34D399]'
                                  : 'text-[#94A3B8]'
                            }
                          >
                            {team.playoffSeed}
                          </span>
                        </td>

                        <td className="py-3.5 px-3">
                          {(() => {
                            const matched =
                              findActiveManagerByIdOrName(team.ownerId) ||
                              findActiveManagerByIdOrName(team.teamName) ||
                              findActiveManagerByIdOrName(team.ownerName);
                            const inner = (
                              <div className="flex items-center gap-3 min-w-0 text-left">
                                <TeamAvatar
                                  name={team.teamName}
                                  avatarUrl={team.avatarUrl}
                                  historyRows={historyRows}
                                  size="sm"
                                  accent={
                                    team.playoffSeed === 1
                                      ? 'gold'
                                      : team.playoffSeed <= snapshot.playoffTeams
                                        ? 'emerald'
                                        : 'default'
                                  }
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-white group-hover:text-[#F3D37A] transition-colors truncate max-w-[240px]">
                                    {team.teamName}
                                  </p>
                                  <p className="text-xs text-[#94A3B8] truncate max-w-[240px]">
                                    {team.ownerName}
                                  </p>
                                </div>
                              </div>
                            );
                            return matched ? (
                              <button
                                type="button"
                                onClick={() => onOpenManager(matched)}
                                className="group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A843] rounded-lg"
                                aria-label={`Open profile for ${matched.teamName}`}
                              >
                                {inner}
                              </button>
                            ) : (
                              inner
                            );
                          })()}
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono text-sm font-semibold text-white tabular-nums whitespace-nowrap">
                          {formatRecord(team)}
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono text-sm text-[#CBD5E1] tabular-nums whitespace-nowrap">
                          {winPct.toFixed(3).replace(/^0/, '')}
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono text-sm font-medium text-[#ECF3EE] tabular-nums whitespace-nowrap">
                          {team.pointsFor.toFixed(2)}
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono text-sm text-[#94A3B8] tabular-nums whitespace-nowrap">
                          {team.pointsAgainst.toFixed(2)}
                        </td>

                        <td
                          className={`py-3.5 px-3 text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap ${
                            diff >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                          }`}
                        >
                          {diff >= 0 ? '+' : ''}
                          {diff.toFixed(2)}
                        </td>

                        <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                          {team.streak ? (
                            <span
                              className={
                                team.streak.startsWith('W')
                                  ? 'text-[#34D399]'
                                  : team.streak.startsWith('L')
                                    ? 'text-[#F87171]'
                                    : 'text-[#94A3B8]'
                              }
                            >
                              {team.streak}
                            </span>
                          ) : (
                            <span className="text-[#475569]">—</span>
                          )}
                        </td>

                        <td className="py-3.5 pl-3 pr-4 sm:pr-6 text-right text-xs font-medium whitespace-nowrap">
                          <span className={status.className}>{status.text}</span>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>

        {!snapshot.isLive && (
          <div className="px-4 sm:px-6 py-2.5 border-t border-white/[0.06] bg-[#0A1E15] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-[#64748B]">
            <span>Official 2026 records through Week 16 from the league Win List.</span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-[#94A3B8] hover:text-[#EBC96E] transition-colors text-left sm:text-right cursor-pointer"
            >
              Commissioner: sync live Sleeper data in Settings
            </button>
          </div>
        )}
      </section>

      {/* Around the League Highlights */}
      <section aria-label="Around the league" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <button
          type="button"
          onClick={onViewHistory}
          className="group text-left rounded-xl bg-[#0D261B] hover:bg-[#113022] border border-white/[0.08] hover:border-[#D4A843]/35 p-5 flex flex-col justify-between transition-colors cursor-pointer"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#EBC96E]">League Archive · 2012–2026</p>
                <h3 className="font-display text-2xl font-bold text-white mt-1">
                  Trophy Room &amp; History
                </h3>
              </div>
              {!trophyImgFailed && (
                <img
                  src={PRESIDENTS_CUP_IMAGE}
                  alt="The Presidents Cup"
                  referrerPolicy="no-referrer"
                  onError={() => setTrophyImgFailed(true)}
                  className="w-11 h-11 object-contain shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
                />
              )}
            </div>
            <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
              Explore every Presidents Cup champion, all-time record leaderboard, and the full 33-manager Win List.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EBC96E] mt-4 group-hover:translate-x-0.5 transition-transform">
            Open Archive <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => (latestPost ? onOpenArticle(latestPost.id) : onViewBanter())}
          className="group text-left rounded-xl bg-[#0D261B] hover:bg-[#113022] border border-white/[0.08] hover:border-[#D4A843]/35 p-5 flex flex-col justify-between transition-colors cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2.5">
              {!chadImgFailed && (
                <img
                  src={CHAD_BLITZ_PORTRAIT}
                  alt="Chad Blitz"
                  referrerPolicy="no-referrer"
                  onError={() => setChadImgFailed(true)}
                  className="w-7 h-7 rounded-full object-cover object-top border border-[#D4A843]/35 shrink-0"
                />
              )}
              <p className="text-xs font-medium text-[#94A3B8] truncate">
                Latest Column · {latestPost?.author || 'Chad Blitz'}
              </p>
            </div>
            <h3 className="font-display text-2xl font-bold text-white mt-2 line-clamp-2">
              {latestPost?.title || 'Weekly Banter & Recaps'}
            </h3>
            <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed line-clamp-2">
              {latestPost?.excerpt || 'Read weekly previews, power rankings, and commissioner coverage.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EBC96E] mt-4 group-hover:translate-x-0.5 transition-transform">
            Read Column <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={onViewMatchups}
          className="group text-left rounded-xl bg-[#0D261B] hover:bg-[#113022] border border-white/[0.08] hover:border-[#10B981]/35 p-5 flex flex-col justify-between transition-colors cursor-pointer"
        >
          <div>
            <p className="text-xs font-medium text-[#34D399]">Week {snapshot.currentWeek} Slate</p>
            <h3 className="font-display text-2xl font-bold text-white mt-1">
              Head-to-Head Matchups
            </h3>
            <p className="text-sm text-[#94A3B8] mt-1.5 leading-relaxed">
              Browse weekly scores, box score comparisons, and every head-to-head showdown across the season.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399] mt-4 group-hover:translate-x-0.5 transition-transform">
            View Matchups <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </button>
      </section>
    </div>
  );
}
