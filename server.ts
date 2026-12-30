import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DEFAULT_LEAGUE_ID =
  (process.env.VITE_SLEEPER_LEAGUE_ID ?? '').trim().match(/^\d{5,32}$/)?.[0] ??
  '1302684360348016640';

const DATA_DIR = path.join(__dirname, '.data');
const COLUMNS_FILE = path.join(DATA_DIR, 'chad-blitz-columns.json');
const EASTERN_TZ = 'America/New_York';
const GEMINI_MODEL = 'gemini-helium';

const STADIUM_IMAGE = '/src/assets/images/banter_stadium_night_1798569858599.jpg';
const FOOTBALL_IMAGE = '/src/assets/images/banter_football_turf_1798569859523.jpg';

const KNOWN_PGA_OWNERS: Record<string, { name: string; teamFallback: string; note?: string }> = {
  '469561697380593664': {
    name: 'Nathan Crowther',
    teamFallback: 'Riot',
    note: '2025 defending Presidents Cup champion',
  },
  '608783225501851648': {
    name: 'Herb Vance',
    teamFallback: "I didn't hear no bell",
    note: '2022 champion',
  },
  '650561290384809984': {
    name: 'Tyler Summerfield',
    teamFallback: 'Taylor Made',
    note: 'Founding Commissioner, 5x champion (2012, 2015, 2016, 2018, 2024)',
  },
  '742521172561969152': {
    name: 'Jake Baelz',
    teamFallback: 'JBaelz',
    note: 'Philly rivalry with Matt Codd',
  },
  '963460039631577088': {
    name: 'Matt Codd',
    teamFallback: 'Tankadelphia',
    note: 'Philly rivalry with Jake Baelz',
  },
  '999449921403105280': {
    name: 'Shannon Horne',
    teamFallback: 'Shannon Bananas',
  },
  '1126730643246837760': {
    name: 'Rylee Moore',
    teamFallback: 'D3MONST33LER',
  },
  '1259637337785106432': {
    name: 'Brian Glover',
    teamFallback: 'Team Batkins',
  },
  '1322202864356970496': {
    name: 'JaRon ONeal',
    teamFallback: 'Jimmyjonshwaaan',
  },
  '1358974410337325056': {
    name: 'Sierra Mauller',
    teamFallback: 'Idontwannabehere',
    note: '2x champion (2019, 2020)',
  },
};

interface BanterSuperlative {
  label: string;
  winner: string;
  detail: string;
}

interface StoredBanterPost {
  id: string;
  season: number;
  week: string;
  title: string;
  date: string;
  author: string;
  readTime: string;
  excerpt: string;
  content: string[];
  coverImage?: string;
  coverAlt?: string;
  category?: 'weekly' | 'championship' | 'special';
  superlatives?: BanterSuperlative[];
  generatedAt?: string;
  sourceWeek?: number;
  autoScheduled?: boolean;
}

interface StoreState {
  lastAutoRunDateKey: string | null;
  lastError: string | null;
  columns: StoredBanterPost[];
}

interface SleeperNFLState {
  week: number;
  display_week?: number;
  season: string;
  season_type: string;
  leg?: number;
}

interface SleeperLeague {
  league_id: string;
  name: string;
  season: string;
  status: string;
  total_rosters: number;
  settings?: {
    playoff_teams?: number;
    playoff_week_start?: number;
    leg?: number;
  };
}

interface SleeperUser {
  user_id: string;
  display_name: string;
  username?: string;
  metadata?: {
    team_name?: string;
  };
}

interface SleeperRoster {
  roster_id: number;
  owner_id: string | null;
  settings?: {
    wins?: number;
    losses?: number;
    ties?: number;
    fpts?: number;
    fpts_decimal?: number;
    fpts_against?: number;
    fpts_against_decimal?: number;
    ppts?: number;
    ppts_decimal?: number;
  };
  metadata?: {
    streak?: string;
    record?: string;
  };
}

