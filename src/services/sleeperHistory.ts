import {
  ACTIVE_MANAGERS,
  findActiveManagerByIdOrName,
  resolveCustomManagerAvatar,
} from '../data/managers';
import type {
  SleeperDraftArchive,
  SleeperDraftPickView,
  SleeperHeadToHeadCell,
  SleeperHeadToHeadOwner,
  SleeperHistoryBundle,
  SleeperMatchup,
  SleeperRoster,
  SleeperUser,
} from '../types';

const SLEEPER_BASE = 'https://api.sleeper.app/v1';

// Earlier PGA Sleeper league (2025 + chained 2024 season). Merged automatically with current league.
export const LEGACY_SLEEPER_LEAGUE_IDS = ['1180951504836325376'];

// Inactive / former owners from the 2024–2025 Sleeper seasons mapped to official Win List names.
const LEGACY_INACTIVE_OWNERS: Record<string, string> = {
  '650871022131724288': 'Jordan Ware',
  '735288527176200192': 'Joey Lomeli',
  '999183636035489792': 'Chris (CeeDeez Nuts)',
  '737160807917453312': 'Johnny Red',
  '962548832078823424': 'Jacob Summerfield',
  '997032439392329728': 'Wyatt Hume',
  '1008530389201268736': 'Corde',
  '1151975934401159168': 'Jerry Ratchford',
  '1151987073788866560': 'Zay Daniels',
};

interface RawSleeperLeagueNode {
  league_id: string;
  previous_league_id?: string | null;
  season: string;
  name: string;
  status: string;
  settings?: {
    playoff_week_start?: number;
    leg?: number;
  };
}

interface RawSleeperDraft {
  draft_id: string;
  season: string;
  type: string;
  status: string;
  settings?: {
    rounds?: number;
    teams?: number;
  };
  metadata?: {
    name?: string;
  };
}

interface RawSleeperDraftPick {
  pick_no: number;
  round: number;
  draft_slot: number;
  player_id: string;
  picked_by: string;
  roster_id: number;
  is_keeper: boolean | null;
  metadata?: {
    first_name?: string;
    last_name?: string;
    position?: string;
    team?: string;
    team_abbr?: string;
  };
}

