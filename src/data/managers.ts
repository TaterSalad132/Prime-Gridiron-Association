import type { ManagerCareerRow, SeasonHistoryRow } from '../types';

export interface ManagerCareerInfo {
  highlights?: string[];
}

export interface ActiveManagerProfile {
  id: string;
  name: string;
  teamName: string;
  avatar: string;
  greenJacketAvatar?: string;
  badge?: string;
  status?: 'active' | 'retired';
  winListName: string;
  career?: ManagerCareerInfo;
}

export const NATHAN_GREEN_JACKET_AVATAR =
  '/assets/managers/nathan-green-jacket.png?v=cream';
export const SIERRA_GREEN_JACKET_AVATAR =
  '/assets/aistudio/sierra_green_jacket_27cd06e0.png';

// Add each new champion's Green Jacket portrait here (keyed by manager id).
// The active defending champion automatically wears it everywhere on the site
// for the entire season they hold the Presidents Cup, while the prior champ
// automatically reverts to their standard avatar.
export const GREEN_JACKET_AVATAR_BY_MANAGER_ID: Record<string, string> = {
  'nathan-crowther': NATHAN_GREEN_JACKET_AVATAR,
  'sierra-mauller': SIERRA_GREEN_JACKET_AVATAR,
};

let activeDefendingChampionId: string | null = 'nathan-crowther';
let liveCrownedChampionId: string | null = null;

export const ACTIVE_MANAGERS: ActiveManagerProfile[] = [
  {
    id: 'sierra-mauller',
    name: 'Sierra Mauller',
    teamName: 'Idontwannabehere',
    avatar: '/assets/managers/sierra-mauller.png',
    greenJacketAvatar: SIERRA_GREEN_JACKET_AVATAR,
    badge: '2× Champion',
    winListName: 'Sierra Mauller',
    career: {
      highlights: [
        'Joined The PGA in 2016 (10 seasons played)',
        '2× Presidents Cup Champion (2019, 2020)',
        '2024 Regular Season #1 (13-3)',
        '#4 All-Time Single-Week Score (215.90)',
      ],
    },
  },
  {
    id: 'nathan-crowther',
    name: 'Nathan Crowther',
    teamName: 'Riot',
    avatar: '/assets/managers/nathan-crowther.png',
    greenJacketAvatar: NATHAN_GREEN_JACKET_AVATAR,
    badge: 'Defending Champ',
    winListName: 'Nathan Crowther',
    career: {
      highlights: [
        'Joined The PGA in 2025 (2 seasons played)',
        '2025 Presidents Cup Champion (Wearing the Green Jacket)',
        'Reached the Green Jacket Classic in first two seasons',
        '#2 & #3 All-Time Season High Points (2,310.90 & 2,257.94)',
        '#3 All-Time Single-Week Score (216.56)',
      ],
    },
  },
  {
    id: 'brian-glover',
    name: 'Brian Glover',
    teamName: 'Team Batkins',
    avatar: '/assets/managers/brian-glover.png',
    winListName: 'Brian Glover',
    career: {
      highlights: [
        'Joined The PGA in 2025 (2 seasons played)',
        '#2 All-Time Single-Week Score (219.14 · 2026)',
        '#4 & #5 All-Time Season High Points (2,220.92 & 2,203.30)',
      ],
    },
  },
  {
    id: 'herb-vance',
    name: 'Herb Vance',
    teamName: "I didn't hear no bell",
    avatar: '/assets/managers/herb-vance.png',
    badge: '2022 Champion',
    winListName: 'Herb Vance',
    career: {
      highlights: [
        'Joined The PGA in 2020 (7 seasons played)',
        '2022 Presidents Cup Champion (Hern Dogs · 10-7)',
      ],
    },
  },
  {
    id: 'rylee-moore',
    name: 'Rylee Moore',
    teamName: 'D3MONST33LER',
    avatar: '/assets/managers/rylee-moore.png',
    winListName: 'Rylee Moore',
    career: {
      highlights: [
        'Joined The PGA in 2023 (4 seasons played)',
        'Active 2026 playoff contender (10-5 through Week 16)',
      ],
    },
  },
  {
    id: 'tyler-summerfield',
    name: 'Tyler Summerfield',
    teamName: 'Taylor Made',
    avatar: '/assets/managers/tyler-summerfield.png',
    badge: '5× Champion',
    winListName: 'Tyler Summerfield',
    career: {
      highlights: [
        'Founding Commissioner (Since 2012 · 14 seasons played)',
        '5× Presidents Cup Champion (2012, 2015, 2016, 2018, 2024)',
        '8× Regular Season #1 (2012, 2014, 2016, 2018, 2019, 2020, 2022, 2025)',
        '#1 All-Time Single-Week Score (283.59 · Week 5, 2019)',
        '#1 All-Time Season High Points (2,598.42)',
      ],
    },
  },
  {
    id: 'shannon-horne',
    name: 'Shannon Horne',
    teamName: 'Shannon Bananas',
    avatar: '/assets/managers/shannon-horne.png',
    winListName: 'Shannon Horne',
    career: {
      highlights: ['Joined The PGA in 2023 (2 seasons played: 2023 & 2026)'],
    },
  },
  {
    id: 'jake-baelz',
    name: 'Jake Baelz',
    teamName: 'JBaelz',
    avatar: '/assets/managers/jake-baelz.png',
    winListName: 'Jake Baelz',
    career: {
      highlights: ['Joined The PGA in 2026 (Rookie season)'],
    },
  },
  {
    id: 'matt-codd',
    name: 'Matt Codd',
    teamName: 'Tankadelphia',
    avatar: '/assets/managers/matt-codd.png',
    winListName: 'Matt Codd',
    career: {
      highlights: ['Joined The PGA in 2025 (2 seasons played)'],
    },
  },
  {
    id: 'jaron-oneal',
    name: 'JaRon ONeal',
    teamName: 'Jimmyjonshwaaan',
    avatar: '/assets/managers/jaron-oneal.png',
    winListName: 'JaRon ONeal',
    career: {
      highlights: ['Joined The PGA in 2026 · Rookie playoff contender (10-6 through Week 16)'],
    },
  },
];