interface SleeperMatchup {
  roster_id: number;
  matchup_id: number | null;
  points: number | null;
  custom_points?: number | null;
}

interface SleeperTransaction {
  type: string;
  status: string;
  roster_ids?: number[];
  adds?: Record<string, number> | null;
  drops?: Record<string, number> | null;
  settings?: {
    waiver_bid?: number;
  } | null;
  draft_picks?: unknown[];
}

interface TeamSummary {
  rosterId: number;
  ownerId: string;
  ownerName: string;
  teamName: string;
  note?: string;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  streak: string;
  seed: number;
}

interface MatchupSummary {
  matchupId: number;
  teamA: string;
  scoreA: number;
  teamB: string | null;
  scoreB: number | null;
  margin: number | null;
}

interface SleeperBrief {
  leagueId: string;
  leagueName: string;
  season: number;
  seasonType: string;
  leagueStatus: string;
  targetWeek: number;
  playoffWeekStart: number;
  playoffTeams: number;
  isPlayoffs: boolean;
  isChampionshipWeek: boolean;
  teams: TeamSummary[];
  targetMatchups: MatchupSummary[];
  targetHasScores: boolean;
  completedWeek: number | null;
  completedMatchups: MatchupSummary[];
  transactionsSummary: {
    totalCompleted: number;
    trades: number;
    waivers: number;
    freeAgents: number;
    totalFaabSpent: number;
    draftPicksTraded: number;
    mostActiveTeams: { team: string; moves: number }[];
  };
}

interface EasternClock {
  weekday: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dateKey: string;
  displayDate: string;
}

