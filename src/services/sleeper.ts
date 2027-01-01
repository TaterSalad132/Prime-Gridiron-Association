import { findActiveManagerByIdOrName, resolveCustomManagerAvatar } from '../data/managers';
import type {
  ChampionShowcaseStats,
  ChampionshipScoreboard,
  HeadToHeadMatchup,
  LeagueSnapshot,
  LeagueTeam,
  SleeperBracketMatchup,
  SleeperLeague,
  SleeperMatchup,
  SleeperNFLState,
  SleeperRoster,
  SleeperTradedPick,
  SleeperUser,
  ThirdPlaceScoreboard,
} from '../types';

const SLEEPER_BASE = 'https://api.sleeper.app/v1';

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('League not found on Sleeper. Double-check the League ID and try again.');
    }
    throw new Error(`Sleeper API responded with status ${response.status}. Please try again shortly.`);
  }
  const data = await response.json();
  if (data === null) {
    throw new Error('No data returned for that Sleeper League ID.');
  }
  return data as T;
}

// Sleeper CDN avatars are intentionally disabled so custom league portraits are used everywhere.
export function getSleeperAvatarUrl(): string | null {
  return null;
}

function combinePoints(whole?: number, decimal?: number): number {
  const w = Number(whole ?? 0);
  const d = Number(decimal ?? 0);
  return Number((w + d / 100).toFixed(2));
}

function formatStreak(raw?: string): string | undefined {
  if (!raw) return undefined;
  const match = raw.match(/^([WLT])(\d+)$/i);
  if (!match) return raw;
  return `${match[1].toUpperCase()}${match[2]}`;
}

export function calculateWinPct(team: Pick<LeagueTeam, 'wins' | 'losses' | 'ties'>): number {
  const games = team.wins + team.losses + team.ties;
  if (games === 0) return 0;
  return (team.wins + team.ties * 0.5) / games;
}

export function sortTeamsForStandings(teams: LeagueTeam[]): LeagueTeam[] {
  return [...teams].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    const pctDiff = calculateWinPct(b) - calculateWinPct(a);
    if (Math.abs(pctDiff) > 0.0001) return pctDiff;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    return a.pointsAgainst - b.pointsAgainst;
  });
}

export async function fetchNflState(): Promise<SleeperNFLState> {
  return fetchJson<SleeperNFLState>(`${SLEEPER_BASE}/state/nfl`);
}

function countStarterProgress(matchup?: SleeperMatchup): { scored: number; total: number } {
  if (!matchup) return { scored: 0, total: 0 };
  const starters = (matchup.starters ?? []).filter((id) => Boolean(id && id !== '0'));
  const points = matchup.starters_points ?? [];
  const scored = points.filter((pts) => typeof pts === 'number' && Math.abs(pts) > 0.001).length;
  return {
    scored,
    total: starters.length || points.length,
  };
}

