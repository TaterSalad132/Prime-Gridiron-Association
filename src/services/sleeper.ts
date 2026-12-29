import { resolveCustomManagerAvatar } from '../data/managers';
import type {
  HeadToHeadMatchup,
  LeagueSnapshot,
  LeagueTeam,
  SleeperLeague,
  SleeperMatchup,
  SleeperNFLState,
  SleeperRoster,
  SleeperUser,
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

export async function fetchSleeperLeagueSnapshot(rawLeagueId: string): Promise<LeagueSnapshot> {
  const leagueId = rawLeagueId.trim();
  if (!leagueId || !/^\d+$/.test(leagueId)) {
    throw new Error('Sleeper League IDs are numeric (for example, 104829384729182720).');
  }

  const [league, users, rosters, nflState] = await Promise.all([
    fetchJson<SleeperLeague>(`${SLEEPER_BASE}/league/${leagueId}`),
    fetchJson<SleeperUser[]>(`${SLEEPER_BASE}/league/${leagueId}/users`),
    fetchJson<SleeperRoster[]>(`${SLEEPER_BASE}/league/${leagueId}/rosters`),
    fetchNflState().catch(() => null),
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
    const wins = roster.settings?.wins ?? 0;
    const losses = roster.settings?.losses ?? 0;
    const ties = roster.settings?.ties ?? 0;

    return {
      rosterId: roster.roster_id,
      ownerId: roster.owner_id ?? `roster-${roster.roster_id}`,
      teamName: customTeamName || ownerDisplayName || `Team ${roster.roster_id}`,
      ownerName: ownerDisplayName,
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

  return {
    leagueId,
    leagueName: league.name || 'Sleeper Fantasy League',
    season: league.season || nflState?.season || String(new Date().getFullYear()),
    totalRosters: league.total_rosters || sorted.length,
    playoffTeams,
    currentWeek,
    regularSeasonWeeks,
    status: league.status || 'in_season',
    teams: sorted,
    isLive: true,
    lastSyncedAt: new Date().toISOString(),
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
