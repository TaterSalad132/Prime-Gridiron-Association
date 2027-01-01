import type { CalculatedMotySeason } from '../data/legends';
import { OFFICIAL_WIN_LIST } from '../data/mockLeague';
import type { LeagueSnapshot, LeagueTeam, SleeperMatchup } from '../types';

export interface MotyCandidateMetric {
  rosterId: number;
  ownerName: string;
  teamName: string;
  avatarUrl: string | null;
  record: string;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  maxPointsFor: number | null;
  lineupEfficiency: number | null;
  weeklyStdDev: number | null;
  yoyWinPctDelta: number | null;
  isRookieOrReturning: boolean;
  recordScore: number; // out of 40
  pfScore: number; // out of 35
  improvementScore: number; // out of 15
  managementScore: number; // out of 10
  totalIndex: number; // out of 100
}

const SLEEPER_BASE = 'https://api.sleeper.app/v1';
const weeklyCache = new Map<string, Map<number, number[]>>();

function parseWinPctFromRecord(record: string): number {
  const parts = record
    .trim()
    .split('-')
    .map((p) => Number(p.trim()))
    .filter((n) => Number.isFinite(n));
  const w = parts[0] ?? 0;
  const l = parts[1] ?? 0;
  const t = parts[2] ?? 0;
  const gp = w + l + t;
  return gp > 0 ? (w + 0.5 * t) / gp : 0;
}

function getPreviousSeasonWinPct(ownerName: string, currentSeason: number): number | null {
  const key = ownerName.trim().toLowerCase();
  const row = OFFICIAL_WIN_LIST.find((r) => r.name.toLowerCase() === key);
  if (!row) return null;

  const priorSeason = currentSeason - 1;
  if (priorSeason === 2023 || priorSeason === 2017) return null;
  const priorCell = row.seasons[priorSeason];
  if (!priorCell || priorCell.tag === 'memorial') return null;
  return parseWinPctFromRecord(priorCell.record);
}

