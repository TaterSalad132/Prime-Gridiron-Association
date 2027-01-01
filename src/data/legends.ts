import type { ManagerCareerRow, SeasonHistoryRow } from '../types';
import { DEFAULT_HISTORY_ROWS, OFFICIAL_WIN_LIST } from './mockLeague';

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
export const OWNER_HOF_MOTY_POINTS = 3;
export const OWNER_HOF_ROTY_POINTS = 2;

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

export interface RookieOfTheYearWinner {
  year: number;
  ownerName: string;
  record: string;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  isChampion: boolean;
  madePlayoffs: boolean;
  rookieClassSize: number;
  row: ManagerCareerRow;
}

export interface CalculatedMotySeason {
  year: number;
  ownerName: string;
  record: string;
  note: string;
  motyIndex?: number;
}

export interface ManagerOfTheYearWinner {
  year: number;
  ownerName: string;
  record: string;
  source: 'formula' | 'stats';
  note: string;
  motyIndex?: number;
  isChampion: boolean;
  row: ManagerCareerRow | null;
}

/**
 * Verified full-formula Sleeper MOTY regular-season results (Weeks 1–14, playoffs excluded):
 * 40% Regular Season Record · 35% Total PF · 15% YoY Improvement · 10% Roster Mgmt & Consistency.
 * Live Sleeper data overrides or extends these entries automatically when synced.
 */
export const VERIFIED_FORMULA_MOTY_SEASONS: CalculatedMotySeason[] = [
  {
    year: 2026,
    ownerName: 'Rylee Moore',
    record: '10-4',
    motyIndex: 83.1,
    note: 'MOTY Index 83.1 · 2,123.4 PF · +46% YoY · 82.5% Eff',
  },
];