function getEasternClock(date = new Date()): EasternClock {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: EASTERN_TZ,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const year = Number(get('year'));
  const month = Number(get('month'));
  const day = Number(get('day'));
  const rawHour = Number(get('hour'));
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(get('minute'));
  const weekday = get('weekday');
  const dateKey = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const displayDate = new Intl.DateTimeFormat('en-US', {
    timeZone: EASTERN_TZ,
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  return { weekday, year, month, day, hour, minute, dateKey, displayDate };
}

function computeNextWednesdayNoonIso(now = new Date()): string {
  // Scan forward hour-by-hour in UTC (max 8 days) to reliably handle EST/EDT DST transitions.
  const cursor = new Date(now.getTime());
  cursor.setUTCMinutes(0, 0, 0);
  cursor.setUTCHours(cursor.getUTCHours() + 1);

  for (let i = 0; i < 24 * 8; i += 1) {
    const et = getEasternClock(cursor);
    if (et.weekday === 'Wed' && et.hour === 12) {
      return cursor.toISOString();
    }
    cursor.setUTCHours(cursor.getUTCHours() + 1);
  }
  return new Date(now.getTime() + 7 * 24 * 3600 * 1000).toISOString();
}

function isGeminiConfigured(): boolean {
  const key = (process.env.GEMINI_API_KEY ?? '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getGenAIClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function readStore(): Promise<StoreState> {
  try {
    const raw = await fs.readFile(COLUMNS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    return {
      lastAutoRunDateKey:
        typeof parsed.lastAutoRunDateKey === 'string' ? parsed.lastAutoRunDateKey : null,
      lastError: typeof parsed.lastError === 'string' ? parsed.lastError : null,
      columns: Array.isArray(parsed.columns) ? parsed.columns : [],
    };
  } catch {
    return {
      lastAutoRunDateKey: null,
      lastError: null,
      columns: [],
    };
  }
}

async function writeStore(state: StoreState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${COLUMNS_FILE}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tempPath, COLUMNS_FILE);
}

function sleeperPoints(whole?: number, decimal?: number): number {
  const w = Number(whole ?? 0);
  const d = Number(decimal ?? 0);
  return Math.round((w + d / 100) * 100) / 100;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new Error(`Sleeper request failed (${res.status}) for ${url}`);
  }
  return (await res.json()) as T;
}

function buildMatchupSummaries(
  rawMatchups: SleeperMatchup[],
  teamByRosterId: Map<number, TeamSummary>
): MatchupSummary[] {
  const grouped = new Map<number, SleeperMatchup[]>();
  for (const m of rawMatchups) {
    if (m.matchup_id === null || m.matchup_id === undefined) continue;
    const list = grouped.get(m.matchup_id) ?? [];
    list.push(m);
    grouped.set(m.matchup_id, list);
  }

  const labelFor = (rosterId: number) => {
    const t = teamByRosterId.get(rosterId);
    if (!t) return `Roster #${rosterId}`;
    return `${t.teamName} (${t.ownerName}, ${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ''})`;
  };

  const summaries: MatchupSummary[] = [];
  for (const [matchupId, sides] of grouped.entries()) {
    const [a, b] = sides;
    if (!a) continue;
    const scoreA = Math.round(Number(a.custom_points ?? a.points ?? 0) * 100) / 100;
    if (!b) {
      summaries.push({
        matchupId,
        teamA: labelFor(a.roster_id),
        scoreA,
        teamB: null,
        scoreB: null,
        margin: null,
      });
      continue;
    }
    const scoreB = Math.round(Number(b.custom_points ?? b.points ?? 0) * 100) / 100;
    summaries.push({
      matchupId,
      teamA: labelFor(a.roster_id),
      scoreA,
      teamB: labelFor(b.roster_id),
      scoreB,
      margin: Math.round(Math.abs(scoreA - scoreB) * 100) / 100,
    });
  }
  return summaries.sort((x, y) => x.matchupId - y.matchupId);
}

async function fetchLiveSleeperBrief(
  leagueId: string,
  overrideWeek?: number
): Promise<SleeperBrief> {
  const base = `https://api.sleeper.app/v1/league/${leagueId}`;

  const [nflState, league, users, rosters] = await Promise.all([
    fetchJson<SleeperNFLState>('https://api.sleeper.app/v1/state/nfl'),
    fetchJson<SleeperLeague>(base),
    fetchJson<SleeperUser[]>(`${base}/users`),
    fetchJson<SleeperRoster[]>(`${base}/rosters`),
  ]);

  const rawWeek =
    overrideWeek ??
    (nflState.season_type === 'regular' || nflState.season_type === 'post'
      ? Number(nflState.display_week || nflState.week || league.settings?.leg || 1)
      : Number(league.settings?.leg || nflState.display_week || nflState.week || 1));

  const targetWeek = Math.min(18, Math.max(1, Math.trunc(rawWeek) || 1));
  const playoffWeekStart = Number(league.settings?.playoff_week_start ?? 15);
  const playoffTeams = Number(league.settings?.playoff_teams ?? 6);
  const season = Number(league.season || nflState.season || new Date().getFullYear());

  const userMap = new Map<string, SleeperUser>();
  for (const u of users) userMap.set(u.user_id, u);

  const unsortedTeams: TeamSummary[] = rosters.map((r) => {
    const u = r.owner_id ? userMap.get(r.owner_id) : undefined;
    const known = r.owner_id ? KNOWN_PGA_OWNERS[r.owner_id] : undefined;
    const teamName =
      u?.metadata?.team_name?.trim() ||
      known?.teamFallback ||
      u?.display_name ||
      `Team ${r.roster_id}`;
    const ownerName = known?.name || u?.display_name || `Manager ${r.roster_id}`;

    return {
      rosterId: r.roster_id,
      ownerId: r.owner_id ?? '',
      ownerName,
      teamName,
      note: known?.note,
      wins: Number(r.settings?.wins ?? 0),
      losses: Number(r.settings?.losses ?? 0),
      ties: Number(r.settings?.ties ?? 0),
      pointsFor: sleeperPoints(r.settings?.fpts, r.settings?.fpts_decimal),
      pointsAgainst: sleeperPoints(r.settings?.fpts_against, r.settings?.fpts_against_decimal),
      streak: r.metadata?.streak?.trim() || '',
      seed: 0,
    };
  });

  unsortedTeams.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.ties !== a.ties) return b.ties - a.ties;
    return b.pointsFor - a.pointsFor;
  });

  const teams = unsortedTeams.map((t, idx) => ({ ...t, seed: idx + 1 }));
  const teamByRosterId = new Map<number, TeamSummary>();
  for (const t of teams) teamByRosterId.set(t.rosterId, t);

  const [rawTargetMatchups, rawTransactions] = await Promise.all([
    fetchJson<SleeperMatchup[]>(`${base}/matchups/${targetWeek}`).catch(() => []),
    fetchJson<SleeperTransaction[]>(`${base}/transactions/${targetWeek}`).catch(() => []),
  ]);

  const targetMatchups = buildMatchupSummaries(rawTargetMatchups, teamByRosterId);
  const targetHasScores = targetMatchups.some(
    (m) => m.scoreA > 0 || (m.scoreB !== null && m.scoreB > 0)
  );

  // Wednesday noon typically sits after MNF wraps and Sleeper advances the week.
  // If the current week has no scores yet, also pull the just-completed previous week!
  let completedWeek: number | null = targetHasScores ? targetWeek : null;
  let completedMatchups: MatchupSummary[] = targetHasScores ? targetMatchups : [];

  if (!targetHasScores && targetWeek > 1) {
    const prevRaw = await fetchJson<SleeperMatchup[]>(
      `${base}/matchups/${targetWeek - 1}`
    ).catch(() => []);
    const prevSummaries = buildMatchupSummaries(prevRaw, teamByRosterId);
    if (prevSummaries.some((m) => m.scoreA > 0 || (m.scoreB !== null && m.scoreB > 0))) {
      completedWeek = targetWeek - 1;
      completedMatchups = prevSummaries;
    }
  }

  let trades = 0;
  let waivers = 0;
  let freeAgents = 0;
  let totalFaabSpent = 0;
  let draftPicksTraded = 0;
  const movesByRoster = new Map<number, number>();

  for (const tx of rawTransactions) {
    if (tx.status !== 'complete') continue;
    if (tx.type === 'trade') trades += 1;
    else if (tx.type === 'waiver') waivers += 1;
    else if (tx.type === 'free_agent') freeAgents += 1;
    if (tx.settings?.waiver_bid) totalFaabSpent += Number(tx.settings.waiver_bid);
    if (Array.isArray(tx.draft_picks)) draftPicksTraded += tx.draft_picks.length;
    for (const rid of tx.roster_ids ?? []) {
      movesByRoster.set(rid, (movesByRoster.get(rid) ?? 0) + 1);
    }
  }

  const mostActiveTeams = Array.from(movesByRoster.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([rid, moves]) => ({
      team: teamByRosterId.get(rid)?.teamName ?? `Roster #${rid}`,
      moves,
    }));

  const isPlayoffs = targetWeek >= playoffWeekStart;
  const isChampionshipWeek = targetWeek >= playoffWeekStart + 2;

  return {
    leagueId,
    leagueName: league.name || 'Professional Gridiron Association',
    season,
    seasonType: nflState.season_type || 'regular',
    leagueStatus: league.status || 'in_season',
    targetWeek,
    playoffWeekStart,
    playoffTeams,
    isPlayoffs,
    isChampionshipWeek,
    teams,
    targetMatchups,
    targetHasScores,
    completedWeek,
    completedMatchups,
    transactionsSummary: {
      totalCompleted: trades + waivers + freeAgents,
      trades,
      waivers,
      freeAgents,
      totalFaabSpent,
      draftPicksTraded,
      mostActiveTeams,
    },
  };
}

