import { useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, Trophy } from 'lucide-react';
import { CHAD_BLITZ_PORTRAIT } from '../data/chadBlitz';
import {
  ACTIVE_MANAGERS,
  findActiveManagerByIdOrName,
  getDefendingChampionManager,
  getDefendingChampionRow,
  getEffectiveManagerAvatar,
  isDarkBackdropAvatarUrl,
  isGreenJacketAvatarUrl,
} from '../data/managers';
import {
  GREEN_JACKET_TEASER_IMAGE,
  MASTERS_HERO_IMAGE,
  NICOLETTA_MEMORIAL_IMAGE,
  OFFICIAL_WIN_LIST,
  PGA_LOGO_IMAGE,
  PRESIDENTS_CUP_IMAGE,
} from '../data/mockLeague';
import type { ActiveManagerProfile } from '../data/managers';
import type {
  BanterPost,
  ChampionShowcaseStats,
  LeagueSnapshot,
  LeagueTeam,
  SeasonHistoryRow,
} from '../types';
import { ChampionShowcase } from './ChampionShowcase';
import { HomeOffseasonVotesBand } from './HomeOffseasonVotesBand';
import { PostseasonWrapPanel } from './PostseasonWrapPanel';
import { TeamAvatar } from './TeamAvatar';

interface HomeViewProps {
  snapshot: LeagueSnapshot;
  historyRows: SeasonHistoryRow[];
  latestPost?: BanterPost;
  loadingLeague?: boolean;
  onRefreshLeague?: () => void;
  onViewStandings: () => void;
  onViewMatchups: (week?: number) => void;
  onViewHistory: () => void;
  onViewBanter: () => void;
  onViewChad: () => void;
  onOpenArticle: (postId: string) => void;
  onOpenManager: (manager: ActiveManagerProfile) => void;
  onViewOffseason?: () => void;
}

function formatTeamRecord(team: LeagueTeam): string {
  return team.ties > 0
    ? `${team.wins}-${team.losses}-${team.ties}`
    : `${team.wins}-${team.losses}`;
}

function formatSyncTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return null;
  }
}

/**
 * Keeps the newly crowned champion front-and-center for ~2 months after
 * Championship Weekend (late December through early March of the following year).
 */
function isWithinChampionCelebrationWindow(seasonYear: number, now = new Date()): boolean {
  const windowStart = new Date(seasonYear, 11, 20, 0, 0, 0); // Dec 20 of seasonYear
  const windowEnd = new Date(seasonYear + 1, 2, 5, 23, 59, 59); // Mar 5 of seasonYear + 1 (~60 days after Week 17)
  return now >= windowStart && now <= windowEnd;
}

function isCompletedChampionName(raw: string | undefined | null): boolean {
  const val = (raw ?? '').trim().toLowerCase();
  if (!val || val === '—' || val === '-' || val === 'n/a') return false;
  return !(
    val.includes('in progress') ||
    val.includes('tbd') ||
    val.includes('pending') ||
    val.includes('no season') ||
    val.includes('void')
  );
}