export interface OwnerHofScoreBreakdown {
  championships: number;
  tenWinSeasons: number;
  managerOfTheYear: number;
  managerOfTheYearYears: number[];
  rookieOfTheYear: number;
  rookieOfTheYearYear: number | null;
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

function parseRecordStats(record: string): {
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
} {
  const parts = record
    .trim()
    .split('-')
    .map((p) => Number(p.trim()))
    .filter((n) => Number.isFinite(n));
  const wins = parts[0] ?? 0;
  const losses = parts[1] ?? 0;
  const ties = parts[2] ?? 0;
  const games = wins + losses + ties;
  const winPct = games > 0 ? (wins + ties * 0.5) / games : 0;
  return { wins, losses, ties, winPct };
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
  if (full === 'jonathan knotts') {
    return haystack.includes('jj knotts') || haystack.includes('big john');
  }
  if (full === 'nathan crowther') {
    return haystack.includes('riot') && !haystack.includes('barker');
  }
  if (full === 'tyler summerfield') {
    return haystack.includes('taylor made') || haystack.includes('taylormade');
  }
  if (full === 'sierra mauller') {
    return haystack.includes('idontwannabehere') || haystack.includes('siebreezie');
  }
  if (full === 'michael miller') {
    return haystack.includes('white trash');
  }
  if (full === 'herb vance') {
    return (
      haystack.includes('herbie') ||
      haystack.includes('hern dogs') ||
      haystack.includes("didn't hear no bell") ||
      haystack.includes('didnt hear no bell')
    );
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
 * Computes annual PGA Rookie of the Year (ROTY) winners from the official Win List,
 * retroactive back to the 2012 inaugural season.
 * Rules:
 * - A manager's rookie season is their first recorded season on the Win List.
 * - Paused/voided seasons (2017, 2023) and years with no rookies have no award winner.
 * - If a rookie wins the championship that year, they win ROTY automatically regardless
 *   of record; otherwise the rookie with the best record (win %, then wins, then playoffs) wins.
 */
export function computeRookieOfTheYearWinners(
  historyRows: SeasonHistoryRow[] = [],
  winList: ManagerCareerRow[] = OFFICIAL_WIN_LIST
): RookieOfTheYearWinner[] {
  const voidedYears = new Set<number>([2017, 2023]);
  const championsByYear = new Map<number, string>();

  for (const h of historyRows) {
    const yr = Number(h.year);
    if (!Number.isFinite(yr)) continue;
    const champLower = h.champion.trim().toLowerCase();
    if (
      h.isMemorialTribute ||
      champLower === 'no season' ||
      champLower === 'no season played'
    ) {
      voidedYears.add(yr);
      continue;
    }
    if (isFinalizedChampion(h.champion)) {
      championsByYear.set(yr, h.champion);
    }
  }

  const rookiesByYear = new Map<number, ManagerCareerRow[]>();

  for (const row of winList) {
    const years = Object.keys(row.seasons)
      .map(Number)
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    if (years.length === 0) continue;

    const firstYear = years[0];
    if (voidedYears.has(firstYear)) continue;
    const firstCell = row.seasons[firstYear];
    if (!firstCell || firstCell.tag === 'memorial') continue;

    const list = rookiesByYear.get(firstYear) ?? [];
    list.push(row);
    rookiesByYear.set(firstYear, list);
  }

  const winners: RookieOfTheYearWinner[] = [];

  for (const [year, rookies] of Array.from(rookiesByYear.entries()).sort((a, b) => a[0] - b[0])) {
    if (rookies.length === 0) continue;

    const historyChampText = championsByYear.get(year) ?? '';

    const scored = rookies.map((row) => {
      const cell = row.seasons[year];
      const stats = parseRecordStats(cell.record);
      const isChampion =
        cell.tag === 'champion' ||
        (Boolean(historyChampText) && textMatchesOwner(historyChampText, row.name));
      const madePlayoffs = isChampion || cell.tag === 'playoffs';

      return {
        year,
        ownerName: row.name,
        record: cell.record,
        wins: stats.wins,
        losses: stats.losses,
        ties: stats.ties,
        winPct: stats.winPct,
        isChampion,
        madePlayoffs,
        rookieClassSize: rookies.length,
        row,
      };
    });

    scored.sort((a, b) => {
      if (a.isChampion !== b.isChampion) return a.isChampion ? -1 : 1;
      if (Math.abs(b.winPct - a.winPct) > 1e-9) return b.winPct - a.winPct;
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (a.madePlayoffs !== b.madePlayoffs) return a.madePlayoffs ? -1 : 1;
      return a.ownerName.localeCompare(b.ownerName);
    });

    winners.push(scored[0]);
  }

  return winners;
}

export function getManagerRookieOfTheYear(
  ownerName: string,
  historyRows: SeasonHistoryRow[] = [],
  winList: ManagerCareerRow[] = OFFICIAL_WIN_LIST
): RookieOfTheYearWinner | undefined {
  const key = ownerName.trim().toLowerCase();
  if (!key) return undefined;
  return computeRookieOfTheYearWinners(historyRows, winList).find(
    (w) => w.ownerName.toLowerCase() === key
  );
}

function extractRecordFromText(text: string): string {
  const m = text.match(/(\d+-\d+(?:-\d+)?)/);
  return m ? m[1] : '';
}

/**
 * Computes annual PGA Manager of the Year (MOTY) winners (+3 HOF points each).
 * 100% mathematically calculated — never voted upon.
 * Rules:
 * - One winner per played season (no award in paused 2017 or voided 2023).
 * - Championship winners are eligible; multiple awards can be earned in the same season.
 * - Playoff results never factor into MOTY.
 * - 2026 & Sleeper-era seasons: 40% Regular Season Record · 35% Total PF · 15% YoY Improvement · 10% Roster Mgmt & Consistency.
 * - Historical archive seasons (2012–2025): regular-season standings & YoY stats (Regular Season #1 / best win%).
 */
export function computeManagerOfTheYearWinners(
  historyRows: SeasonHistoryRow[] = DEFAULT_HISTORY_ROWS,
  calculatedSeasons: CalculatedMotySeason[] = [],
  winList: ManagerCareerRow[] = OFFICIAL_WIN_LIST
): ManagerOfTheYearWinner[] {
  const effectiveHistory = historyRows.length > 0 ? historyRows : DEFAULT_HISTORY_ROWS;
  const voidedYears = new Set<number>([2017, 2023]);
  const historyByYear = new Map<number, SeasonHistoryRow>();

  for (const h of effectiveHistory) {
    const yr = Number(h.year);
    if (!Number.isFinite(yr)) continue;
    const champLower = h.champion.trim().toLowerCase();
    if (
      h.isMemorialTribute ||
      champLower === 'no season' ||
      champLower === 'no season played'
    ) {
      voidedYears.add(yr);
      continue;
    }
    historyByYear.set(yr, h);
  }

  const formulaByYear = new Map<number, CalculatedMotySeason>();
  for (const entry of VERIFIED_FORMULA_MOTY_SEASONS) {
    if (!voidedYears.has(entry.year) && entry.ownerName.trim()) {
      formulaByYear.set(entry.year, entry);
    }
  }
  for (const entry of calculatedSeasons) {
    if (!voidedYears.has(entry.year) && entry.ownerName.trim()) {
      formulaByYear.set(entry.year, entry);
    }
  }

  const allYears = new Set<number>();
  for (const row of winList) {
    for (const yrStr of Object.keys(row.seasons)) {
      const yr = Number(yrStr);
      if (Number.isFinite(yr) && !voidedYears.has(yr)) {
        allYears.add(yr);
      }
    }
  }
  for (const yr of formulaByYear.keys()) {
    if (!voidedYears.has(yr)) allYears.add(yr);
  }

  const winners: ManagerOfTheYearWinner[] = [];

  for (const year of Array.from(allYears).sort((a, b) => a - b)) {
    const hist = historyByYear.get(year);
    const formulaSeason = formulaByYear.get(year);

    if (formulaSeason) {
      const matchedRow =
        winList.find((r) => textMatchesOwner(formulaSeason.ownerName, r.name)) ?? null;
      const isChamp = Boolean(
        hist &&
          isFinalizedChampion(hist.champion) &&
          textMatchesOwner(hist.champion, matchedRow?.name || formulaSeason.ownerName)
      );
      winners.push({
        year,
        ownerName: matchedRow?.name || formulaSeason.ownerName.trim(),
        record:
          formulaSeason.record.trim() ||
          matchedRow?.seasons[year]?.record ||
          '—',
        source: 'formula',
        note: formulaSeason.note.trim() || '40/35/15/10 Regular-Season Formula',
        motyIndex: formulaSeason.motyIndex,
        isChampion: isChamp,
        row: matchedRow,
      });
      continue;
    }

    // 1. Prefer the official Regular Season #1 owner from historyRows (pure regular-season standings, zero playoff bias).
    let winnerRow: ManagerCareerRow | null = null;
    let record = '';
    if (hist?.regSeasonFirst && hist.regSeasonFirst.trim() !== '—') {
      winnerRow =
        winList.find((r) => textMatchesOwner(hist.regSeasonFirst, r.name)) ?? null;
      record = extractRecordFromText(hist.regSeasonFirst);
    }

    // 2. Fallback to highest win% on the Win List for that season if regSeasonFirst wasn't matched.
    if (!winnerRow) {
      const candidates = winList
        .filter((r) => r.seasons[year] && r.seasons[year].tag !== 'memorial')
        .map((r) => ({
          row: r,
          record: r.seasons[year].record,
          stats: parseRecordStats(r.seasons[year].record),
        }))
        .sort(
          (a, b) =>
            b.stats.winPct - a.stats.winPct ||
            b.stats.wins - a.stats.wins ||
            a.row.name.localeCompare(b.row.name)
        );
      if (candidates.length === 0) continue;
      winnerRow = candidates[0].row;
      record = candidates[0].record;
    }

    if (!record) {
      record = winnerRow.seasons[year]?.record ?? '—';
    }

    // Compute YoY regular-season trajectory note
    const prevYears = Object.keys(winnerRow.seasons)
      .map(Number)
      .filter((py) => Number.isFinite(py) && py < year && !voidedYears.has(py))
      .sort((a, b) => b - a);

    let note = 'Regular Season #1';
    if (prevYears.length > 0) {
      const prevStats = parseRecordStats(winnerRow.seasons[prevYears[0]].record);
      const currStats = parseRecordStats(record);
      const deltaPct = Math.round((currStats.winPct - prevStats.winPct) * 100);
      if (deltaPct >= 12) {
        note = `Regular Season #1 · +${deltaPct}% YoY jump`;
      }
    }

    const isChamp = Boolean(
      (winnerRow.seasons[year]?.tag === 'champion') ||
        (hist && isFinalizedChampion(hist.champion) && textMatchesOwner(hist.champion, winnerRow.name))
    );

    winners.push({
      year,
      ownerName: winnerRow.name,
      record,
      source: 'stats',
      note,
      isChampion: isChamp,
      row: winnerRow,
    });
  }

  return winners;
}

export function getManagerMotyAwards(
  ownerName: string,
  historyRows: SeasonHistoryRow[] = DEFAULT_HISTORY_ROWS,
  calculatedSeasons: CalculatedMotySeason[] = [],
  winList: ManagerCareerRow[] = OFFICIAL_WIN_LIST
): ManagerOfTheYearWinner[] {
  const key = ownerName.trim().toLowerCase();
  if (!key) return [];
  return computeManagerOfTheYearWinners(historyRows, calculatedSeasons, winList).filter(
    (w) => w.ownerName.toLowerCase() === key
  );
}

/**
 * Official PGA Owner Hall of Fame Lifetime Owner Score formula:
 * - 5 pts per Championship
 * - 3 pts per 10-win season
 * - 3 pts per Manager of the Year (MOTY)
 * - 2 pts for Rookie of the Year (ROTY)
 * - 1 pt per Playoff Appearance
 * - 1 pt per Season Played
 * Threshold: 25+ points
 *
 * Walks seasons chronologically to record the exact year each owner first crosses
 * the 25-point threshold, and incorporates future offseason rows and formula MOTY winners.
 */
export function computeOwnerHallOfFameScore(
  row: ManagerCareerRow,
  historyRows: SeasonHistoryRow[] = [],
  calculatedMotySeasons: CalculatedMotySeason[] = []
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

  const rotyAward = getManagerRookieOfTheYear(row.name, historyRows);
  const rotyYear = rotyAward?.year ?? null;

  const motyAwards = getManagerMotyAwards(row.name, historyRows, calculatedMotySeasons);
  const motyYearSet = new Set<number>(motyAwards.map((m) => m.year));

  const seasonYears = Array.from(
    new Set([
      ...Object.keys(row.seasons).map(Number).filter(Number.isFinite),
      ...championYearsInHistory,
      ...motyYearSet,
    ])
  ).sort((a, b) => a - b);

  let championships = 0;
  let tenWinSeasons = 0;
  let managerOfTheYear = 0;
  let rookieOfTheYear = 0;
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

    if (motyYearSet.has(yr)) {
      managerOfTheYear += 1;
    }

    if (rotyYear !== null && yr === rotyYear) {
      rookieOfTheYear = 1;
    }

    const runningTotal =
      championships * 5 +
      tenWinSeasons * 3 +
      managerOfTheYear * OWNER_HOF_MOTY_POINTS +
      rookieOfTheYear * OWNER_HOF_ROTY_POINTS +
      playoffAppearances +
      seasonsPlayed;

    if (qualifiedYear === null && runningTotal >= OWNER_HOF_THRESHOLD) {
      qualifiedYear = yr;
    }
  }

  const totalScore =
    championships * 5 +
    tenWinSeasons * 3 +
    managerOfTheYear * OWNER_HOF_MOTY_POINTS +
    rookieOfTheYear * OWNER_HOF_ROTY_POINTS +
    playoffAppearances +
    seasonsPlayed;
  const inauguralYear = INAUGURAL_CLASS_YEARS.get(row.name.toLowerCase()) ?? null;
  const isEligible = totalScore >= OWNER_HOF_THRESHOLD;

  // Inaugural legends keep their official Class of 2024 plaque; any new qualifier takes the year they crossed 25+ pts.
  const inductionClassYear = inauguralYear ?? (isEligible ? qualifiedYear : null);

  return {
    championships,
    tenWinSeasons,
    managerOfTheYear,
    managerOfTheYearYears: motyAwards.map((m) => m.year),
    rookieOfTheYear,
    rookieOfTheYearYear: rotyYear,
    playoffAppearances,
    seasonsPlayed,
    totalScore,
    isEligible,
    qualifiedYear,
    inductionClassYear,
    pointsNeeded: Math.max(0, OWNER_HOF_THRESHOLD - totalScore),
  };
}