function buildChadPrompt(brief: SleeperBrief, dateLabel: string): string {
  const standingsLines = brief.teams
    .map(
      (t) =>
        `#${t.seed} ${t.teamName} (${t.ownerName}): ${t.wins}-${t.losses}${
          t.ties ? `-${t.ties}` : ''
        } | PF: ${t.pointsFor.toFixed(2)} | PA: ${t.pointsAgainst.toFixed(2)}${
          t.streak ? ` | Streak: ${t.streak}` : ''
        }${t.note ? ` | Note: ${t.note}` : ''}`
    )
    .join('\n');

  const formatMatchups = (list: MatchupSummary[]) =>
    list.length === 0
      ? 'No matchups reported.'
      : list
          .map((m) =>
            m.teamB
              ? `- Matchup ${m.matchupId}: ${m.teamA} [${m.scoreA.toFixed(2)}] vs ${m.teamB} [${(
                  m.scoreB ?? 0
                ).toFixed(2)}] (margin: ${(m.margin ?? 0).toFixed(2)})`
              : `- Matchup ${m.matchupId}: ${m.teamA} [${m.scoreA.toFixed(2)}] (BYE)`
          )
          .join('\n');

  const completedSection =
    brief.completedWeek && brief.completedWeek !== brief.targetWeek
      ? `JUST-COMPLETED WEEK ${brief.completedWeek} FINAL SCORES:\n${formatMatchups(
          brief.completedMatchups
        )}\n\nUPCOMING WEEK ${brief.targetWeek} MATCHUPS (not scored yet):\n${formatMatchups(
          brief.targetMatchups
        )}`
      : `WEEK ${brief.targetWeek} MATCHUPS (${
          brief.targetHasScores ? 'SCORES LIVE/FINAL' : 'NO SCORES YET'
        }):\n${formatMatchups(brief.targetMatchups)}`;

  const tx = brief.transactionsSummary;
  const activeMoves =
    tx.mostActiveTeams.length > 0
      ? tx.mostActiveTeams.map((x) => `${x.team} (${x.moves})`).join(', ')
      : 'Quiet wire this week.';

  return [
    `Date: Wednesday, ${dateLabel} (12:00 PM ET edition)`,
    `League: ${brief.leagueName} ("The PGA" · Motto: "A Tradition Unlike Any Other.… Just Louder")`,
    `Season: ${brief.season} | NFL Season Type: ${brief.seasonType} | Sleeper League Status: ${brief.leagueStatus}`,
    `Current Target Week: Week ${brief.targetWeek} (Playoffs start Week ${brief.playoffWeekStart}, ${brief.playoffTeams} playoff teams)`,
    brief.isChampionshipWeek
      ? 'Stage: Green Jacket Classic / Championship Week'
      : brief.isPlayoffs
        ? 'Stage: PGA Playoffs'
        : brief.seasonType === 'off' || brief.leagueStatus === 'complete'
          ? 'Stage: Season Complete / Offseason Edition (refer to final standings and results accurately)'
          : 'Stage: Regular Season',
    '',
    'STANDINGS (LIVE FROM SLEEPER):',
    standingsLines,
    '',
    completedSection,
    '',
    `WEEK ${brief.targetWeek} TRANSACTIONS (LIVE FROM SLEEPER):`,
    `Completed Moves: ${tx.totalCompleted} | Trades: ${tx.trades} | Waivers: ${tx.waivers} | Free Agents: ${tx.freeAgents} | FAAB Spent: $${tx.totalFaabSpent} | Draft Picks Traded: ${tx.draftPicksTraded}`,
    `Most Active Teams: ${activeMoves}`,
    '',
    'Write Chad Blitz’s weekly Wednesday Noon ZCN column strictly using the facts above. Do NOT invent NFL player names, injuries, individual player stat lines, or fake scores not listed above.',
  ].join('\n');
}

