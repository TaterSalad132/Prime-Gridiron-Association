import type { ManagerCareerRow, SeasonHistoryRow } from '../types';
import { OFFICIAL_LEADERBOARDS } from './mockLeague';
import {
  computeOwnerHallOfFameScore,
  getManagerRookieOfTheYear,
  type CalculatedMotySeason,
} from './legends';

export type MedalTone = 'gold' | 'emerald' | 'blue' | 'pink';

export interface AchievementMedal {
  id: string;
  title: string;
  detail: string;
  tone: MedalTone;
  icon: 'award' | 'trophy' | 'flame' | 'shield' | 'star' | 'zap' | 'skull' | 'target';
}

function parseWins(record: string): number {
  const m = record.trim().match(/^(\d+)/);
  return m ? Number(m[1]) : 0;
}

function matchesOwnerName(recordName: string, ownerName: string): boolean {
  const a = recordName.trim().toLowerCase();
  const b = ownerName.trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes('jonathan knotts') && b.includes('jj knotts')) return true;
  if (a.includes('jj knotts') && b.includes('jonathan knotts')) return true;
  return false;
}

/**
 * Computes real achievement medals and milestone badges for a manager
 * from the official Win List, Trophy Room history, Vault leaderboards, and HoF score.
 */
export function computeManagerMedals(
  ownerName: string,
  winListRow: ManagerCareerRow | undefined,
  historyRows: SeasonHistoryRow[],
  championshipCount: number,
  regSeasonFirstCount: number,
  lastPlaceCount: number,
  calculatedMotySeasons: CalculatedMotySeason[] = []
): AchievementMedal[] {
  const medals: AchievementMedal[] = [];

  if (winListRow) {
    const hof = computeOwnerHallOfFameScore(winListRow, historyRows, calculatedMotySeasons);
    if (hof.isEligible && hof.inductionClassYear) {
      medals.push({
        id: 'hof',
        title: 'Hall of Famer',
        detail: `Class of ${hof.inductionClassYear} · ${hof.totalScore} pts`,
        tone: 'gold',
        icon: 'award',
      });
    }

    if (championshipCount >= 2) {
      medals.push({
        id: 'multi-champ',
        title: `${championshipCount}× Champion`,
        detail: 'Presidents Cup Dynasty',
        tone: 'gold',
        icon: 'trophy',
      });
    } else if (championshipCount === 1) {
      medals.push({
        id: 'champ',
        title: 'Champion',
        detail: 'Presidents Cup Winner',
        tone: 'gold',
        icon: 'trophy',
      });
    }

    if (hof.managerOfTheYear > 0) {
      medals.push({
        id: 'moty',
        title:
          hof.managerOfTheYear > 1
            ? `${hof.managerOfTheYear}× Manager of the Year`
            : 'Manager of the Year',
        detail: hof.managerOfTheYearYears.join(', '),
        tone: 'emerald',
        icon: 'award',
      });
    }

    if (hof.rookieOfTheYear > 0 && hof.rookieOfTheYearYear) {
      const roty = getManagerRookieOfTheYear(winListRow.name, historyRows);
      medals.push({
        id: 'roty',
        title: 'Rookie of the Year',
        detail: roty
          ? `${roty.year} · ${roty.record}${roty.isChampion ? ' · Champion' : ''}`
          : `${hof.rookieOfTheYearYear} Debut Winner`,
        tone: 'gold',
        icon: 'star',
      });
    }

    if (winListRow.wins >= 100) {
      medals.push({
        id: 'wins-100',
        title: '100-Win Club',
        detail: `${winListRow.wins} career wins`,
        tone: 'gold',
        icon: 'star',
      });
    } else if (winListRow.wins >= 50) {
      medals.push({
        id: 'wins-50',
        title: '50-Win Club',
        detail: `${winListRow.wins} career wins`,
        tone: 'emerald',
        icon: 'star',
      });
    }

    const tenWinSeasons = Object.values(winListRow.seasons).filter(
      (cell) => cell.tag !== 'memorial' && parseWins(cell.record) >= 10
    ).length;

    if (tenWinSeasons >= 3) {
      medals.push({
        id: 'ten-win-multi',
        title: `${tenWinSeasons}× 10-Win Seasons`,
        detail: 'Perennial contender',
        tone: 'emerald',
        icon: 'flame',
      });
    } else if (tenWinSeasons >= 1) {
      medals.push({
        id: 'ten-win',
        title: '10-Win Season',
        detail: `${tenWinSeasons === 1 ? '1 campaign' : `${tenWinSeasons} campaigns`}`,
        tone: 'emerald',
        icon: 'flame',
      });
    }

    if (winListRow.exp >= 10) {
      medals.push({
        id: 'ironman',
        title: 'Ironman',
        detail: `${winListRow.exp} PGA seasons`,
        tone: 'emerald',
        icon: 'shield',
      });
    }

    if (hof.playoffAppearances >= 4) {
      medals.push({
        id: 'playoffs',
        title: 'Playoff Regular',
        detail: `${hof.playoffAppearances} appearances`,
        tone: 'blue',
        icon: 'target',
      });
    }
  }

  if (regSeasonFirstCount > 0) {
    medals.push({
      id: 'reg-season',
      title: regSeasonFirstCount > 1 ? `${regSeasonFirstCount}× #1 Seed` : 'Regular Season #1',
      detail: 'Best league record',
      tone: 'blue',
      icon: 'target',
    });
  }

  // Official Vault leaderboard record badges (weekly dates only; season scores carry no dates)
  const highWeekBoard = OFFICIAL_LEADERBOARDS.find((b) => b.id === 'high-week-top5');
  if (highWeekBoard) {
    if (matchesOwnerName(highWeekBoard.hero.name, ownerName)) {
      medals.push({
        id: 'high-week-record',
        title: 'High-Week Record',
        detail: `${highWeekBoard.hero.value} · ${highWeekBoard.hero.meta}`,
        tone: 'emerald',
        icon: 'zap',
      });
    } else if (highWeekBoard.entries.some((e) => matchesOwnerName(e.name, ownerName))) {
      const best = highWeekBoard.entries.find((e) => matchesOwnerName(e.name, ownerName))!;
      medals.push({
        id: 'high-week-top5',
        title: 'Top-5 Weekly Score',
        detail: `${best.value}${best.meta ? ` · ${best.meta}` : ''}`,
        tone: 'blue',
        icon: 'zap',
      });
    }
  }

  const seasonHighBoard = OFFICIAL_LEADERBOARDS.find((b) => b.id === 'season-high-top5');
  if (seasonHighBoard) {
    if (matchesOwnerName(seasonHighBoard.hero.name, ownerName)) {
      medals.push({
        id: 'season-high-record',
        title: 'Season High Record',
        detail: `${seasonHighBoard.hero.value} pts`,
        tone: 'gold',
        icon: 'flame',
      });
    } else if (seasonHighBoard.entries.some((e) => matchesOwnerName(e.name, ownerName))) {
      const best = seasonHighBoard.entries.find((e) => matchesOwnerName(e.name, ownerName))!;
      medals.push({
        id: 'season-high-top5',
        title: 'Top-5 Season Output',
        detail: `${best.value} pts`,
        tone: 'blue',
        icon: 'flame',
      });
    }
  }

  const lowWeekBoard = OFFICIAL_LEADERBOARDS.find((b) => b.id === 'low-week-top5');
  if (lowWeekBoard && matchesOwnerName(lowWeekBoard.hero.name, ownerName)) {
    medals.push({
      id: 'low-week-record',
      title: 'Lowest Week Record',
      detail: `${lowWeekBoard.hero.value} · ${lowWeekBoard.hero.meta}`,
      tone: 'pink',
      icon: 'skull',
    });
  }

  if (lastPlaceCount > 0) {
    medals.push({
      id: 'nicoletta',
      title: lastPlaceCount > 1 ? `${lastPlaceCount}× Nicoletta` : 'Nicoletta Holder',
      detail: 'Last-place trophy',
      tone: 'pink',
      icon: 'skull',
    });
  }

  return medals;
}