function normalize(value: number, min: number, max: number): number {
  if (max - min <= 1e-9) return 0.5;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/**
 * Fetches regular-season weekly scores (Weeks 1..regularSeasonWeeks, strictly excluding playoffs)
 * so we can compute weekly consistency for the 10% Roster Management & Consistency metric.
 */
export async function fetchRegularSeasonWeeklyPoints(
  leagueId: string | null,
  season: number,
  regularSeasonWeeks: number
): Promise<Map<number, number[]>> {
  if (!leagueId || !/^\d+$/.test(leagueId)) {
    return new Map();
  }
  const cacheKey = `${leagueId}:${season}:${regularSeasonWeeks}`;
  const cached = weeklyCache.get(cacheKey);
  if (cached) return cached;

  const weekCount = Math.min(Math.max(regularSeasonWeeks || 14, 1), 16);
  const weekPayloads = await Promise.all(
    Array.from({ length: weekCount }, (_, idx) =>
      fetch(`${SLEEPER_BASE}/league/${leagueId}/matchups/${idx + 1}`)
        .then((res) => (res.ok ? (res.json() as Promise<SleeperMatchup[]>) : []))
        .catch(() => [] as SleeperMatchup[])
    )
  );

  const byRoster = new Map<number, number[]>();
  for (const matchups of weekPayloads) {
    if (!Array.isArray(matchups)) continue;
    for (const m of matchups) {
      const pts = Number(m.custom_points ?? m.points ?? 0);
      if (!Number.isFinite(pts) || pts <= 0) continue;
      const arr = byRoster.get(m.roster_id) ?? [];
      arr.push(pts);
      byRoster.set(m.roster_id, arr);
    }
  }

  weeklyCache.set(cacheKey, byRoster);
  return byRoster;
}

/**
 * Computes the official PGA Manager of the Year Regular-Season Index (0–100):
 * - 40% Regular Season Record (Win %)
 * - 35% Total Regular Season Points For (PF)
 * - 15% Improvement from Last Year (YoY win% delta; neutral 7.5/15 for rookies/returning managers)
 * - 10% Roster Management & Consistency (5% Lineup Efficiency = PF / MaxPF + 5% Weekly Consistency)
 * Playoff games are strictly excluded.
 */
export function buildMotyCandidateMetrics(
  snapshot: LeagueSnapshot,
  weeklyPointsByRoster: Map<number, number[]> = new Map()
): MotyCandidateMetric[] {
  const season = Number(snapshot.season) || 2026;
  const teams: LeagueTeam[] = snapshot.teams;
  if (teams.length === 0) return [];

  const raw = teams.map((team) => {
    const games = team.wins + team.losses + team.ties;
    const winPct = games > 0 ? (team.wins + team.ties * 0.5) / games : 0;
    const cleanOwner = team.ownerName.split('·')[0].trim();
    const prevWinPct = getPreviousSeasonWinPct(cleanOwner, season);
    const yoyDelta = prevWinPct !== null ? winPct - prevWinPct : null;

    const maxPf =
      typeof team.maxPointsFor === 'number' && team.maxPointsFor > 0
        ? team.maxPointsFor
        : null;
    const eff = maxPf !== null ? team.pointsFor / maxPf : null;

    const ptsArr = weeklyPointsByRoster.get(team.rosterId) ?? [];
    let stdDev: number | null = null;
    let cv: number | null = null;
    if (ptsArr.length >= 2) {
      const mean = ptsArr.reduce((acc, v) => acc + v, 0) / ptsArr.length;
      const variance =
        ptsArr.reduce((acc, v) => acc + (v - mean) ** 2, 0) / ptsArr.length;
      stdDev = Math.sqrt(variance);
      cv = mean > 0 ? stdDev / mean : null;
    }

    return {
      team,
      cleanOwner,
      record:
        team.ties > 0
          ? `${team.wins}-${team.losses}-${team.ties}`
          : `${team.wins}-${team.losses}`,
      winPct,
      maxPf,
      eff,
      stdDev,
      cv,
      yoyDelta,
    };
  });

  const minW = Math.min(...raw.map((r) => r.winPct));
  const maxW = Math.max(...raw.map((r) => r.winPct));
  const minPf = Math.min(...raw.map((r) => r.team.pointsFor));
  const maxPfVal = Math.max(...raw.map((r) => r.team.pointsFor));

  const validDeltas = raw.map((r) => r.yoyDelta).filter((v): v is number => v !== null);
  const minDelta = validDeltas.length > 0 ? Math.min(...validDeltas) : -0.3;
  const maxDelta = validDeltas.length > 0 ? Math.max(...validDeltas) : 0.3;

  const validEffs = raw.map((r) => r.eff).filter((v): v is number => v !== null);
  const minEff = validEffs.length > 0 ? Math.min(...validEffs) : 0.7;
  const maxEff = validEffs.length > 0 ? Math.max(...validEffs) : 0.9;

  const validCvs = raw.map((r) => r.cv).filter((v): v is number => v !== null);
  const minCv = validCvs.length > 0 ? Math.min(...validCvs) : 0.12;
  const maxCv = validCvs.length > 0 ? Math.max(...validCvs) : 0.35;

  const scored: MotyCandidateMetric[] = raw.map((r) => {
    const recordScore = normalize(r.winPct, minW, maxW) * 40;
    const pfScore = normalize(r.team.pointsFor, minPf, maxPfVal) * 35;
    const improvementScore =
      r.yoyDelta === null
        ? 7.5
        : normalize(r.yoyDelta, minDelta, maxDelta) * 15;

    let managementScore = 5;
    if (r.eff !== null && r.cv !== null) {
      managementScore =
        normalize(r.eff, minEff, maxEff) * 5 +
        (1 - normalize(r.cv, minCv, maxCv)) * 5;
    } else if (r.eff !== null) {
      managementScore = normalize(r.eff, minEff, maxEff) * 10;
    } else if (r.cv !== null) {
      managementScore = (1 - normalize(r.cv, minCv, maxCv)) * 10;
    }

    const totalIndex = recordScore + pfScore + improvementScore + managementScore;

    return {
      rosterId: r.team.rosterId,
      ownerName: r.cleanOwner,
      teamName: r.team.teamName,
      avatarUrl: r.team.avatarUrl,
      record: r.record,
      wins: r.team.wins,
      losses: r.team.losses,
      ties: r.team.ties,
      winPct: r.winPct,
      pointsFor: r.team.pointsFor,
      maxPointsFor: r.maxPf,
      lineupEfficiency: r.eff,
      weeklyStdDev: r.stdDev,
      yoyWinPctDelta: r.yoyDelta,
      isRookieOrReturning: r.yoyDelta === null,
      recordScore: Number(recordScore.toFixed(1)),
      pfScore: Number(pfScore.toFixed(1)),
      improvementScore: Number(improvementScore.toFixed(1)),
      managementScore: Number(managementScore.toFixed(1)),
      totalIndex: Number(totalIndex.toFixed(1)),
    };
  });

  return scored.sort(
    (a, b) => b.totalIndex - a.totalIndex || b.winPct - a.winPct || b.pointsFor - a.pointsFor
  );
}

export function buildCalculatedMotySeason(
  season: number,
  metrics: MotyCandidateMetric[]
): CalculatedMotySeason | null {
  const leader = metrics[0];
  if (!leader) return null;

  const pfLabel = `${leader.pointsFor.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} PF`;

  const parts = [`MOTY Index ${leader.totalIndex.toFixed(1)}`, pfLabel];
  if (leader.yoyWinPctDelta !== null) {
    const pct = Math.round(leader.yoyWinPctDelta * 100);
    parts.push(`${pct >= 0 ? '+' : ''}${pct}% YoY`);
  }
  if (leader.lineupEfficiency !== null) {
    parts.push(`${(leader.lineupEfficiency * 100).toFixed(1)}% Eff`);
  }

  return {
    year: season,
    ownerName: leader.ownerName,
    record: leader.record,
    motyIndex: leader.totalIndex,
    note: parts.join(' · '),
  };
}
