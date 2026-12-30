import type { ManagerCareerRow, SeasonHistoryRow } from '../types';

export interface HallOfFameInductee {
  id: string;
  name: string;
  nickname: string;
  classYear: number;
  subtitle: string;
  bio: string;
  bustImage: string;
  winListName: string;
}

export const OWNER_HOF_THRESHOLD = 25;

export const THE_VAULT_QUOTE = 'Stats are forever, excuses are not.';

// Inaugural Class of 2024 inductees — bronze bust portraits are displayed exclusively in the Owner HOF section.
export const HALL_OF_FAME_INDUCTEES: HallOfFameInductee[] = [
  {
    id: 'jj-knotts',
    name: 'Jonathan Knotts',
    nickname: 'JJ Knotts · “Big John”',
    classYear: 2024,
    subtitle: '2013 & 2014 Champion · Posthumous Inductee',
    bio: 'A founding force of the PGA, JJ Knotts — known at Glenville State as “Big John” — racked up 44 wins in just five seasons. His back-to-back titles in 2013 and 2014 are still talked about with reverence. A consistent contender with four division crowns in five years, he was a strategist, a competitor, and a brother to the league. From trips to WVU games to drawing up plays and testing them in Madden while dreaming of coaching on an NFL sideline together, football was always personal to him. After tearing his ACL twice in high school, he stayed close to the game he loved by joining the Glenville State football athletic staff. His passing in 2017 left a hole in our hearts, and out of respect, no season was held that year. As our first posthumous inductee into the Owner Hall of Fame, Big John’s place in the PGA is forever. A true legend.',
    bustImage: '/assets/hof/jj-knotts-bust.png',
    winListName: 'Jonathan Knotts',
  },
  {
    id: 'sierra-mauller',
    name: 'Sierra Mauller',
    nickname: 'Siebreezie',
    classYear: 2024,
    subtitle: '2019 & 2020 Champion · First Female Inductee',
    bio: 'A name synonymous with success, Siebreezie entered the Hall of Fame with 81 career wins (3rd all-time at induction) and has never backed down from any challenge. Her back-to-back titles in 2019 and 2020 proved her mettle, and with multiple 10+ win seasons plus three division crowns, her consistency is as dangerous as her ceiling. A trailblazer and fierce competitor, Sierra became the first female inductee into the Owner Hall of Fame.',
    bustImage: '/assets/hof/sierra-mauller-bust.png',
    winListName: 'Sierra Mauller',
  },
  {
    id: 'tyler-summerfield',
    name: 'Tyler Summerfield',
    nickname: 'Taylor Made',
    classYear: 2024,
    subtitle: '5-Time Champion · All-Time Wins Leader',
    bio: 'No one has defined excellence in the PGA like Taylor Made. Entering the Class of 2024 with 124 wins and 5 championships across 12 seasons, Tyler’s legacy is one of dominance. Ten division titles, eight 10+ win campaigns, and playoff appearances every single year — the heartbeat of the league and the definition of a dynasty. His 65-point Lifetime Score at induction (and still climbing) is a record that may never be broken.',
    bustImage: '/assets/hof/tyler-summerfield-bust.png',
    winListName: 'Tyler Summerfield',
  },
];

const INAUGURAL_CLASS_YEARS = new Map<string, number>(
  HALL_OF_FAME_INDUCTEES.map((ind) => [ind.winListName.toLowerCase(), ind.classYear])
);

export interface OwnerHofScoreBreakdown {
  championships: number;
  tenWinSeasons: number;
  playoffAppearances: number;
  seasonsPlayed: number;
  totalScore: number;
  isEligible: boolean;
  qualifiedYear: number | null;
  inductionClassYear: number | null;
  pointsNeeded: number;
}

function parseWinsFromRecord(record: string): number {
  const m = record.trim().match(/^(\d+)/);
  return m ? Number(m[1]) : 0;
}

function isFinalizedChampion(value: string): boolean {
  const cleaned = value.trim().toLowerCase();
  return Boolean(
    cleaned &&
      cleaned !== 'in progress' &&
      cleaned !== 'tbd' &&
      cleaned !== 'no season' &&
      cleaned !== 'no season played' &&
      cleaned !== '—'
  );
}