const SLEEPER_ID_TO_MANAGER_ID: Record<string, string> = {
  '469561697380593664': 'nathan-crowther',
  '608783225501851648': 'herb-vance',
  '650561290384809984': 'tyler-summerfield',
  '742521172561969152': 'jake-baelz',
  '963460039631577088': 'matt-codd',
  '999449921403105280': 'shannon-horne',
  '1126730643246837760': 'rylee-moore',
  '1259637337785106432': 'brian-glover',
  '1322202864356970496': 'jaron-oneal',
  '1358974410337325056': 'sierra-mauller',
  '934322010329649152': 'sierra-mauller',
};

const MANAGER_AVATAR_ALIASES: { managerId: string; match: string[]; avatar: string }[] = [
  { managerId: 'sierra-mauller', match: ['idontwannabehere', 'sierra mauller', 'sierra'], avatar: '/assets/managers/sierra-mauller.png' },
  { managerId: 'nathan-crowther', match: ['llriot', 'nathan crowther', 'nathan crowder', 'crowther', 'crowder', 'riot'], avatar: '/assets/managers/nathan-crowther.png' },
  { managerId: 'brian-glover', match: ['batkins331', 'team batkins', 'batkins', 'brian glover', 'glover'], avatar: '/assets/managers/brian-glover.png' },
  { managerId: 'herb-vance', match: ['herbievance', "i didn't hear no bell", 'i didnt hear no bell', 'didnt hear no bell', 'no bell', 'hern dogs', 'herb vance', 'herbie'], avatar: '/assets/managers/herb-vance.png' },
  { managerId: 'rylee-moore', match: ['d3monst33ler', 'demonsteeler', 'd3mon', 'rylee moore', 'rylee'], avatar: '/assets/managers/rylee-moore.png' },
  { managerId: 'tyler-summerfield', match: ['tatersalad132', 'taylor made', 'taylormade', 'tyler summerfield'], avatar: '/assets/managers/tyler-summerfield.png' },
  { managerId: 'shannon-horne', match: ['shannonhorne1', 'shannon bananas', 'shannon horne', 'shannon'], avatar: '/assets/managers/shannon-horne.png' },
  { managerId: 'jake-baelz', match: ['jbaelz9', 'jbaelz', 'jake baelz', 'baelz'], avatar: '/assets/managers/jake-baelz.png' },
  { managerId: 'matt-codd', match: ['mcodd25', 'tankadelphia', 'matt codd', 'codd'], avatar: '/assets/managers/matt-codd.png' },
  { managerId: 'jaron-oneal', match: ['jimmyjonshwaaaannnnn', 'jimmyjonshwaaan', 'jimmyjon', 'jaron oneal', 'jaron'], avatar: '/assets/managers/jaron-oneal.png' },
];