export async function fetchSleeperLeagueSnapshot(rawLeagueId: string): Promise<LeagueSnapshot> {
  const leagueId = rawLeagueId.trim();
  if (!leagueId || !/^\d+$/.test(leagueId)) {
    throw new Error('Sleeper League IDs are numeric (for example, 104829384729182720).');
  }

  const [league, users, rosters, nflState, winnersBracket, losersBracket, tradedPicks] =
    await Promise.all([
      fetchJson<SleeperLeague>(`${SLEEPER_BASE}/league/${leagueId}`),
      fetchJson<SleeperUser[]>(`${SLEEPER_BASE}/league/${leagueId}/users`),
      fetchJson<SleeperRoster[]>(`${SLEEPER_BASE}/league/${leagueId}/rosters`),
      fetchNflState().catch(() => null),
      fetchJson<SleeperBracketMatchup[]>(
        `${SLEEPER_BASE}/league/${leagueId}/winners_bracket`
      ).catch(() => [] as SleeperBracketMatchup[]),
      fetchJson<SleeperBracketMatchup[]>(
        `${SLEEPER_BASE}/league/${leagueId}/losers_bracket`
      ).catch(() => [] as SleeperBracketMatchup[]),
      fetchJson<SleeperTradedPick[]>(
        `${SLEEPER_BASE}/league/${leagueId}/traded_picks`
      ).catch(() => [] as SleeperTradedPick[]),
    ]);

  const userMap = new Map<string, SleeperUser>();
  for (const user of users) {
    userMap.set(user.user_id, user);
  }

  const playoffTeams = league.settings?.playoff_teams ?? 6;
  const rawTeams: LeagueTeam[] = rosters.map((roster) => {
    const owner = roster.owner_id ? userMap.get(roster.owner_id) : undefined;
    const customTeamName = owner?.metadata?.team_name?.trim();
    const ownerDisplayName = owner?.display_name?.trim() || `Owner #${roster.roster_id}`;
    const matchedProfile =
      (owner?.user_id ? findActiveManagerByIdOrName(owner.user_id) : undefined) ??
      findActiveManagerByIdOrName(customTeamName || ownerDisplayName);
    const wins = roster.settings?.wins ?? 0;
    const losses = roster.settings?.losses ?? 0;
    const ties = roster.settings?.ties ?? 0;

    return {
      rosterId: roster.roster_id,
      ownerId: roster.owner_id ?? `roster-${roster.roster_id}`,
      teamName: customTeamName || matchedProfile?.teamName || ownerDisplayName || `Team ${roster.roster_id}`,
      ownerName: matchedProfile?.name || ownerDisplayName,
      avatarUrl: resolveCustomManagerAvatar(
        customTeamName,
        ownerDisplayName,
        owner?.username,
        owner?.user_id
      ),
      wins,
      losses,
      ties,
      pointsFor: combinePoints(roster.settings?.fpts, roster.settings?.fpts_decimal),
      pointsAgainst: combinePoints(
        roster.settings?.fpts_against,
        roster.settings?.fpts_against_decimal
      ),
      maxPointsFor:
        roster.settings?.ppts !== undefined
          ? combinePoints(roster.settings?.ppts, roster.settings?.ppts_decimal)
          : undefined,
      streak: formatStreak(roster.metadata?.streak),
      playoffSeed: 1,
    };
  });

  const sorted = sortTeamsForStandings(rawTeams).map((team, idx, arr) => ({
    ...team,
    playoffSeed: idx + 1,
    isPlayoffTeam: idx < playoffTeams,
    isLastPlace: idx === arr.length - 1,
  }));

  const currentWeek = Math.min(
    Math.max(nflState?.display_week ?? nflState?.week ?? league.settings?.leg ?? 1, 1),
    18
  );

  const regularSeasonWeeks = league.settings?.playoff_week_start
    ? Math.max(league.settings.playoff_week_start - 1, 1)
    : 14;

  const season = league.season || nflState?.season || String(new Date().getFullYear());
  const syncedAt = new Date().toISOString();

  // Resolve Championship Game (live during Championship Weekend, or final once a winner is crowned)
  let championshipGame: ChampionshipScoreboard | null = null;
  let thirdPlaceGame: ThirdPlaceScoreboard | null = null;
  const champNode =
    winnersBracket.find((b) => b.p === 1) ??
    (winnersBracket.length > 0
      ? [...winnersBracket].sort((a, b) => b.r - a.r)[0]
      : undefined);

  if (
    champNode &&
    typeof champNode.t1 === 'number' &&
    typeof champNode.t2 === 'number'
  ) {
    const playoffStart = league.settings?.playoff_week_start ?? regularSeasonWeeks + 1;
    const champWeek = Math.min(Math.max(playoffStart + Math.max((champNode.r ?? 1) - 1, 0), 1), 18);
    const weekMatchups = await fetchJson<SleeperMatchup[]>(
      `${SLEEPER_BASE}/league/${leagueId}/matchups/${champWeek}`
    ).catch(() => [] as SleeperMatchup[]);

    const teamByRoster = new Map<number, LeagueTeam>();
    for (const t of sorted) {
      teamByRoster.set(t.rosterId, t);
    }

    const teamA = teamByRoster.get(champNode.t1);
    const teamB = teamByRoster.get(champNode.t2);

    if (teamA && teamB) {
      const mA = weekMatchups.find((m) => m.roster_id === champNode.t1);
      const mB = weekMatchups.find((m) => m.roster_id === champNode.t2);
      const ptsA = Number((mA?.custom_points ?? mA?.points ?? 0).toFixed(2));
      const ptsB = Number((mB?.custom_points ?? mB?.points ?? 0).toFixed(2));
      const progA = countStarterProgress(mA);
      const progB = countStarterProgress(mB);

      const isFinal =
        champNode.w !== null ||
        (league.status === 'complete' && (ptsA > 0 || ptsB > 0));
      const resolvedWinnerId =
        champNode.w ??
        (isFinal ? (ptsA >= ptsB ? teamA.rosterId : teamB.rosterId) : null);

      const status: ChampionshipScoreboard['status'] = isFinal
        ? 'final'
        : ptsA > 0 || ptsB > 0
          ? 'live'
          : 'scheduled';

      const champTitle =
        season === '2026'
          ? 'The Green Jacket Classic XIII'
          : `${season} Green Jacket Classic`;

      let championStats: ChampionShowcaseStats | null = null;
      if (isFinal && resolvedWinnerId !== null) {
        const winnerTeam = resolvedWinnerId === teamA.rosterId ? teamA : teamB;
        const loserTeam = resolvedWinnerId === teamA.rosterId ? teamB : teamA;
        const winnerPts = resolvedWinnerId === teamA.rosterId ? ptsA : ptsB;
        const loserPts = resolvedWinnerId === teamA.rosterId ? ptsB : ptsA;

        // Sleeper roster settings store Regular Season totals only
        const regGames = winnerTeam.wins + winnerTeam.losses + winnerTeam.ties;

        championStats = {
          season: Number(season) || new Date().getFullYear(),
          rosterId: winnerTeam.rosterId,
          ownerId: winnerTeam.ownerId,
          name: winnerTeam.ownerName,
          teamName: winnerTeam.teamName,
          avatarUrl: winnerTeam.avatarUrl,
          wins: winnerTeam.wins,
          losses: winnerTeam.losses,
          ties: winnerTeam.ties,
          avgPoints:
            regGames > 0
              ? Number((winnerTeam.pointsFor / regGames).toFixed(2))
              : null,
          finalScoreLine:
            winnerPts > 0 || loserPts > 0
              ? `Defeated ${loserTeam.teamName} ${winnerPts.toFixed(2)} – ${loserPts.toFixed(2)} · Week ${champWeek}`
              : undefined,
          titleLabel: `${champTitle} · The Presidents Cup`,
        };
      }

      championshipGame = {
        week: champWeek,
        season,
        title: champTitle,
        status,
        teamA: {
          rosterId: teamA.rosterId,
          team: teamA,
          points: ptsA,
          starters: mA?.starters,
          startersPoints: mA?.starters_points,
        },
        teamB: {
          rosterId: teamB.rosterId,
          team: teamB,
          points: ptsB,
          starters: mB?.starters,
          startersPoints: mB?.starters_points,
        },
        winnerRosterId: resolvedWinnerId,
        startersScoredA: progA.scored,
        startersTotalA: progA.total,
        startersScoredB: progB.scored,
        startersTotalB: progB.total,
        championStats,
        isLive: true,
        lastUpdatedAt: syncedAt,
      };
    }

    // Resolve 3rd-Place Game from the same Week 17 matchups payload (zero extra API calls)
    const thirdNode = winnersBracket.find((b) => b.p === 3);
    if (
      thirdNode &&
      typeof thirdNode.t1 === 'number' &&
      typeof thirdNode.t2 === 'number'
    ) {
      const thirdA = teamByRoster.get(thirdNode.t1);
      const thirdB = teamByRoster.get(thirdNode.t2);
      if (thirdA && thirdB) {
        const m3A = weekMatchups.find((m) => m.roster_id === thirdNode.t1);
        const m3B = weekMatchups.find((m) => m.roster_id === thirdNode.t2);
        const pts3A = Number((m3A?.custom_points ?? m3A?.points ?? 0).toFixed(2));
        const pts3B = Number((m3B?.custom_points ?? m3B?.points ?? 0).toFixed(2));
        const isThirdFinal =
          thirdNode.w !== null ||
          (league.status === 'complete' && (pts3A > 0 || pts3B > 0));
        const thirdWinnerId =
          thirdNode.w ??
          (isThirdFinal ? (pts3A >= pts3B ? thirdA.rosterId : thirdB.rosterId) : null);

        thirdPlaceGame = {
          week: champWeek,
          status: isThirdFinal
            ? 'final'
            : pts3A > 0 || pts3B > 0
              ? 'live'
              : 'scheduled',
          teamA: {
            rosterId: thirdA.rosterId,
            team: thirdA,
            points: pts3A,
            starters: m3A?.starters,
            startersPoints: m3A?.starters_points,
          },
          teamB: {
            rosterId: thirdB.rosterId,
            team: thirdB,
            points: pts3B,
            starters: m3B?.starters,
            startersPoints: m3B?.starters_points,
          },
          winnerRosterId: thirdWinnerId,
        };
      }
    }
  }

  return {
    leagueId,
    leagueName: league.name || 'Sleeper Fantasy League',
    season,
    totalRosters: league.total_rosters || sorted.length,
    playoffTeams,
    currentWeek,
    regularSeasonWeeks,
    status: league.status || 'in_season',
    teams: sorted,
    championshipGame,
    thirdPlaceGame,
    winnersBracket,
    losersBracket,
    tradedPicks,
    isLive: true,
    lastSyncedAt: syncedAt,
  };
}