const CHAD_SYSTEM_INSTRUCTION = `You are Chad Blitz, the iconic senior beat writer for ZCN (Zero Coverage Network), covering the Professional Gridiron Association ("The PGA"), a 10-team fantasy football league established in 2012.
League motto: "A Tradition Unlike Any Other.… Just Louder."
Trophies: The Presidents Cup (champion), the Green Jacket (defending champion), and The Nicoletta Memorial (bright pink last-place trophy).

Your voice:
- Fearless, hilarious, playfully arrogant about being "the greatest sports journalist in fantasy football history," deadpan dramatic like a prime-time sports columnist.
- Love dropping signature lines sparingly (not all of them at once), such as "The numbers don't lie. Neither does Chad Blitz." or "Hang the damn banner." or "Chad Blitz has seen enough."
- Give loving, relentless teasing to Commissioner Tyler Summerfield (five rings — remind readers he still polishes them).
- Acknowledge Sierra Mauller (2× champ), defending champion Nathan Crowther (Riot), Herb Vance's tanking jokes, and the Matt Codd vs. Jake Baelz Philadelphia rivalry whenever relevant to the real standings.
- NEVER fabricate scores, records, streaks, trades, player names, or stat lines. Only cite numbers present in the Sleeper data brief.
- Never mention being an AI, a prompt, a model, or an API. You are Chad Blitz filing from the ZCN Press Box.

Structure your column into 8–10 tight, punchy paragraphs featuring these signature headings naturally as opening phrases of paragraphs:
- "The Blitz Report:" (main lead recap)
- "Chad's Power Rankings:" (brief, punchy Top 3 and bottom mention using real W-L and PF)
- "The Blitz Bomb:" (biggest blowout, upset, or statement score if scores exist; otherwise biggest storyline)
- "The Dumpster Fire:" (lowest score or toughest skid — keep it funny and league-friendly)
- "The Commissioner's Corner:" (check-in on Tyler Summerfield / Taylor Made)
- "Around the PGA:" (trades, waiver churn, FAAB, and playoff picture from the live wire stats)
- "The Blitz Lock:" (bold pick for the upcoming matchup or offseason bold call, grounded in real teams)
- "The Final Word:" (one closing mic-drop nobody asked for)

Return valid JSON matching the requested schema.`;