export function HomeView({
  snapshot,
  historyRows,
  latestPost,
  loadingLeague = false,
  onRefreshLeague,
  onViewStandings,
  onViewMatchups,
  onViewHistory,
  onViewBanter,
  onViewChad,
  onOpenArticle,
  onOpenManager,
  onViewOffseason,
}: HomeViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);
  const [teaserFailed, setTeaserFailed] = useState(false);
  const [cupFailed, setCupFailed] = useState(false);
  const [nicolettaFailed, setNicolettaFailed] = useState(false);
  const [chadFailed, setChadFailed] = useState(false);
  const [previewSide, setPreviewSide] = useState<'A' | 'B' | null>(null);

  const champGame = snapshot.championshipGame ?? null;
  const openTeamManager = (team: LeagueTeam) => {
    const found =
      findActiveManagerByIdOrName(team.ownerId) ??
      findActiveManagerByIdOrName(team.ownerName) ??
      findActiveManagerByIdOrName(team.teamName);
    if (found) onOpenManager(found);
  };

  // Automatic 60-day crowned champion showcase (from Sleeper final OR commissioner history entry)
  const crownedChampion = useMemo<ChampionShowcaseStats | null>(() => {
    if (
      champGame?.status === 'final' &&
      champGame.championStats &&
      isWithinChampionCelebrationWindow(champGame.championStats.season)
    ) {
      return champGame.championStats;
    }

    const seasonNum = Number(snapshot.season) || new Date().getFullYear();
    const currentRow = historyRows.find(
      (r) => r.year === seasonNum && !r.isMemorialTribute && isCompletedChampionName(r.champion)
    );
    if (currentRow && isWithinChampionCelebrationWindow(currentRow.year)) {
      const matchedProfile = findActiveManagerByIdOrName(currentRow.champion);
      const matchedTeam = snapshot.teams.find((t) => {
        const prof =
          findActiveManagerByIdOrName(t.ownerId) ??
          findActiveManagerByIdOrName(t.ownerName) ??
          findActiveManagerByIdOrName(t.teamName);
        if (matchedProfile && prof) return matchedProfile.id === prof.id;
        return currentRow.champion.toLowerCase().includes(t.teamName.toLowerCase());
      });
      const games = matchedTeam
        ? matchedTeam.wins + matchedTeam.losses + matchedTeam.ties
        : 0;

      // If commissioner pushed the winner early after MNF, pull the live Week 17 score from Sleeper
      let finalScoreLine: string | undefined =
        currentRow.runnerUp && isCompletedChampionName(currentRow.runnerUp)
          ? `Defeated ${currentRow.runnerUp} · ${currentRow.year} Presidents Cup`
          : undefined;

      if (champGame && matchedTeam) {
        const winnerSide =
          champGame.teamA.rosterId === matchedTeam.rosterId
            ? champGame.teamA
            : champGame.teamB.rosterId === matchedTeam.rosterId
              ? champGame.teamB
              : null;
        const loserSide =
          winnerSide === champGame.teamA
            ? champGame.teamB
            : winnerSide === champGame.teamB
              ? champGame.teamA
              : null;
        if (winnerSide && loserSide && (winnerSide.points > 0 || loserSide.points > 0)) {
          finalScoreLine = `Defeated ${loserSide.team.teamName} ${winnerSide.points.toFixed(2)} – ${loserSide.points.toFixed(2)} · Week ${champGame.week}`;
        }
      }

      return {
        season: currentRow.year,
        rosterId: matchedTeam?.rosterId,
        ownerId: matchedTeam?.ownerId ?? matchedProfile?.id,
        name: matchedProfile?.name || currentRow.champion,
        teamName: matchedTeam?.teamName || matchedProfile?.teamName || currentRow.champion,
        avatarUrl: matchedTeam?.avatarUrl ?? matchedProfile?.avatar ?? null,
        wins: matchedTeam?.wins ?? 0,
        losses: matchedTeam?.losses ?? 0,
        ties: matchedTeam?.ties ?? 0,
        avgPoints:
          matchedTeam && games > 0
            ? Number((matchedTeam.pointsFor / games).toFixed(2))
            : null,
        finalScoreLine,
        titleLabel:
          currentRow.year === 2026
            ? 'The Green Jacket Classic XIII · The Presidents Cup'
            : `${currentRow.year} Green Jacket Classic · The Presidents Cup`,
      };
    }

    return null;
  }, [champGame, historyRows, snapshot.season, snapshot.teams]);

  // Preview payload while Championship Weekend is still in progress
  const previewChampion = useMemo<ChampionShowcaseStats | null>(() => {
    if (!previewSide || !champGame) return null;
    const chosen = previewSide === 'A' ? champGame.teamA : champGame.teamB;
    const opponent = previewSide === 'A' ? champGame.teamB : champGame.teamA;
    const regGames = chosen.team.wins + chosen.team.losses + chosen.team.ties;
    const avgPts =
      regGames > 0 ? Number((chosen.team.pointsFor / regGames).toFixed(2)) : null;

    return {
      season: Number(champGame.season) || new Date().getFullYear(),
      rosterId: chosen.rosterId,
      ownerId: chosen.team.ownerId,
      name: chosen.team.ownerName,
      teamName: chosen.team.teamName,
      avatarUrl: chosen.team.avatarUrl,
      wins: chosen.team.wins,
      losses: chosen.team.losses,
      ties: chosen.team.ties,
      avgPoints: avgPts,
      finalScoreLine: `Preview · ${chosen.team.teamName} vs. ${opponent.team.teamName} (${chosen.points.toFixed(2)} – ${opponent.points.toFixed(2)} in Week ${champGame.week})`,
      titleLabel: `${champGame.title} · The Presidents Cup`,
      isPreview: true,
    };
  }, [previewSide, champGame]);

  const activeShowcase = crownedChampion ?? previewChampion;

  const defendingRow = getDefendingChampionRow(historyRows);
  const defendingChamp = getDefendingChampionManager(historyRows);
  const defendingChampAvatar = defendingChamp
    ? getEffectiveManagerAvatar(defendingChamp, historyRows)
    : null;
  const defendingAvatarIsDark = isDarkBackdropAvatarUrl(defendingChampAvatar);

  const latestNicolettaRow = [...historyRows]
    .sort((a, b) => b.year - a.year)
    .find((row) => {
      if (row.isMemorialTribute) return false;
      const val = row.lastPlace?.trim().toLowerCase() ?? '';
      return val.length > 0 && val !== '—' && val !== '-' && val !== 'tbd' && val !== 'in progress';
    });

  const champSyncLabel = formatSyncTime(champGame?.lastUpdatedAt ?? snapshot.lastSyncedAt);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 0. Subtle Top Clubhouse Banner Cover (Football Field & Azaleas + PGA Logo) */}
      <section
        aria-label="Prime Gridiron Association Banner"
        className="relative rounded-2xl overflow-hidden border border-[#D4A843]/30 bg-[#0C2E20] shadow-[0_14px_34px_rgba(0,0,0,0.34)]"
      >
        {!heroFailed && (
          <img
            src={MASTERS_HERO_IMAGE}
            alt="Sunlit Masters emerald green football field lined with Georgia pines and blooming azaleas"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#052316]/88 via-[#072B1C]/62 to-[#062015]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#051F14]/75 via-transparent to-[#051F14]/25"
        />

        <div className="relative z-10 px-5 sm:px-8 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden bg-[#05091E] border border-[#D4A843]/50 shadow-md shrink-0 flex items-center justify-center">
              <img
                src={PGA_LOGO_IMAGE}
                alt="Official PGA League Logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain p-1"
              />
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF8F2] leading-none drop-shadow-[0_1px_10px_rgba(0,0,0,0.5)]">
                The PGA
                <span className="text-[#F3D37A] font-semibold ml-2 text-lg sm:text-xl">
                  Prime Gridiron Association
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-[#E4EFE8] mt-1 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]">
                Est. 2012
                <span className="mx-2 text-white/45" aria-hidden="true">·</span>
                A Tradition Unlike Any Other… Just Louder
              </p>
            </div>
          </div>

          <p className="hidden md:block text-xs font-medium text-[#F3D37A] whitespace-nowrap shrink-0 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
            {snapshot.season} Season
            <span className="mx-2 text-white/40" aria-hidden="true">·</span>
            {snapshot.totalRosters}-Team Dynasty
          </p>
        </div>
      </section>

      {/* 1. Crowned Champion Super Bowl Showcase (auto-active for ~2 months) OR Live Championship Scoreboard */}
      {activeShowcase ? (
        <ChampionShowcase
          champion={activeShowcase}
          historyRows={historyRows}
          onOpenManager={onOpenManager}
          onViewHistory={onViewHistory}
          onViewMatchups={
            champGame ? () => onViewMatchups(champGame.week) : undefined
          }
          onExitPreview={
            activeShowcase.isPreview ? () => setPreviewSide(null) : undefined
          }
          onSwapPreviewFinalist={
            activeShowcase.isPreview && champGame
              ? () => setPreviewSide((prev) => (prev === 'A' ? 'B' : 'A'))
              : undefined
          }
          swapLabel={
            activeShowcase.isPreview && champGame
              ? `Preview ${previewSide === 'A' ? champGame.teamB.team.teamName : champGame.teamA.team.teamName}`
              : undefined
          }
        />
      ) : champGame && champGame.status !== 'final' ? (
        (() => {
          const { teamA, teamB } = champGame;
          const totalPts = teamA.points + teamB.points;
          const hasScore = totalPts > 0;
          const aLeads = hasScore && teamA.points > teamB.points;
          const bLeads = hasScore && teamB.points > teamA.points;
          const margin = Math.abs(teamA.points - teamB.points);
          const shareA = hasScore ? Math.min(Math.max((teamA.points / totalPts) * 100, 6), 94) : 50;
          const statusLabel =
            champGame.status === 'live' ? 'In Progress' : 'Kickoff Pending';

          return (
            <section
              aria-label="Championship Game Live Scoreboard"
              className="rounded-2xl overflow-hidden bg-[#0A2419] border border-[#D4A843]/40 shadow-[0_18px_44px_rgba(0,0,0,0.38)]"
            >
              {/* Top Broadcast Strip */}
              <div className="px-5 sm:px-6 py-3 bg-[#071A12] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-[#F3D37A]">
                    {champGame.title}
                  </span>
                  <span className="text-[#4E705D]" aria-hidden="true">·</span>
                  <span className="text-[#C8DBD0] font-mono tabular-nums">
                    Week {champGame.week}
                  </span>
                  <span className="text-[#4E705D]" aria-hidden="true">·</span>
                  <span
                    className={
                      champGame.status === 'live'
                        ? 'font-semibold text-[#4ADE80]'
                        : 'text-[#9CB8A8]'
                    }
                  >
                    {statusLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3.5 shrink-0">
                  {champSyncLabel && (
                    <span className="hidden lg:inline text-[11px] font-mono tabular-nums text-[#83A492]">
                      Updated {champSyncLabel}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewSide(bLeads ? 'B' : 'A')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8C15A] hover:text-[#FAF8F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                    Preview Champion
                  </button>
                  {onRefreshLeague && (
                    <button
                      type="button"
                      onClick={onRefreshLeague}
                      disabled={loadingLeague}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8DBD0] hover:text-[#FAF8F2] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      aria-label="Refresh championship score"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loadingLeague ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      Refresh
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onViewMatchups(champGame.week)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F3D37A] hover:text-[#FAF8F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Week {champGame.week} Matchups
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Main Head-to-Head Scoreboard */}
              <div className="px-5 sm:px-7 py-5 sm:py-6">
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-5 md:gap-7">
                  {/* Team A */}
                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => openTeamManager(teamA.team)}
                      className="flex items-center gap-3.5 min-w-0 text-left group cursor-pointer"
                    >
                      <TeamAvatar
                        name={teamA.team.teamName}
                        avatarUrl={teamA.team.avatarUrl}
                        historyRows={historyRows}
                        size="lg"
                        accent={aLeads ? 'emerald' : 'gold'}
                      />
                      <div className="min-w-0">
                        <p className="font-display text-2xl sm:text-[26px] font-bold text-[#FAF8F2] group-hover:text-[#F3D37A] transition-colors truncate leading-tight">
                          {teamA.team.teamName}
                        </p>
                        <p className="text-xs text-[#9CB8A8] truncate mt-0.5">
                          {teamA.team.ownerName}
                          <span className="mx-1.5 text-[#4E705D]" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            #{teamA.team.playoffSeed} · {formatTeamRecord(teamA.team)}
                          </span>
                        </p>
                        {champGame.startersTotalA > 0 && (
                          <p className="text-[11px] font-mono tabular-nums text-[#7FA390] mt-0.5">
                            {champGame.startersScoredA}/{champGame.startersTotalA} starters scored
                          </p>
                        )}
                      </div>
                    </button>

                    <p
                      className={`font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight shrink-0 ${
                        aLeads
                          ? 'text-[#4ADE80]'
                          : bLeads
                            ? 'text-[#9CB8A8]'
                            : 'text-[#FAF8F2]'
                      }`}
                    >
                      {teamA.points.toFixed(2)}
                    </p>
                  </div>

                  {/* Center Divider & Lead Readout */}
                  <div className="flex md:flex-col items-center justify-between md:justify-center gap-1 py-2 md:py-0 border-y md:border-y-0 border-white/[0.08] md:px-2 text-center">
                    <span className="font-display text-base sm:text-lg font-bold text-[#6E927E] tracking-wide">
                      VS
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#F3D37A] whitespace-nowrap">
                      {!hasScore
                        ? 'Presidents Cup'
                        : margin === 0
                          ? 'Tied Game'
                          : `${aLeads ? teamA.team.teamName : teamB.team.teamName} +${margin.toFixed(2)}`}
                    </span>
                  </div>

                  {/* Team B (mirrored on desktop so scores sit inside) */}
                  <div className="flex items-center justify-between md:flex-row-reverse gap-4">
                    <button
                      type="button"
                      onClick={() => openTeamManager(teamB.team)}
                      className="flex items-center md:flex-row-reverse gap-3.5 min-w-0 text-left md:text-right group cursor-pointer"
                    >
                      <TeamAvatar
                        name={teamB.team.teamName}
                        avatarUrl={teamB.team.avatarUrl}
                        historyRows={historyRows}
                        size="lg"
                        accent={bLeads ? 'emerald' : 'gold'}
                      />
                      <div className="min-w-0">
                        <p className="font-display text-2xl sm:text-[26px] font-bold text-[#FAF8F2] group-hover:text-[#F3D37A] transition-colors truncate leading-tight">
                          {teamB.team.teamName}
                        </p>
                        <p className="text-xs text-[#9CB8A8] truncate mt-0.5">
                          {teamB.team.ownerName}
                          <span className="mx-1.5 text-[#4E705D]" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            #{teamB.team.playoffSeed} · {formatTeamRecord(teamB.team)}
                          </span>
                        </p>
                        {champGame.startersTotalB > 0 && (
                          <p className="text-[11px] font-mono tabular-nums text-[#7FA390] mt-0.5">
                            {champGame.startersScoredB}/{champGame.startersTotalB} starters scored
                          </p>
                        )}
                      </div>
                    </button>

                    <p
                      className={`font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight shrink-0 ${
                        bLeads
                          ? 'text-[#4ADE80]'
                          : aLeads
                            ? 'text-[#9CB8A8]'
                            : 'text-[#FAF8F2]'
                      }`}
                    >
                      {teamB.points.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Head-to-Head Momentum Bar */}
                <div className="mt-5 pt-3.5 border-t border-white/[0.07]">
                  <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden flex">
                    <div
                      className={`h-full transition-all duration-300 ${
                        aLeads ? 'bg-[#10B981]' : bLeads ? 'bg-[#4E705D]' : 'bg-[#D4A843]'
                      }`}
                      style={{ width: `${shareA}%` }}
                    />
                    <div
                      className={`h-full transition-all duration-300 ${
                        bLeads ? 'bg-[#10B981]' : aLeads ? 'bg-[#4E705D]' : 'bg-[#D4A843]/60'
                      }`}
                      style={{ width: `${100 - shareA}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>
          );
        })()
      ) : loadingLeague ? (
        <section
          aria-label="Loading championship scoreboard"
          className="rounded-2xl overflow-hidden bg-[#0A2419] border border-[#D4A843]/30 animate-pulse"
        >
          <div className="px-5 sm:px-6 py-3 bg-[#071A12] border-b border-white/[0.08] flex items-center justify-between">
            <div className="h-3.5 w-56 bg-white/10 rounded" />
            <div className="h-3.5 w-32 bg-white/10 rounded" />
          </div>
          <div className="px-5 sm:px-7 py-6 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-lg bg-white/10" />
                <div className="space-y-2">
                  <div className="h-5 w-36 bg-white/10 rounded" />
                  <div className="h-3 w-24 bg-white/5 rounded" />
                </div>
              </div>
              <div className="h-10 w-24 bg-white/10 rounded" />
            </div>
            <div className="h-6 w-16 mx-auto bg-white/10 rounded" />
            <div className="flex items-center justify-between md:flex-row-reverse gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-lg bg-white/10" />
                <div className="space-y-2">
                  <div className="h-5 w-32 bg-white/10 rounded" />
                  <div className="h-3 w-24 bg-white/5 rounded" />
                </div>
              </div>
              <div className="h-10 w-24 bg-white/10 rounded" />
            </div>
          </div>
        </section>
      ) : null}

      {/* 2. Final Standings (Top-3 Headshots Podium) & Next-Season Dynasty Draft Order */}
      {(activeShowcase || champGame) && snapshot.teams.length > 0 && (
        <PostseasonWrapPanel
          snapshot={snapshot}
          historyRows={historyRows}
          crownedChampionRosterId={crownedChampion?.rosterId ?? null}
          previewChampionRosterId={previewChampion?.rosterId ?? null}
          onOpenManager={onOpenManager}
          onViewStandings={onViewStandings}
          onViewMatchups={onViewMatchups}
        />
      )}

      {/* 3. Full-Width Offseason Votes & Rule Proposals Band (Next Up) */}
      {onViewOffseason && (
        <HomeOffseasonVotesBand onOpenOffseason={onViewOffseason} />
      )}

      {/* 4. Classic Augusta-Style Open League Snapshot */}
      <section
        aria-label="League snapshot"
        className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#D4A843]/25 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.10]"
      >
        <div className="py-6 px-4 sm:px-6 text-center">
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#F3D37A] tabular-nums leading-none">
            14
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#FAF8F2] mt-2">
            Seasons Played
          </p>
          <p className="text-xs text-[#9CB8A8] mt-0.5">
            Running strong since 2012
          </p>
        </div>

        <div className="py-6 px-4 sm:px-6 text-center">
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#FAF8F2] tabular-nums leading-none">
            {OFFICIAL_WIN_LIST.length}
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#FAF8F2] mt-2">
            All-Time Managers
          </p>
          <p className="text-xs text-[#9CB8A8] mt-0.5">
            {snapshot.totalRosters} active competitors in {snapshot.season}
          </p>
        </div>

        <div className="py-6 px-4 sm:px-6 text-center">
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#FAF8F2] tabular-nums leading-none">
            5
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#FAF8F2] mt-2">
            Most Championships
          </p>
          <p className="text-xs text-[#9CB8A8] mt-0.5">
            Tyler Summerfield · Record
          </p>
        </div>

        <div className="py-6 px-4 sm:px-6 text-center">
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#4ADE80] leading-none">
            XIII
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#FAF8F2] mt-2">
            Green Jacket Classic
          </p>
          <p className="text-xs text-[#9CB8A8] mt-0.5">
            Sierra vs. Nathan · Miami
          </p>
        </div>
      </section>

      {/* 3. Main Event + The Two Trophies */}
      <section aria-label="Championship spotlight and trophies" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Big Feature: Green Jacket Classic XIII */}
        <div className="lg:col-span-7 rounded-2xl overflow-hidden bg-[#0D2B1D] border border-[#D4A843]/25 grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-6 bg-[#05091E] flex items-center justify-center p-4 sm:p-5">
            {!teaserFailed ? (
              <img
                src={GREEN_JACKET_TEASER_IMAGE}
                alt="The Green Jacket Classic XIII Miami Florida Vice City Edition matchup poster: Sierra vs. Nathan"
                referrerPolicy="no-referrer"
                onError={() => setTeaserFailed(true)}
                className="w-full h-full max-h-[340px] object-contain"
              />
            ) : (
              <div className="aspect-square w-full flex items-center justify-center bg-[#062015] text-[#F3D37A] font-display text-3xl font-bold text-center px-6">
                Green Jacket Classic XIII
              </div>
            )}
          </div>

          <div className="sm:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#F3D37A]">
                {snapshot.season} Championship · Miami, FL
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] mt-1.5 leading-tight">
                The Green Jacket Classic XIII
              </h2>
              <p className="text-sm sm:text-[15px] text-[#C8DBD0] mt-3 leading-relaxed">
                Vice City Edition. Two-time champion Sierra (Idontwannabehere) faces defending champion Nathan (Riot) with the Presidents Cup on the line.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => (latestPost ? onOpenArticle(latestPost.id) : onViewBanter())}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Read Preview
              </button>
              <button
                type="button"
                onClick={() => onViewMatchups(champGame?.week)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FAF8F2] hover:text-[#F3D37A] transition-colors whitespace-nowrap cursor-pointer"
              >
                View Matchups <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Stacked Trophies */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <button
            type="button"
            onClick={onViewHistory}
            className="group flex-1 text-left rounded-2xl bg-[#0D2B1D] hover:bg-[#123826] border border-white/[0.10] hover:border-[#D4A843]/40 p-5 sm:p-6 flex items-center gap-5 transition-colors cursor-pointer"
          >
            <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl bg-[radial-gradient(circle,rgba(16,185,129,0.24)_0%,rgba(6,32,21,0.7)_72%)] flex items-center justify-center p-2">
              {!cupFailed && (
                <img
                  src={PRESIDENTS_CUP_IMAGE}
                  alt="The Presidents Cup trophy"
                  referrerPolicy="no-referrer"
                  onError={() => setCupFailed(true)}
                  className="w-full h-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.5)] group-hover:scale-[1.04] transition-transform"
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#4ADE80]">League Championship</p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] mt-0.5">
                The Presidents Cup
              </h3>
              <p className="text-xs sm:text-sm text-[#B7CEC0] mt-1 leading-relaxed">
                Defending {defendingRow?.year ?? 2025} Champion:{' '}
                <span className="text-[#FAF8F2] font-medium">
                  {defendingChamp
                    ? `${defendingChamp.name} (${defendingChamp.teamName})`
                    : defendingRow?.champion ?? 'Nathan Crowther (Riot)'}
                </span>
              </p>
              <div className="flex items-center gap-2.5 mt-2.5">
                {defendingChampAvatar && (
                  <img
                    src={defendingChampAvatar}
                    alt={`${defendingChamp?.name ?? 'Defending champion'} wearing the PGA Green Jacket`}
                    referrerPolicy="no-referrer"
                    className={`w-8 h-8 rounded-full object-cover object-top border border-[#E8C15A]/50 shrink-0 ${
                      defendingAvatarIsDark ? 'bg-[#05091E] object-cover object-top' : 'bg-[#ECE2C8] object-contain'
                    }`}
                  />
                )}
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F3D37A]">
                  Past Champions <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onViewHistory}
            className="group flex-1 text-left rounded-2xl bg-[#0D2B1D] hover:bg-[#123826] border border-white/[0.10] hover:border-[#F472B6]/45 p-5 sm:p-6 flex items-center gap-5 transition-colors cursor-pointer"
          >
            <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl bg-[#FFE2FB] overflow-hidden flex items-center justify-center p-1.5 shadow-inner">
              {!nicolettaFailed && (
                <img
                  src={NICOLETTA_MEMORIAL_IMAGE}
                  alt="The Nicoletta Memorial trophy"
                  referrerPolicy="no-referrer"
                  onError={() => setNicolettaFailed(true)}
                  className="w-full h-full object-contain group-hover:scale-[1.04] transition-transform"
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F472B6]">
                Last-Place Meme Trophy · Est. 2019
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] mt-0.5">
                The Nicoletta Memorial
              </h3>
              <p className="text-xs sm:text-sm text-[#B7CEC0] mt-1 leading-relaxed">
                {latestNicolettaRow ? (
                  <>
                    {latestNicolettaRow.year} Holder:{' '}
                    <span className="text-[#FAF8F2] font-medium">
                      {latestNicolettaRow.lastPlace}
                    </span>{' '}
                    — a league meme honoring 2019&apos;s 3–12 quitters &amp; owning up to the punishment.
                  </>
                ) : (
                  'A bright pink meme trophy honoring piss-poor play and being a good sport about the punishment.'
                )}
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F472B6] mt-2.5">
                2019 Origin &amp; Recipients <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* 4. Meet the 2026 League — Active Roster Gallery */}
      <section aria-label="2026 Active Managers" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#F3D37A] tracking-wide">
              2026 Season · 10 Active Managers
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] mt-1 leading-tight">
              Meet the League
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewStandings}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F3D37A] hover:text-[#FAF8F2] transition-colors self-start sm:self-auto cursor-pointer"
          >
            View Standings <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5 sm:gap-4">
          {ACTIVE_MANAGERS.map((mgr) => {
            const avatarSrc = getEffectiveManagerAvatar(mgr, historyRows);
            const isGreenJacket = isGreenJacketAvatarUrl(avatarSrc);
            const isDarkBackdrop = isDarkBackdropAvatarUrl(avatarSrc);
            const isDefendingChamp = defendingChamp?.id === mgr.id;
            return (
              <button
                key={mgr.id}
                type="button"
                onClick={() => onOpenManager(mgr)}
                className={`group rounded-xl overflow-hidden bg-[#0D2B1D] hover:bg-[#123826] border transition-colors text-center flex flex-col cursor-pointer ${
                  isDefendingChamp
                    ? 'border-[#E8C15A]/50 hover:border-[#F3D37A]/80'
                    : 'border-white/[0.08] hover:border-[#D4A843]/40'
                }`}
              >
                <div
                  className={`aspect-square w-full overflow-hidden ${
                    isDarkBackdrop ? 'bg-[#05091E]' : 'bg-[#ECE2C8] p-1.5'
                  }`}
                >
                  <img
                    src={avatarSrc}
                    alt={`${mgr.name} (${mgr.teamName})${
                      isGreenJacket ? ' wearing the PGA Green Jacket' : ''
                    }`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full group-hover:scale-[1.04] transition-transform duration-200 ${
                      isDarkBackdrop ? 'object-cover object-top' : 'object-contain'
                    }`}
                  />
                </div>
                <div className="px-2.5 py-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-[13px] font-semibold text-[#FAF8F2] truncate">
                      {mgr.teamName}
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#9CB8A8] truncate mt-0.5">
                      {mgr.name}
                    </p>
                    {(isDefendingChamp || mgr.badge) && (
                      <p className="text-[10px] font-medium text-[#F3D37A] mt-1">
                        {isDefendingChamp ? 'Defending Champ' : mgr.badge}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center justify-center gap-1 pt-2 border-t border-white/[0.07] text-[11px] font-semibold text-[#E8C15A] group-hover:text-[#FAF8F2] transition-colors">
                    View Profile <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. From the Press Box: Chad Blitz */}
      <section className="rounded-2xl overflow-hidden bg-[#0D2B1D] border border-white/[0.10] grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-4 lg:col-span-3 relative bg-[#1D0F0B] min-h-[240px]">
          {!chadFailed ? (
            <img
              src={CHAD_BLITZ_PORTRAIT}
              alt="Chad Blitz, Senior PGA Beat Writer"
              referrerPolicy="no-referrer"
              onError={() => setChadFailed(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#062015] text-[#F3D37A] font-display text-3xl font-bold">
              CB
            </div>
          )}
        </div>

        <div className="md:col-span-8 lg:col-span-9 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs sm:text-[13px] font-medium text-[#F3D37A]">
              ZCN · Zero Coverage Network
              <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
              Chad Blitz
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] mt-1.5 leading-tight">
              {latestPost?.title || 'The Latest from Chad Blitz'}
            </h2>
            <p className="text-sm sm:text-base text-[#C8DBD0] mt-3 leading-relaxed max-w-2xl">
              {latestPost?.excerpt ||
                'Every week Chad Blitz breaks down the biggest wins, boldest calls, and loudest league debates.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => (latestPost ? onOpenArticle(latestPost.id) : onViewBanter())}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Read Latest Column
            </button>
            <button
              type="button"
              onClick={onViewChad}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FAF8F2] hover:text-[#F3D37A] transition-colors whitespace-nowrap cursor-pointer"
            >
              Meet Chad Blitz <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onViewBanter}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9CB8A8] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              All Columns
            </button>
          </div>
        </div>
      </section>

      {/* 5. Respectful Heritage & Memorial Tribute Band */}
      <section className="border-t border-[#D4A843]/25 pt-8 pb-2 text-center max-w-2xl mx-auto">
        <p className="text-xs font-medium text-[#F3D37A] tracking-wide">
          In Loving Memory · Est. 2012
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] mt-1.5">
          Jonathan “JJ Knotts” Knotts
        </h2>
        <p className="text-sm text-[#B7CEC0] mt-2.5 leading-relaxed">
          Two-time Presidents Cup Champion (2013 &amp; 2014) and founding OG member. The league paused the 2017 season in his honor — forever a part of PGA history.
        </p>
        <button
          type="button"
          onClick={onViewHistory}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#F3D37A] hover:text-[#FAF8F2] mt-4 transition-colors cursor-pointer"
        >
          Explore Full 2012–2026 History <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
