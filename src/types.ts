export type ActiveTab = 'home' | 'standings' | 'matchups' | 'history' | 'zcn' | 'rules';

export interface LeagueTeam {
  rosterId: number;
  ownerId: string;
  teamName: string;
  ownerName: string;
  avatarUrl: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  maxPointsFor?: number;
  streak?: string;
  playoffSeed: number;
  isPlayoffTeam?: boolean;
  isLastPlace?: boolean;
  stillPlaying?: boolean;
}

export interface MatchupSide {
  rosterId: number;
  team: LeagueTeam;
  points: number;
  starters?: string[];
  startersPoints?: number[];
}

export interface HeadToHeadMatchup {
  matchupId: number;
  week: number;
  teamA: MatchupSide;
  teamB: MatchupSide | null; // null indicates a bye week
}

export interface ChampionShowcaseStats {
  season: number;
  rosterId?: number;
  ownerId?: string;
  name: string;
  teamName: string;
  avatarUrl: string | null;
  wins: number;
  losses: number;
  ties: number;
  avgPoints: number | null;
  finalScoreLine?: string;
  titleLabel?: string;
  isPreview?: boolean;
}

export interface ChampionshipScoreboard {
  week: number;
  season: string;
  title: string;
  status: 'live' | 'scheduled' | 'final';
  teamA: MatchupSide;
  teamB: MatchupSide;
  winnerRosterId: number | null;
  startersScoredA: number;
  startersTotalA: number;
  startersScoredB: number;
  startersTotalB: number;
  championStats?: ChampionShowcaseStats | null;
  isLive: boolean;
  lastUpdatedAt: string;
}

export interface SleeperTradedPick {
  season: string;
  round: number;
  roster_id: number;
  previous_owner_id: number;
  owner_id: number;
}

export interface ThirdPlaceScoreboard {
  week: number;
  status: 'live' | 'scheduled' | 'final';
  teamA: MatchupSide;
  teamB: MatchupSide;
  winnerRosterId: number | null;
}

export interface LeagueSnapshot {
  leagueId: string | null;
  leagueName: string;
  season: string;
  totalRosters: number;
  playoffTeams: number;
  currentWeek: number;
  regularSeasonWeeks: number;
  status: string;
  teams: LeagueTeam[];
  championshipGame?: ChampionshipScoreboard | null;
  thirdPlaceGame?: ThirdPlaceScoreboard | null;
  winnersBracket?: SleeperBracketMatchup[];
  losersBracket?: SleeperBracketMatchup[];
  tradedPicks?: SleeperTradedPick[];
  isLive: boolean;
  lastSyncedAt: string | null;
}

export interface SeasonHistoryRow {
  id: string;
  year: number;
  champion: string;
  runnerUp: string;
  lastPlace: string;
  regSeasonFirst: string;
  notes: string;
  isMemorialTribute?: boolean;
  memorialTitle?: string;
  memorialMessage?: string;
}

export interface LeagueRecord {
  id: string;
  label: string;
  value: string;
  holder: string;
  context: string;
  accent: 'gold' | 'emerald' | 'slate' | 'pink' | 'blue';
}

export interface LeaderboardEntry {
  rank: string;
  name: string;
  value: string;
  meta?: string;
}

export interface RecordLeaderboard {
  id: string;
  title: string;
  subtitle?: string;
  accent: 'gold' | 'emerald' | 'pink' | 'blue';
  hero: {
    name: string;
    value: string;
    meta: string;
  };
  entries: LeaderboardEntry[];
}

export interface ManagerSeasonCell {
  record: string;
  tag?: 'champion' | 'playoffs' | 'memorial';
}

export interface ManagerCareerRow {
  rank: number;
  name: string;
  status: 'active' | 'retired';
  seasons: Record<number, ManagerSeasonCell>;
  record: string;
  wins: number;
  losses: number;
  gp: number;
  winPct: string;
  stillPlaying2026: boolean;
  exp: number;
  rings: number;
}

export interface BanterSuperlative {
  label: string;
  winner: string;
  detail: string;
}

export interface BanterPost {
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

export interface ChadBlitzSchedule {
  label: string;
  timezone: string;
  lastAutoRunDateKey: string | null;
  nextWednesdayIso: string;
  geminiConfigured: boolean;
  isGenerating: boolean;
  lastError: string | null;
}

// Raw Sleeper API response shapes
export interface SleeperNFLState {
  week: number;
  display_week?: number;
  season: string;
  season_type: string;
  leg?: number;
}

export interface SleeperLeague {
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

export interface SleeperUser {
  user_id: string;
  display_name: string;
  username?: string;
  avatar: string | null;
  metadata?: {
    team_name?: string;
    avatar?: string;
  };
}

export interface SleeperRoster {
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

export interface SleeperMatchup {
  roster_id: number;
  matchup_id: number | null;
  points: number | null;
  custom_points?: number | null;
  starters?: string[];
  starters_points?: number[];
}

export interface SleeperBracketMatchup {
  r: number;
  m: number;
  t1: number | null;
  t2: number | null;
  w: number | null;
  l: number | null;
  p?: number;
}

export type ProposalKind = 'proposal' | 'ballot';
export type ProposalStatus = 'proposed' | 'ballot' | 'passed' | 'failed' | 'tabled';
export type VoteChoice = 'yes' | 'no' | 'abstain';

export interface ProposalVote {
  voterUid: string;
  voterName: string;
  choice: VoteChoice;
  updatedAt?: string;
}

export interface RuleProposal {
  id: string;
  season: number;
  kind: ProposalKind;
  status: ProposalStatus;
  article: string;
  title: string;
  summary: string;
  rationale: string;
  submittedByName: string;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
  votes: ProposalVote[];
}

export interface SleeperHeadToHeadCell {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  streak: string;
  lastResult?: 'W' | 'L' | 'T';
  lastScore?: string;
}

export interface SleeperHeadToHeadOwner {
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
  versus: Record<string, SleeperHeadToHeadCell>;
}

export interface SleeperDraftPickView {
  pickNo: number;
  round: number;
  draftSlot: number;
  playerId: string;
  playerName: string;
  position: string;
  nflTeam: string;
  ownerId: string;
  ownerName: string;
  teamName: string;
  isKeeper: boolean;
}

export interface SleeperDraftArchive {
  draftId: string;
  season: number;
  type: string;
  rounds: number;
  status: string;
  label: string;
  isStartup: boolean;
  picks: SleeperDraftPickView[];
}

export interface SleeperHistoryBundle {
  seasons: number[];
  gamesCount: number;
  owners: SleeperHeadToHeadOwner[];
  drafts: SleeperDraftArchive[];
  loadedAt: string;
}