export function isGreenJacketAvatarUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return (
    url.includes('green-jacket') ||
    url.includes('green_jacket') ||
    Object.values(GREEN_JACKET_AVATAR_BY_MANAGER_ID).includes(url)
  );
}

/**
 * All manager portraits (including Nathan's and Sierra's Green Jacket portraits)
 * now use the unified warm cream (#ECE2C8) backdrop or transparent cutout.
 */
export function isDarkBackdropAvatarUrl(_url: string | null | undefined): boolean {
  return false;
}

function isPendingChampionLabel(raw: string | undefined | null): boolean {
  const champ = (raw ?? '').trim().toLowerCase();
  if (!champ || champ === '—' || champ === '-' || champ === 'n/a') return true;
  return (
    champ.includes('in progress') ||
    champ.includes('tbd') ||
    champ.includes('pending') ||
    champ.includes('no season') ||
    champ.includes('void') ||
    champ.includes('cancelled') ||
    champ.includes('canceled') ||
    /\bvs\.?\b/.test(champ)
  );
}

export function getDefendingChampionRow(
  historyRows: SeasonHistoryRow[]
): SeasonHistoryRow | undefined {
  return [...historyRows]
    .sort((a, b) => b.year - a.year)
    .find((row) => !row.isMemorialTribute && !isPendingChampionLabel(row.champion));
}

export function getDefendingChampionManager(
  historyRows: SeasonHistoryRow[]
): ActiveManagerProfile | undefined {
  const row = getDefendingChampionRow(historyRows);
  if (!row) return undefined;
  return findActiveManagerByIdOrName(row.champion);
}

export function syncDefendingChampionFromHistory(
  historyRows: SeasonHistoryRow[],
  liveCrownedQuery?: string | null
): string | null {
  if (liveCrownedQuery) {
    const liveChamp = findActiveManagerByIdOrName(liveCrownedQuery);
    liveCrownedChampionId = liveChamp?.id ?? null;
    if (liveCrownedChampionId) {
      activeDefendingChampionId = liveCrownedChampionId;
      return activeDefendingChampionId;
    }
  } else {
    liveCrownedChampionId = null;
  }

  const row = getDefendingChampionRow(historyRows);
  if (!row) {
    // Keep the current defending champion if history is temporarily empty/incomplete.
    return activeDefendingChampionId;
  }
  const champ = findActiveManagerByIdOrName(row.champion);
  activeDefendingChampionId = champ?.id ?? null;
  return activeDefendingChampionId;
}

function resolveDefendingChampionId(historyRows?: SeasonHistoryRow[]): string | null {
  if (liveCrownedChampionId) {
    return liveCrownedChampionId;
  }
  if (!historyRows || historyRows.length === 0) {
    return activeDefendingChampionId;
  }
  const row = getDefendingChampionRow(historyRows);
  if (!row) {
    return activeDefendingChampionId;
  }
  return findActiveManagerByIdOrName(row.champion)?.id ?? null;
}

function applyDefendingChampionAvatar(
  managerId: string,
  baseAvatar: string,
  defendingChampId?: string | null
): string {
  const champId =
    defendingChampId !== undefined ? defendingChampId : activeDefendingChampionId;
  if (champId && managerId === champId) {
    return GREEN_JACKET_AVATAR_BY_MANAGER_ID[managerId] || baseAvatar;
  }
  return baseAvatar;
}

export function getEffectiveManagerAvatar(
  manager: ActiveManagerProfile,
  historyRows?: SeasonHistoryRow[],
  forceGreenJacket = false
): string {
  const defendingChampId = resolveDefendingChampionId(historyRows);
  if (forceGreenJacket || (defendingChampId && manager.id === defendingChampId)) {
    return (
      manager.greenJacketAvatar ||
      GREEN_JACKET_AVATAR_BY_MANAGER_ID[manager.id] ||
      manager.avatar
    );
  }
  return manager.avatar;
}