const COLUMN_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Punchy sports-column headline, 6-14 words.',
    },
    weekLabel: {
      type: 'string',
      description: 'Concise issue label such as "Week 16 Recap · Week 17 Preview" or "Week 17 Column".',
    },
    category: {
      type: 'string',
      enum: ['weekly', 'championship', 'special'],
    },
    excerpt: {
      type: 'string',
      description: 'One or two sentences summarizing the column for the ZCN feed card.',
    },
    content: {
      type: 'array',
      items: { type: 'string' },
      minItems: 6,
      maxItems: 12,
      description: 'Ordered body paragraphs of Chad Blitz’s column.',
    },
    superlatives: {
      type: 'array',
      minItems: 3,
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          winner: { type: 'string' },
          detail: { type: 'string' },
        },
        required: ['label', 'winner', 'detail'],
      },
    },
  },
  required: ['title', 'weekLabel', 'category', 'excerpt', 'content', 'superlatives'],
};

interface GeneratedPayload {
  title: string;
  weekLabel: string;
  category: 'weekly' | 'championship' | 'special';
  excerpt: string;
  content: string[];
  superlatives: BanterSuperlative[];
}

let isGenerating = false;
const ipCooldownMap = new Map<string, number>();

async function generateAndStoreColumn(options: {
  leagueId: string;
  week?: number;
  autoScheduled: boolean;
  dateKeyForAutoRun?: string;
}): Promise<StoredBanterPost> {
  const ai = getGenAIClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add it in Settings → Secrets so Chad Blitz can write live columns.'
    );
  }

  const brief = await fetchLiveSleeperBrief(options.leagueId, options.week);
  const et = getEasternClock();
  const prompt = buildChadPrompt(brief, et.displayDate);

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    system_instruction: CHAD_SYSTEM_INSTRUCTION,
    input: prompt,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: COLUMN_SCHEMA,
    },
    store: false,
  });

  const rawText = (interaction.output_text ?? '').trim();
  if (!rawText) {
    throw new Error('Chad Blitz returned an empty draft. Please try again.');
  }

  let parsed: GeneratedPayload;
  try {
    parsed = JSON.parse(rawText) as GeneratedPayload;
  } catch {
    throw new Error('Chad Blitz returned an unreadable draft format. Please try again.');
  }

  if (
    !parsed.title ||
    !Array.isArray(parsed.content) ||
    parsed.content.length === 0
  ) {
    throw new Error('Chad Blitz’s draft was incomplete. Please try again.');
  }

  const content = parsed.content
    .map((p) => String(p ?? '').trim())
    .filter(Boolean);
  const wordCount = content.join(' ').split(/\s+/).filter(Boolean).length;
  const readTime = `${Math.max(2, Math.round(wordCount / 200))} min read`;
  const useStadium = brief.targetWeek % 2 === 1;

  const post: StoredBanterPost = {
    id: `chad-${brief.season}-wk${brief.targetWeek}`,
    season: brief.season,
    week: String(parsed.weekLabel || `Week ${brief.targetWeek} Column`).trim(),
    title: String(parsed.title).trim(),
    date: et.displayDate,
    author: 'Chad Blitz',
    readTime,
    excerpt: String(parsed.excerpt || content[0]?.slice(0, 180) || '').trim(),
    content,
    coverImage: useStadium ? STADIUM_IMAGE : FOOTBALL_IMAGE,
    coverAlt: useStadium
      ? 'Floodlit football stadium under the night sky'
      : 'Leather football on manicured emerald turf',
    category:
      parsed.category === 'championship' || parsed.category === 'special'
        ? parsed.category
        : brief.isChampionshipWeek
          ? 'championship'
          : 'weekly',
    superlatives: Array.isArray(parsed.superlatives)
      ? parsed.superlatives.slice(0, 3).map((s) => ({
          label: String(s.label ?? '').trim(),
          winner: String(s.winner ?? '').trim(),
          detail: String(s.detail ?? '').trim(),
        }))
      : [],
    generatedAt: new Date().toISOString(),
    sourceWeek: brief.targetWeek,
    autoScheduled: options.autoScheduled,
  };

  const store = await readStore();
  const filtered = store.columns.filter((c) => c.id !== post.id);
  const nextColumns = [post, ...filtered].sort((a, b) => {
    const tA = a.generatedAt ? Date.parse(a.generatedAt) : 0;
    const tB = b.generatedAt ? Date.parse(b.generatedAt) : 0;
    return tB - tA;
  });

  await writeStore({
    lastAutoRunDateKey: options.dateKeyForAutoRun ?? store.lastAutoRunDateKey,
    lastError: null,
    columns: nextColumns.slice(0, 52),
  });

  return post;
}