const historyCache = new Map<string, SleeperHistoryBundle>();

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Sleeper API error (${res.status}) while loading history.`);
  }
  return (await res.json()) as T;
}

function formatStreak(results: ('W' | 'L' | 'T')[]): string {
  if (results.length === 0) return '—';
  const last = results[results.length - 1];
  let count = 0;
  for (let i = results.length - 1; i >= 0; i -= 1) {
    if (results[i] === last) count += 1;
    else break;
  }
  return `${last}${count}`;
}

interface ResolvedOwner {
  canonicalId: string;
  name: string;
  teamName: string;
  avatarUrl: string | null;
  isActive: boolean;
}

function resolveCanonicalOwner(ownerId: string, user?: SleeperUser): ResolvedOwner {
  // Check active PGA roster first (automatically merges Sierra's 2024-2025 and 2026 IDs!)
  const activeMatch = findActiveManagerByIdOrName(ownerId);
  if (activeMatch) {
    return {
      canonicalId: activeMatch.id,
      name: activeMatch.name,
      teamName: activeMatch.teamName,
      avatarUrl: activeMatch.avatar || null,
      isActive: true,
    };
  }

  const knownInactiveName = LEGACY_INACTIVE_OWNERS[ownerId];
  const rawTeam = user?.metadata?.team_name?.trim() || '';
  const rawDisplay = user?.display_name?.trim() || '';
  const name = knownInactiveName || rawDisplay || rawTeam || 'Former Owner';
  const teamName = rawTeam || rawDisplay || name;
  const avatarUrl = resolveCustomManagerAvatar(teamName, rawDisplay, user?.username, ownerId);

  return {
    canonicalId: `inactive-${ownerId}`,
    name,
    teamName,
    avatarUrl,
    isActive: false,
  };
}

interface PairGame {
  season: number;
  week: number;
  ownerA: string;
  scoreA: number;
  ownerB: string;
  scoreB: number;
}

/**
 * Walks Sleeper's previous_league_id chains for the current league + earlier PGA Sleeper league
 * (2024–present). Stores head-to-head games involving at least one ACTIVE owner (active vs active
 * and active vs inactive — never inactive vs inactive). Keeps all completed draft boards.
 */
export async function fetchSleeperHistoryBundle(
  rootLeagueId: string,
  forceRefresh = false
): Promise<SleeperHistoryBundle> {
  const cleaned = rootLeagueId.trim();
  if (!cleaned || !/^\d+$/.test(cleaned)) {
    throw new Error('Connect a valid numeric Sleeper League ID to load history.');
  }

  const seedIds = Array.from(new Set([cleaned, ...LEGACY_SLEEPER_LEAGUE_IDS]));
  const cacheKey = seedIds.join('|');

  if (!forceRefresh && historyCache.has(cacheKey)) {
    return historyCache.get(cacheKey)!;
  }

  const leagueNodes: RawSleeperLeagueNode[] = [];
  const seenLeagueIds = new Set<string>();

  for (const seed of seedIds) {
    let cursor: string | null = seed;
    for (let depth = 0; depth < 12 && cursor && !seenLeagueIds.has(cursor); depth += 1) {
      seenLeagueIds.add(cursor);
      const node: RawSleeperLeagueNode | null = await fetchJson<RawSleeperLeagueNode>(
        `${SLEEPER_BASE}/league/${cursor}`
      ).catch(() => null);
      if (!node?.league_id) break;
      leagueNodes.push(node);
      const prev: string | null | undefined = node.previous_league_id;
      cursor = prev && prev !== '0' && /^\d+$/.test(prev) ? prev : null;
    }
  }

  // Chronological order (oldest → newest) so streaks and latest team names are accurate
  const chronological = [...leagueNodes].sort(
    (a, b) => Number(a.season) - Number(b.season)
  );

  const ownersMap = new Map<
    string,
    {
      ownerId: string;
      name: string;
      teamName: string;
      avatarUrl: string | null;
      isActive: boolean;
      totalWins: number;
      totalLosses: number;
      totalTies: number;
      totalPointsFor: number;
      totalPointsAgainst: number;
    }
  >();

  // Seed all 10 active owners so everyone appears consistently even with 0 prior games
  for (const m of ACTIVE_MANAGERS) {
    ownersMap.set(m.id, {
      ownerId: m.id,
      name: m.name,
      teamName: m.teamName,
      avatarUrl: m.avatar || null,
      isActive: true,
      totalWins: 0,
      totalLosses: 0,
      totalTies: 0,
      totalPointsFor: 0,
      totalPointsAgainst: 0,
    });
  }

  const ensureOwner = (rawOwnerId: string, user?: SleeperUser) => {
    const info = resolveCanonicalOwner(rawOwnerId, user);
    const existing = ownersMap.get(info.canonicalId);
    if (!existing) {
      const created = {
        ownerId: info.canonicalId,
        name: info.name,
        teamName: info.teamName,
        avatarUrl: info.avatarUrl,
        isActive: info.isActive,
        totalWins: 0,
        totalLosses: 0,
        totalTies: 0,
        totalPointsFor: 0,
        totalPointsAgainst: 0,
      };
      ownersMap.set(info.canonicalId, created);
      return created;
    }
    if (!info.isActive && info.teamName && info.teamName !== 'Former Owner') {
      existing.teamName = info.teamName;
    }
    return existing;
  };

  const allGames: PairGame[] = [];
  const drafts: SleeperDraftArchive[] = [];

  for (const league of chronological) {
    const seasonNum = Number(league.season);
    const [users, rosters, rawDrafts] = await Promise.all([
      fetchJson<SleeperUser[]>(`${SLEEPER_BASE}/league/${league.league_id}/users`).catch(() => []),
      fetchJson<SleeperRoster[]>(`${SLEEPER_BASE}/league/${league.league_id}/rosters`).catch(() => []),
      fetchJson<RawSleeperDraft[]>(`${SLEEPER_BASE}/league/${league.league_id}/drafts`).catch(() => []),
    ]);

    const userById = new Map<string, SleeperUser>();
    for (const u of users) userById.set(u.user_id, u);

    const canonicalByRosterId = new Map<number, string>();
    for (const r of rosters) {
      const rawOwnerId = r.owner_id || `roster-${league.season}-${r.roster_id}`;
      const ownerRecord = ensureOwner(
        rawOwnerId,
        r.owner_id ? userById.get(r.owner_id) : undefined
      );
      canonicalByRosterId.set(r.roster_id, ownerRecord.ownerId);
    }

    const weekNums = Array.from({ length: 17 }, (_, i) => i + 1);
    const weeklyResponses = await Promise.all(
      weekNums.map((week) =>
        fetchJson<SleeperMatchup[]>(
          `${SLEEPER_BASE}/league/${league.league_id}/matchups/${week}`
        )
          .then((list) => ({ week, list }))
          .catch(() => ({ week, list: [] as SleeperMatchup[] }))
      )
    );

    for (const { week, list } of weeklyResponses) {
      if (!Array.isArray(list) || list.length === 0) continue;
      const grouped = new Map<number, SleeperMatchup[]>();
      for (const m of list) {
        if (m.matchup_id === null || m.matchup_id === undefined) continue;
        const arr = grouped.get(m.matchup_id) ?? [];
        arr.push(m);
        grouped.set(m.matchup_id, arr);
      }

      for (const sides of grouped.values()) {
        if (sides.length < 2) continue;
        const [a, b] = sides;
        const scoreA = Number((a.custom_points ?? a.points ?? 0).toFixed(2));
        const scoreB = Number((b.custom_points ?? b.points ?? 0).toFixed(2));
        if (scoreA === 0 && scoreB === 0) continue;

        const ownerA = canonicalByRosterId.get(a.roster_id);
        const ownerB = canonicalByRosterId.get(b.roster_id);
        if (!ownerA || !ownerB || ownerA === ownerB) continue;

        // Only keep matchups where at least one manager is currently ACTIVE (never inactive vs inactive!)
        const activeA = ownersMap.get(ownerA)?.isActive ?? false;
        const activeB = ownersMap.get(ownerB)?.isActive ?? false;
        if (!activeA && !activeB) continue;

        allGames.push({
          season: seasonNum,
          week,
          ownerA,
          scoreA,
          ownerB,
          scoreB,
        });
      }
    }

    // Load completed drafts for this season
    for (const d of rawDrafts) {
      if (!d?.draft_id) continue;
      const rawPicks = await fetchJson<RawSleeperDraftPick[]>(
        `${SLEEPER_BASE}/draft/${d.draft_id}/picks`
      ).catch(() => []);
      if (!Array.isArray(rawPicks) || rawPicks.length === 0) continue;

      const rounds = Number(d.settings?.rounds ?? 0) || Math.max(...rawPicks.map((p) => p.round));
      const isStartup = rounds >= 20;

      const picks: SleeperDraftPickView[] = rawPicks
        .sort((x, y) => x.pick_no - y.pick_no)
        .map((p) => {
          const rawOid = p.picked_by || `roster-${p.roster_id}`;
          const info = resolveCanonicalOwner(rawOid, userById.get(rawOid));
          const first = p.metadata?.first_name?.trim() ?? '';
          const last = p.metadata?.last_name?.trim() ?? '';
          const position = p.metadata?.position?.trim() || '—';
          const nflTeam = p.metadata?.team?.trim() || p.metadata?.team_abbr?.trim() || 'FA';
          const playerName =
            first || last
              ? `${first} ${last}`.trim()
              : position === 'DEF'
                ? `${p.player_id} Defense`
                : `Player ${p.player_id}`;

          return {
            pickNo: p.pick_no,
            round: p.round,
            draftSlot: p.draft_slot,
            playerId: p.player_id,
            playerName,
            position,
            nflTeam,
            ownerId: info.canonicalId,
            ownerName: info.name,
            teamName: info.teamName,
            isKeeper: Boolean(p.is_keeper),
          };
        });

      drafts.push({
        draftId: d.draft_id,
        season: Number(d.season) || seasonNum,
        type: d.type || 'snake',
        rounds,
        status: d.status || 'complete',
        label: isStartup
          ? `${d.season || seasonNum} Startup Draft`
          : `${d.season || seasonNum} Draft`,
        isStartup,
        picks,
      });
    }
  }

  allGames.sort((x, y) => x.season - y.season || x.week - y.week);

  const pairResults = new Map<string, ('W' | 'L' | 'T')[]>();
  const versusMap = new Map<string, Record<string, SleeperHeadToHeadCell>>();
  for (const ownerId of ownersMap.keys()) {
    versusMap.set(ownerId, {});
  }

  const recordOutcome = (
    me: string,
    opp: string,
    myScore: number,
    oppScore: number
  ) => {
    const meEntry = ownersMap.get(me);
    const myVersus = versusMap.get(me);
    if (!meEntry || !myVersus) return;

    const cell =
      myVersus[opp] ??
      (myVersus[opp] = {
        wins: 0,
        losses: 0,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        streak: '—',
      });

    const outcome: 'W' | 'L' | 'T' =
      myScore > oppScore ? 'W' : myScore < oppScore ? 'L' : 'T';

    if (outcome === 'W') {
      cell.wins += 1;
      meEntry.totalWins += 1;
    } else if (outcome === 'L') {
      cell.losses += 1;
      meEntry.totalLosses += 1;
    } else {
      cell.ties += 1;
      meEntry.totalTies += 1;
    }

    cell.pointsFor = Number((cell.pointsFor + myScore).toFixed(2));
    cell.pointsAgainst = Number((cell.pointsAgainst + oppScore).toFixed(2));
    meEntry.totalPointsFor = Number((meEntry.totalPointsFor + myScore).toFixed(2));
    meEntry.totalPointsAgainst = Number((meEntry.totalPointsAgainst + oppScore).toFixed(2));

    const key = `${me}::${opp}`;
    const list = pairResults.get(key) ?? [];
    list.push(outcome);
    pairResults.set(key, list);

    cell.streak = formatStreak(list);
    cell.lastResult = outcome;
    cell.lastScore = `${myScore.toFixed(2)}–${oppScore.toFixed(2)}`;
  };

  for (const g of allGames) {
    recordOutcome(g.ownerA, g.ownerB, g.scoreA, g.scoreB);
    recordOutcome(g.ownerB, g.ownerA, g.scoreB, g.scoreA);
  }

  const owners: SleeperHeadToHeadOwner[] = Array.from(ownersMap.values())
    .map((o) => ({
      ...o,
      versus: versusMap.get(o.ownerId) ?? {},
    }))
    .sort((a, b) => {
      if (a.isActive !== b.isActive) return Number(b.isActive) - Number(a.isActive);
      if (b.totalWins !== a.totalWins) return b.totalWins - a.totalWins;
      return b.totalPointsFor - a.totalPointsFor;
    });

  const sortedDrafts = drafts.sort((a, b) => {
    if (b.season !== a.season) return b.season - a.season;
    return Number(a.isStartup) - Number(b.isStartup);
  });

  const bundle: SleeperHistoryBundle = {
    seasons: chronological.map((c) => Number(c.season)).sort((a, b) => b - a),
    gamesCount: allGames.length,
    owners,
    drafts: sortedDrafts,
    loadedAt: new Date().toISOString(),
  };

  historyCache.set(cacheKey, bundle);
  return bundle;
}
