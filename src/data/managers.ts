import type { ManagerCareerRow } from '../types';

export interface ManagerCareerInfo {
  highlights?: string[];
}

export interface ActiveManagerProfile {
  id: string;
  name: string;
  teamName: string;
  avatar: string;
  badge?: string;
  status?: 'active' | 'retired';
  winListName: string;
  career?: ManagerCareerInfo;
}

export const NATHAN_GREEN_JACKET_AVATAR =
  '/assets/managers/nathan-green-jacket.png';

export const ACTIVE_MANAGERS: ActiveManagerProfile[] = [
  {
    id: 'sierra-mauller',
    name: 'Sierra Mauller',
    teamName: 'Idontwannabehere',
    avatar: '/assets/managers/sierra-mauller.png',
    badge: '2× Champion',
    winListName: 'Sierra Mauller',
    career: {
      highlights: [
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
    badge: 'Defending Champ',
    winListName: 'Nathan Crowther',
    career: {
      highlights: [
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
      highlights: ['2022 Presidents Cup Champion (Hern Dogs · 10-7)'],
    },
  },
  {
    id: 'rylee-moore',
    name: 'Rylee Moore',
    teamName: 'D3MONST33LER',
    avatar: '/assets/managers/rylee-moore.png',
    winListName: 'Rylee Moore',
    career: {
      highlights: ['Active 2026 playoff contender (10-5 through Week 16)'],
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
        'Founding Commissioner (Est. 2012)',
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
      highlights: ['Active PGA competitor since 2022'],
    },
  },
  {
    id: 'jake-baelz',
    name: 'Jake Baelz',
    teamName: 'JBaelz',
    avatar: '/assets/managers/jake-baelz.png',
    winListName: 'Jake Baelz',
    career: {
      highlights: ['Joined The PGA in 2025'],
    },
  },
  {
    id: 'matt-codd',
    name: 'Matt Codd',
    teamName: 'Tankadelphia',
    avatar: '/assets/managers/matt-codd.png',
    winListName: 'Matt Codd',
    career: {
      highlights: ['Active PGA competitor since 2025'],
    },
  },
  {
    id: 'jaron-oneal',
    name: 'JaRon ONeal',
    teamName: 'Jimmyjonshwaaan',
    avatar: '/assets/managers/jaron-oneal.png',
    winListName: 'JaRon ONeal',
    career: {
      highlights: ['Rookie contender · 10-6 through Week 16 of 2026'],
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
  { managerId: 'nathan-crowther', match: ['llriot', 'nathan crowther', 'nathan crowder', 'crowther', 'crowder', 'riot'], avatar: NATHAN_GREEN_JACKET_AVATAR },
  { managerId: 'brian-glover', match: ['batkins331', 'team batkins', 'batkins', 'brian glover', 'glover'], avatar: '/assets/managers/brian-glover.png' },
  { managerId: 'herb-vance', match: ['herbievance', "i didn't hear no bell", 'i didnt hear no bell', 'didnt hear no bell', 'no bell', 'hern dogs', 'herb vance', 'herbie'], avatar: '/assets/managers/herb-vance.png' },
  { managerId: 'rylee-moore', match: ['d3monst33ler', 'demonsteeler', 'd3mon', 'rylee moore', 'rylee'], avatar: '/assets/managers/rylee-moore.png' },
  { managerId: 'tyler-summerfield', match: ['tatersalad132', 'taylor made', 'taylormade', 'tyler summerfield'], avatar: '/assets/managers/tyler-summerfield.png' },
  { managerId: 'shannon-horne', match: ['shannonhorne1', 'shannon bananas', 'shannon horne', 'shannon'], avatar: '/assets/managers/shannon-horne.png' },
  { managerId: 'jake-baelz', match: ['jbaelz9', 'jbaelz', 'jake baelz', 'baelz'], avatar: '/assets/managers/jake-baelz.png' },
  { managerId: 'matt-codd', match: ['mcodd25', 'tankadelphia', 'matt codd', 'codd'], avatar: '/assets/managers/matt-codd.png' },
  { managerId: 'jaron-oneal', match: ['jimmyjonshwaaaannnnn', 'jimmyjonshwaaan', 'jimmyjon', 'jaron oneal', 'jaron'], avatar: '/assets/managers/jaron-oneal.png' },
];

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

export function resolveCustomManagerAvatar(...hints: (string | null | undefined)[]): string | null {
  for (const hint of hints) {
    if (hint && SLEEPER_ID_TO_MANAGER_ID[hint.trim()]) {
      const mId = SLEEPER_ID_TO_MANAGER_ID[hint.trim()];
      const entry = MANAGER_AVATAR_ALIASES.find((e) => e.managerId === mId);
      if (entry) return entry.avatar;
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
      return entry.avatar;
    }
  }

  return null;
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
  } else if (row.rings > 0) {
    badge = `${row.rings}× Champion`;
    highlights.push(
      `${row.rings}× Presidents Cup Champion`
    );
  }

  highlights.push(
    row.status === 'active'
      ? `Active PGA manager · ${row.exp} ${row.exp === 1 ? 'season' : 'seasons'}`
      : `PGA Alumni · ${row.exp} ${row.exp === 1 ? 'season' : 'seasons'} (${row.record})`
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
