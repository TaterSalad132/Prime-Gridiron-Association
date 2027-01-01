import { calculateWinPct } from './sleeper';
import type { LeagueSnapshot, LeagueTeam, SleeperBracketMatchup } from '../types';

export interface FinalStandingEntry {
  rank: number;
  team: LeagueTeam;
  status: 'final' | 'live' | 'projected';
  finishLabel: string;
  scoreNote?: string;
  isChampion?: boolean;
}

export interface DraftPickSlot {
  round: 1 | 2 | 3;
  pickInRound: number;
  pickCode: string;
  originalTeam: LeagueTeam;
  ownerTeam: LeagueTeam;
  isTraded: boolean;
  isLocked: boolean;
  isChampionSlot: boolean;
  basisLabel: string;
}

export interface PostseasonBoardData {
  season: number;
  draftYear: number;
  isChampionLocked: boolean;
  isThirdPlaceLocked: boolean;
  isDraftOrderOfficial: boolean;
  assumedChampionRosterId: number | null;
  championshipFlipNote: string | null;
  standings: FinalStandingEntry[];
  rounds: Record<1 | 2 | 3, DraftPickSlot[]>;
}

function formatRecord(team: LeagueTeam): string {
  return team.ties > 0
    ? `${team.wins}-${team.losses}-${team.ties}`
    : `${team.wins}-${team.losses}`;
}

/**
 * PGA Rookie Draft Order:
 * Picks 1–8 are the non-finalist teams ordered by previous season's regular-season record
 * (worst record picks first; ties broken by lowest PF).
 * Picks 9 & 10 are always the Championship Game finalists: Runner-Up picks 9th, Champion picks 10th.
 */
function buildDraftBaseOrder(
  teams: LeagueTeam[],
  championRosterId: number | null,
  runnerUpRosterId: number | null
): LeagueTeam[] {
  const sortedWorstFirst = [...teams].sort((a, b) => {
    const pctDiff = calculateWinPct(a) - calculateWinPct(b);
    if (Math.abs(pctDiff) > 0.0001) return pctDiff;
    if (a.wins !== b.wins) return a.wins - b.wins;
    if (a.pointsFor !== b.pointsFor) return a.pointsFor - b.pointsFor;
    return b.pointsAgainst - a.pointsAgainst;
  });

  const nonFinalists = sortedWorstFirst.filter(
    (t) => t.rosterId !== championRosterId && t.rosterId !== runnerUpRosterId
  );
  const runnerUpTeam =
    runnerUpRosterId !== null
      ? sortedWorstFirst.find((t) => t.rosterId === runnerUpRosterId)
      : undefined;
  const champTeam =
    championRosterId !== null
      ? sortedWorstFirst.find((t) => t.rosterId === championRosterId)
      : undefined;

  if (runnerUpTeam) nonFinalists.push(runnerUpTeam);
  if (champTeam) nonFinalists.push(champTeam);
  return nonFinalists;
}

function findBracketNodeByPlace(
  bracket: SleeperBracketMatchup[] | undefined,
  place: number
): SleeperBracketMatchup | undefined {
  if (!bracket || bracket.length === 0) return undefined;
  return bracket.find((m) => m.p === place);
}