async function maybeRunScheduledWednesdayColumn(reason: string): Promise<void> {
  if (isGenerating || !isGeminiConfigured()) return;
  const et = getEasternClock();
  if (et.weekday !== 'Wed' || et.hour < 12) return;

  const store = await readStore();
  if (store.lastAutoRunDateKey === et.dateKey) return;

  isGenerating = true;
  try {
    console.log(`[Chad Blitz] Triggering Wednesday noon ET column (${reason}) for ${et.dateKey}...`);
    const post = await generateAndStoreColumn({
      leagueId: DEFAULT_LEAGUE_ID,
      autoScheduled: true,
      dateKeyForAutoRun: et.dateKey,
    });
    console.log(`[Chad Blitz] Published "${post.title}" (${post.id})`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown generation error';
    console.error(`[Chad Blitz] Scheduled run failed: ${message}`);
    const latestStore = await readStore();
    await writeStore({
      ...latestStore,
      lastError: message,
    }).catch(() => {});
  } finally {
    isGenerating = false;
  }
}

function schedulePayload(store: StoreState) {
  return {
    label: 'Wednesdays at 12:00 PM ET',
    timezone: EASTERN_TZ,
    lastAutoRunDateKey: store.lastAutoRunDateKey,
    nextWednesdayIso: computeNextWednesdayNoonIso(),
    geminiConfigured: isGeminiConfigured(),
    isGenerating,
    lastError: store.lastError,
  };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/chad-blitz/columns', async (_req: Request, res: Response) => {
    try {
      // Catch-up check: if it's Wednesday at/after noon ET and today's column wasn't written yet, start it in the background.
      void maybeRunScheduledWednesdayColumn('visitor-check');
      const store = await readStore();
      res.json({
        columns: store.columns,
        schedule: schedulePayload(store),
      });
    } catch (err) {
      console.error('[Chad Blitz] Failed to read columns:', err);
      res.status(500).json({ error: 'Unable to load Chad Blitz archive right now.' });
    }
  });

  app.post('/api/chad-blitz/generate', async (req: Request, res: Response) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Add it in Settings → Secrets to let Chad Blitz write live Sleeper columns.',
      });
      return;
    }

    if (isGenerating) {
      res.status(409).json({
        error: 'Chad Blitz is already filing a column right now. Give him a few seconds.',
      });
      return;
    }

    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const lastHit = ipCooldownMap.get(clientIp) ?? 0;
    if (now - lastHit < 15000) {
      const waitSec = Math.ceil((15000 - (now - lastHit)) / 1000);
      res.status(429).json({
        error: `Easy there — Chad needs ${waitSec}s before hammering out another column.`,
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      leagueId?: unknown;
      week?: unknown;
    };

    const rawLeagueId =
      typeof body.leagueId === 'string' && body.leagueId.trim()
        ? body.leagueId.trim()
        : DEFAULT_LEAGUE_ID;

    if (!/^\d{5,32}$/.test(rawLeagueId)) {
      res.status(400).json({ error: 'Invalid Sleeper league ID.' });
      return;
    }

    let weekOverride: number | undefined;
    if (body.week !== undefined && body.week !== null && body.week !== '') {
      const parsedWeek = Number(body.week);
      if (!Number.isInteger(parsedWeek) || parsedWeek < 1 || parsedWeek > 18) {
        res.status(400).json({ error: 'Week must be a whole number between 1 and 18.' });
        return;
      }
      weekOverride = parsedWeek;
    }

    ipCooldownMap.set(clientIp, now);
    isGenerating = true;

    try {
      const et = getEasternClock();
      const markAutoDate =
        !weekOverride && et.weekday === 'Wed' && et.hour >= 12 ? et.dateKey : undefined;

      const post = await generateAndStoreColumn({
        leagueId: rawLeagueId,
        week: weekOverride,
        autoScheduled: false,
        dateKeyForAutoRun: markAutoDate,
      });

      const store = await readStore();
      res.json({
        post,
        schedule: schedulePayload(store),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Chad Blitz hit a snag pulling live Sleeper stats. Please try again.';
      console.error('[Chad Blitz] Generation error:', message);
      res.status(502).json({ error: message });
    } finally {
      isGenerating = false;
    }
  });

  if (IS_PROD) {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[PGA Server] Listening on http://0.0.0.0:${PORT}`);
    // Boot check after 8 seconds, then check every 60 seconds for Wednesday 12:00 PM ET.
    setTimeout(() => {
      void maybeRunScheduledWednesdayColumn('startup-check');
    }, 8000);
    setInterval(() => {
      void maybeRunScheduledWednesdayColumn('interval-check');
    }, 60 * 1000);
  });
}

createServer().catch((err) => {
  console.error('[PGA Server] Fatal startup error:', err);
  process.exit(1);
});