function textMatchesOwner(text: string, ownerName: string): boolean {
  const haystack = text.toLowerCase();
  const full = ownerName.toLowerCase().trim();
  if (!haystack || !full) return false;
  if (haystack.includes(full)) return true;

  // Handle common short/nickname references safely (avoid confusing the two Nathans)
  if (full === 'nathan crowther') {
    return haystack.includes('riot') && !haystack.includes('barker');
  }
  if (full === 'tyler summerfield') {
    return haystack.includes('taylor made') || haystack.includes('taylormade');
  }
  if (full === 'sierra mauller') {
    return haystack.includes('idontwannabehere') || haystack.includes('siebreezie');
  }
  if (full === 'herb vance') {
    return haystack.includes('hern dogs') || haystack.includes("didn't hear no bell");
  }
  if (full === 'rylee moore') {
    return haystack.includes('d3monst33ler');
  }
  if (full === 'brian glover') {
    return haystack.includes('batkins');
  }
  if (full === 'matt codd') {
    return haystack.includes('tankadelphia');
  }
  if (full === 'jake baelz') {
    return haystack.includes('jbaelz');
  }
  if (full === 'jaron oneal') {
    return haystack.includes('jimmyjon');
  }
  if (full === 'shannon horne') {
    return haystack.includes('shannon bananas');
  }
  return false;
}

export function getLatestCalculatedSeason(historyRows: SeasonHistoryRow[] = []): number {
  const years = historyRows
    .filter((r) => !r.isMemorialTribute)
    .map((r) => Number(r.year))
    .filter((y) => Number.isFinite(y) && y >= 2012);
  return years.length > 0 ? Math.max(2026, ...years) : 2026;
}

/**
 * Official PGA Owner Hall of Fame Lifetime Owner Score formula:
 * - 5 pts per Championship
 * - 3 pts per 10-win season
 * - 1 pt per Playoff Appearance
 * - 1 pt per Season Played
 * Threshold: 25+ points
 *
 * Walks seasons chronologically to record the exact year each owner first crosses
 * the 25-point threshold, and incorporates finalized future offseason rows from historyRows.
 */
export function computeOwnerHallOfFameScore(
  row: ManagerCareerRow,
  historyRows: SeasonHistoryRow[] = []
): OwnerHofScoreBreakdown {
  const championYearsInHistory = new Set<number>();
  const extraYearsInHistory = new Set<number>();

  for (const h of historyRows) {
    if (h.isMemorialTribute) continue;
    const yr = Number(h.year);
    if (!Number.isFinite(yr) || yr < 2012) continue;
    if (isFinalizedChampion(h.champion) && textMatchesOwner(h.champion, row.name)) {
      championYearsInHistory.add(yr);
    }
    if (yr > 2026 && isFinalizedChampion(h.champion)) {
      extraYearsInHistory.add(yr);
    }
  }

  const seasonYears = Array.from(
    new Set([
      ...Object.keys(row.seasons).map(Number).filter(Number.isFinite),
      ...championYearsInHistory,
    ])
  ).sort((a, b) => a - b);

  let championships = 0;
  let tenWinSeasons = 0;
  let playoffAppearances = 0;
  let seasonsPlayed = 0;
  let qualifiedYear: number | null = null;

  for (const yr of seasonYears) {
    const cell = row.seasons[yr];
    const wonInHistory = championYearsInHistory.has(yr);

    if (cell) {
      // Match the official Win List EXP column (includes played 2023 games, never counts memorial/paused season for 10-win/playoffs/rings).
      seasonsPlayed += 1;
      if (cell.tag !== 'memorial') {
        const wins = parseWinsFromRecord(cell.record);
        if (wins >= 10) {
          tenWinSeasons += 1;
        }
        if (cell.tag === 'playoffs' || cell.tag === 'champion' || wonInHistory) {
          playoffAppearances += 1;
        }
        if (cell.tag === 'champion' || wonInHistory) {
          championships += 1;
        }
      }
    } else if (wonInHistory) {
      // Newly added offseason championship season beyond the Win List spreadsheet
      if (extraYearsInHistory.has(yr)) {
        seasonsPlayed += 1;
      }
      playoffAppearances += 1;
      championships += 1;
    }

    const runningTotal =
      championships * 5 + tenWinSeasons * 3 + playoffAppearances + seasonsPlayed;

    if (qualifiedYear === null && runningTotal >= OWNER_HOF_THRESHOLD) {
      qualifiedYear = yr;
    }
  }

  const totalScore =
    championships * 5 + tenWinSeasons * 3 + playoffAppearances + seasonsPlayed;
  const inauguralYear = INAUGURAL_CLASS_YEARS.get(row.name.toLowerCase()) ?? null;
  const isEligible = totalScore >= OWNER_HOF_THRESHOLD;

  // Inaugural legends keep their official Class of 2024 plaque; any new qualifier takes the year they crossed 25+ pts.
  const inductionClassYear = inauguralYear ?? (isEligible ? qualifiedYear : null);

  return {
    championships,
    tenWinSeasons,
    playoffAppearances,
    seasonsPlayed,
    totalScore,
    isEligible,
    qualifiedYear,
    inductionClassYear,
    pointsNeeded: Math.max(0, OWNER_HOF_THRESHOLD - totalScore),
  };
}