export function computePostseasonBoard(
  snapshot: LeagueSnapshot,
  crownedChampionRosterId: number | null,
  overrideChampRosterId?: number | null
): PostseasonBoardData | null {
  const teams = snapshot.teams;
  if (!teams || teams.length === 0) return null;

  const season = Number(snapshot.season) || new Date().getFullYear();
  const draftYear = season + 1;
  const teamByRoster = new Map<number, LeagueTeam>();
  for (const t of teams) {
    teamByRoster.set(t.rosterId, t);
  }

  const champGame = snapshot.championshipGame ?? null;
  const thirdGame = snapshot.thirdPlaceGame ?? null;
  const winnersBracket = snapshot.winnersBracket ?? [];
  const losersBracket = snapshot.losersBracket ?? [];

  // Determine whether the champion is officially locked (Sleeper final OR Commissioner Early Crown)
  const sleeperFinalChampId =
    champGame?.status === 'final' ? champGame.winnerRosterId : null;
  const lockedChampId = crownedChampionRosterId ?? sleeperFinalChampId ?? null;
  const isChampionLocked = lockedChampId !== null;

  // Determine assumed champion for live/preview display
  let assumedChampId: number | null = lockedChampId;
  if (assumedChampId === null && overrideChampRosterId) {
    assumedChampId = overrideChampRosterId;
  }
  if (assumedChampId === null && champGame) {
    const ptsA = champGame.teamA.points;
    const ptsB = champGame.teamB.points;
    if (ptsB > ptsA) {
      assumedChampId = champGame.teamB.rosterId;
    } else if (ptsA > ptsB) {
      assumedChampId = champGame.teamA.rosterId;
    } else {
      // Tie or 0-0 pre-kickoff: higher regular-season seed holds tiebreaker (Art. 6.7)
      assumedChampId =
        champGame.teamA.team.playoffSeed <= champGame.teamB.team.playoffSeed
          ? champGame.teamA.rosterId
          : champGame.teamB.rosterId;
    }
  }

  // --- 1. FINAL STANDINGS (1st through Nth) ---
  const placedRosterIds = new Set<number>();
  const standingsByRank = new Map<number, FinalStandingEntry>();

  const placeTeam = (
    rank: number,
    rosterId: number | null | undefined,
    entry: Omit<FinalStandingEntry, 'rank' | 'team'>
  ) => {
    if (rosterId === null || rosterId === undefined) return;
    if (placedRosterIds.has(rosterId)) return;
    const team = teamByRoster.get(rosterId);
    if (!team) return;
    placedRosterIds.add(rosterId);
    standingsByRank.set(rank, { rank, team, ...entry });
  };

  // 1st & 2nd Place (Championship Game)
  if (champGame) {
    const winId = assumedChampId ?? champGame.teamA.rosterId;
    const loseId =
      winId === champGame.teamA.rosterId
        ? champGame.teamB.rosterId
        : champGame.teamA.rosterId;
    const winSide =
      winId === champGame.teamA.rosterId ? champGame.teamA : champGame.teamB;
    const loseSide =
      loseId === champGame.teamA.rosterId ? champGame.teamA : champGame.teamB;
    const hasScore = winSide.points > 0 || loseSide.points > 0;
    const scoreNote = hasScore
      ? `${winSide.points.toFixed(2)} – ${loseSide.points.toFixed(2)}`
      : undefined;
    const losingScoreNote = hasScore
      ? `${loseSide.points.toFixed(2)} – ${winSide.points.toFixed(2)}`
      : undefined;

    placeTeam(1, winId, {
      status: isChampionLocked ? 'final' : hasScore ? 'live' : 'projected',
      finishLabel: isChampionLocked
        ? 'Champion'
        : hasScore
          ? 'Leading Final'
          : 'Finalist',
      scoreNote,
      isChampion: isChampionLocked,
    });
    placeTeam(2, loseId, {
      status: isChampionLocked ? 'final' : hasScore ? 'live' : 'projected',
      finishLabel: isChampionLocked
        ? 'Runner-Up'
        : hasScore
          ? 'Trailing Final'
          : 'Finalist',
      scoreNote: losingScoreNote,
    });
  } else if (lockedChampId !== null) {
    placeTeam(1, lockedChampId, {
      status: 'final',
      finishLabel: 'Champion',
      isChampion: true,
    });
  }

  // 3rd & 4th Place (3rd-Place Game)
  let isThirdPlaceLocked = false;
  if (thirdGame) {
    const hasScore = thirdGame.teamA.points > 0 || thirdGame.teamB.points > 0;
    isThirdPlaceLocked = thirdGame.status === 'final' && thirdGame.winnerRosterId !== null;
    const winId =
      thirdGame.winnerRosterId ??
      (thirdGame.teamB.points > thirdGame.teamA.points
        ? thirdGame.teamB.rosterId
        : thirdGame.teamA.points > thirdGame.teamB.points
          ? thirdGame.teamA.rosterId
          : thirdGame.teamA.team.playoffSeed <= thirdGame.teamB.team.playoffSeed
            ? thirdGame.teamA.rosterId
            : thirdGame.teamB.rosterId);
    const loseId =
      winId === thirdGame.teamA.rosterId
        ? thirdGame.teamB.rosterId
        : thirdGame.teamA.rosterId;
    const winSide =
      winId === thirdGame.teamA.rosterId ? thirdGame.teamA : thirdGame.teamB;
    const loseSide =
      loseId === thirdGame.teamA.rosterId ? thirdGame.teamA : thirdGame.teamB;

    placeTeam(3, winId, {
      status: isThirdPlaceLocked ? 'final' : hasScore ? 'live' : 'projected',
      finishLabel: isThirdPlaceLocked
        ? '3rd Place'
        : hasScore
          ? 'Leading 3rd Pl.'
          : '3rd Place Game',
      scoreNote: hasScore
        ? `${winSide.points.toFixed(2)} – ${loseSide.points.toFixed(2)}`
        : undefined,
    });
    placeTeam(4, loseId, {
      status: isThirdPlaceLocked ? 'final' : hasScore ? 'live' : 'projected',
      finishLabel: isThirdPlaceLocked
        ? '4th Place'
        : hasScore
          ? 'Trailing 3rd Pl.'
          : '3rd Place Game',
      scoreNote: hasScore
        ? `${loseSide.points.toFixed(2)} – ${winSide.points.toFixed(2)}`
        : undefined,
    });
  } else {
    const thirdNode = findBracketNodeByPlace(winnersBracket, 3);
    if (thirdNode && thirdNode.w !== null && thirdNode.l !== null) {
      isThirdPlaceLocked = true;
      placeTeam(3, thirdNode.w, { status: 'final', finishLabel: '3rd Place' });
      placeTeam(4, thirdNode.l, { status: 'final', finishLabel: '4th Place' });
    }
  }

  // 5th & 6th Place (Playoff Consolation)
  const fifthNode = findBracketNodeByPlace(winnersBracket, 5);
  if (fifthNode && fifthNode.w !== null && fifthNode.l !== null) {
    placeTeam(5, fifthNode.w, { status: 'final', finishLabel: '5th Place' });
    placeTeam(6, fifthNode.l, { status: 'final', finishLabel: '6th Place' });
  }

  // 7th–10th Place (Losers / Consolation Bracket)
  const playoffCount = snapshot.playoffTeams || 6;
  const losersTop = findBracketNodeByPlace(losersBracket, 1);
  if (losersTop && losersTop.w !== null && losersTop.l !== null) {
    placeTeam(playoffCount + 1, losersTop.w, {
      status: 'final',
      finishLabel: 'Consolation Winner',
    });
    placeTeam(playoffCount + 2, losersTop.l, {
      status: 'final',
      finishLabel: 'Consolation',
    });
  }
  const losersBottom = findBracketNodeByPlace(losersBracket, 3);
  if (losersBottom && losersBottom.w !== null && losersBottom.l !== null) {
    placeTeam(playoffCount + 3, losersBottom.w, {
      status: 'final',
      finishLabel: 'Won Toilet Bowl',
    });
    placeTeam(playoffCount + 4, losersBottom.l, {
      status: 'final',
      finishLabel: 'Nicoletta Memorial',
    });
  }

  // Fill any unplaced teams in regular-season standings order
  const unplaced = [...teams]
    .filter((t) => !placedRosterIds.has(t.rosterId))
    .sort((a, b) => a.playoffSeed - b.playoffSeed);

  let nextRank = 1;
  for (const t of unplaced) {
    while (standingsByRank.has(nextRank)) {
      nextRank += 1;
    }
    standingsByRank.set(nextRank, {
      rank: nextRank,
      team: t,
      status: isChampionLocked ? 'final' : 'projected',
      finishLabel: `Seed #${t.playoffSeed}`,
    });
    placedRosterIds.add(t.rosterId);
  }

  const standings = Array.from(standingsByRank.values()).sort((a, b) => a.rank - b.rank);

  // --- 2. NEXT-SEASON DYNASTY ROOKIE DRAFT ORDER ---
  const assumedRunnerUpId: number | null = champGame
    ? assumedChampId === champGame.teamA.rosterId
      ? champGame.teamB.rosterId
      : champGame.teamA.rosterId
    : (standingsByRank.get(2)?.team.rosterId ?? null);

  const baseOrder = buildDraftBaseOrder(teams, assumedChampId, assumedRunnerUpId);

  // Check which slots are mathematically locked regardless of who wins the championship game
  let lockedSlotFlags: boolean[];
  let championshipFlipNote: string | null = null;

  if (isChampionLocked || !champGame) {
    lockedSlotFlags = baseOrder.map(() => isChampionLocked);
  } else {
    const orderIfA = buildDraftBaseOrder(
      teams,
      champGame.teamA.rosterId,
      champGame.teamB.rosterId
    );
    const orderIfB = buildDraftBaseOrder(
      teams,
      champGame.teamB.rosterId,
      champGame.teamA.rosterId
    );
    lockedSlotFlags = baseOrder.map((_, idx) => {
      return orderIfA[idx]?.rosterId === orderIfB[idx]?.rosterId;
    });

    const lockedCount = lockedSlotFlags.filter(Boolean).length;
    const altWinner =
      assumedChampId === champGame.teamA.rosterId
        ? champGame.teamB.team
        : champGame.teamA.team;
    const assumedWinner =
      assumedChampId === champGame.teamA.rosterId
        ? champGame.teamA.team
        : champGame.teamB.team;

    if (lockedCount < baseOrder.length) {
      championshipFlipNote = `Picks 1.01–1.${String(lockedCount).padStart(2, '0')} are locked. Winner of ${assumedWinner.teamName} vs. ${altWinner.teamName} picks 1.${String(baseOrder.length).padStart(2, '0')}; runner-up picks 1.${String(baseOrder.length - 1).padStart(2, '0')}.`;
    }
  }

  // Index traded picks for the upcoming draft year
  const tradedOwnerByKey = new Map<string, number>();
  for (const tp of snapshot.tradedPicks ?? []) {
    if (String(tp.season) === String(draftYear)) {
      tradedOwnerByKey.set(`${tp.round}:${tp.roster_id}`, tp.owner_id);
    }
  }

  const buildRound = (round: 1 | 2 | 3): DraftPickSlot[] =>
    baseOrder.map((originalTeam, idx) => {
      const pickInRound = idx + 1;
      const tradedOwnerRosterId = tradedOwnerByKey.get(`${round}:${originalTeam.rosterId}`);
      const ownerTeam =
        (tradedOwnerRosterId !== undefined ? teamByRoster.get(tradedOwnerRosterId) : undefined) ??
        originalTeam;
      const isTraded = ownerTeam.rosterId !== originalTeam.rosterId;
      const isChampionSlot = pickInRound === baseOrder.length;
      const isRunnerUpSlot = pickInRound === baseOrder.length - 1;
      const isLocked = lockedSlotFlags[idx] ?? false;

      let basisLabel = `${formatRecord(originalTeam)} · ${originalTeam.pointsFor.toFixed(2)} PF`;
      if (isChampionSlot && originalTeam.rosterId === assumedChampId) {
        basisLabel = isChampionLocked
          ? `${season} Champion`
          : `Proj. Champion (${formatRecord(originalTeam)})`;
      } else if (isRunnerUpSlot && originalTeam.rosterId === assumedRunnerUpId) {
        basisLabel = isChampionLocked
          ? `${season} Runner-Up`
          : `Proj. Runner-Up (${formatRecord(originalTeam)})`;
      }

      return {
        round,
        pickInRound,
        pickCode: `${round}.${String(pickInRound).padStart(2, '0')}`,
        originalTeam,
        ownerTeam,
        isTraded,
        isLocked,
        isChampionSlot,
        basisLabel,
      };
    });

  return {
    season,
    draftYear,
    isChampionLocked,
    isThirdPlaceLocked,
    isDraftOrderOfficial: isChampionLocked,
    assumedChampionRosterId: assumedChampId,
    championshipFlipNote,
    standings,
    rounds: {
      1: buildRound(1),
      2: buildRound(2),
      3: buildRound(3),
    },
  };
}