export function findActiveManagerByIdOrName(query: string): ActiveManagerProfile | undefined {
  const lower = query.toLowerCase().trim();
  const bySleeperId = SLEEPER_ID_TO_MANAGER_ID[lower];
  if (bySleeperId) {
    return ACTIVE_MANAGERS.find((m) => m.id === bySleeperId);
  }
  const byAlias = MANAGER_AVATAR_ALIASES.find((entry) =>
    entry.match.some((alias) => lower.includes(alias))
  );
  if (byAlias && !lower.includes('nathan barker') && !lower.includes('barker')) {
    return ACTIVE_MANAGERS.find((m) => m.id === byAlias.managerId);
  }
  return ACTIVE_MANAGERS.find(
    (m) =>
      m.id === lower ||
      m.name.toLowerCase() === lower ||
      m.teamName.toLowerCase() === lower ||
      lower.includes(m.name.toLowerCase()) ||
      lower.includes(m.teamName.toLowerCase())
  );
}

export function resolveCustomManagerAvatarForHistory(
  historyRows: SeasonHistoryRow[] | undefined,
  ...hints: (string | null | undefined)[]
): string | null {
  const defendingChampId = historyRows
    ? resolveDefendingChampionId(historyRows)
    : undefined;

  for (const hint of hints) {
    if (hint && SLEEPER_ID_TO_MANAGER_ID[hint.trim()]) {
      const mId = SLEEPER_ID_TO_MANAGER_ID[hint.trim()];
      const entry = MANAGER_AVATAR_ALIASES.find((e) => e.managerId === mId);
      if (entry) {
        return applyDefendingChampionAvatar(entry.managerId, entry.avatar, defendingChampId);
      }
    }
  }

  const combined = hints
    .filter((h): h is string => Boolean(h && h.trim()))
    .map((h) => h.toLowerCase().trim())
    .join(' ');

  if (!combined) return null;

  // Never accidentally map retired Nathan Barker to defending champion Nathan Crowther
  if (combined.includes('nathan barker') || combined.includes('barker')) {
    return null;
  }

  for (const entry of MANAGER_AVATAR_ALIASES) {
    if (entry.match.some((alias) => combined.includes(alias))) {
      return applyDefendingChampionAvatar(entry.managerId, entry.avatar, defendingChampId);
    }
  }

  return null;
}

export function resolveCustomManagerAvatar(...hints: (string | null | undefined)[]): string | null {
  return resolveCustomManagerAvatarForHistory(undefined, ...hints);
}

export function buildProfileFromWinList(row: ManagerCareerRow): ActiveManagerProfile {
  const activeMatch = ACTIVE_MANAGERS.find(
    (m) => m.winListName.toLowerCase() === row.name.toLowerCase()
  );
  if (activeMatch) {
    return { ...activeMatch, status: 'active' };
  }

  const lower = row.name.toLowerCase();
  let badge: string | undefined;
  const highlights: string[] = [];

  if (lower.includes('jj knotts')) {
    badge = '2× Champion · Founding OG';
    highlights.push(
      'In Loving Memory · Founding OG Member of The PGA',
      '2× Presidents Cup Champion (2013, 2014)',
      '2013 Regular Season #1',
      'The 2017 season was paused in his honor'
    );
  } else if (lower.includes('michael miller')) {
    badge = '2021 Champion';
    highlights.push('2021 Presidents Cup Champion (White Trash)');
  } else if (lower.includes('nicoletta')) {
    badge = 'Namesake · Nicoletta Memorial';
    highlights.push(
      'Joined during the 2019 expansion draft at Primanti Bros. in Clarksburg, WV',
      'Finished 3–12 and quit right before the Spicy Chip Challenge toilet bowl, inspiring The Nicoletta Memorial meme trophy'
    );
  } else if (row.rings > 0) {
    badge = `${row.rings}× Champion`;
    highlights.push(
      `${row.rings}× Presidents Cup Champion`
    );
  }

  const recordedYears = Object.keys(row.seasons)
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const seasonCount = recordedYears.length || row.exp;
  const firstYr = recordedYears[0];
  const lastYr = recordedYears[recordedYears.length - 1];
  const spanText =
    firstYr && lastYr
      ? firstYr === lastYr
        ? `${firstYr}`
        : `${firstYr}–${lastYr}`
      : null;

  highlights.push(
    row.status === 'active'
      ? `Active PGA manager${firstYr ? ` since ${firstYr}` : ''} · ${seasonCount} ${seasonCount === 1 ? 'season' : 'seasons'}`
      : `PGA Alumni${spanText ? ` (${spanText})` : ''} · ${seasonCount} ${seasonCount === 1 ? 'season' : 'seasons'} (${row.record})`
  );

  return {
    id: `alumni-${row.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: row.name,
    teamName: row.name,
    avatar: '',
    badge,
    status: row.status,
    winListName: row.name,
    career: { highlights },
  };
}