export async function fetchSleeperMatchups(
  leagueId: string,
  week: number,
  teams: LeagueTeam[]
): Promise<HeadToHeadMatchup[]> {
  const rawMatchups = await fetchJson<SleeperMatchup[]>(
    `${SLEEPER_BASE}/league/${leagueId.trim()}/matchups/${week}`
  );

  if (!rawMatchups || rawMatchups.length === 0) {
    return [];
  }

  const teamByRoster = new Map<number, LeagueTeam>();
  for (const team of teams) {
    teamByRoster.set(team.rosterId, team);
  }

  const grouped = new Map<number, SleeperMatchup[]>();
  const unassigned: SleeperMatchup[] = [];

  for (const entry of rawMatchups) {
    if (entry.matchup_id === null || entry.matchup_id === undefined) {
      unassigned.push(entry);
      continue;
    }
    const existing = grouped.get(entry.matchup_id) ?? [];
    existing.push(entry);
    grouped.set(entry.matchup_id, existing);
  }

  const fallbackTeam = (rosterId: number): LeagueTeam => ({
    rosterId,
    ownerId: `roster-${rosterId}`,
    teamName: `Team ${rosterId}`,
    ownerName: `Roster ${rosterId}`,
    avatarUrl: null,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    playoffSeed: rosterId,
  });

  const result: HeadToHeadMatchup[] = [];

  const sortedMatchupIds = Array.from(grouped.keys()).sort((a, b) => a - b);
  for (const matchupId of sortedMatchupIds) {
    const pair = grouped.get(matchupId)!;
    const sideA = pair[0];
    const sideB = pair[1] ?? null;

    result.push({
      matchupId,
      week,
      teamA: {
        rosterId: sideA.roster_id,
        team: teamByRoster.get(sideA.roster_id) ?? fallbackTeam(sideA.roster_id),
        points: Number((sideA.custom_points ?? sideA.points ?? 0).toFixed(2)),
        starters: sideA.starters,
        startersPoints: sideA.starters_points,
      },
      teamB: sideB
        ? {
            rosterId: sideB.roster_id,
            team: teamByRoster.get(sideB.roster_id) ?? fallbackTeam(sideB.roster_id),
            points: Number((sideB.custom_points ?? sideB.points ?? 0).toFixed(2)),
            starters: sideB.starters,
            startersPoints: sideB.starters_points,
          }
        : null,
    });
  }

  for (const bye of unassigned) {
    result.push({
      matchupId: 100 + bye.roster_id,
      week,
      teamA: {
        rosterId: bye.roster_id,
        team: teamByRoster.get(bye.roster_id) ?? fallbackTeam(bye.roster_id),
        points: Number((bye.custom_points ?? bye.points ?? 0).toFixed(2)),
        starters: bye.starters,
        startersPoints: bye.starters_points,
      },
      teamB: null,
    });
  }

  return result;
}
