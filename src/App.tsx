import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { HistoryView, type HistorySection } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { ManagerProfileModal } from './components/ManagerProfileModal';
import { MatchupsView } from './components/MatchupsView';
import { RulesView, type RulesSection } from './components/RulesView';
import { SettingsModal } from './components/SettingsModal';
import { StandingsView } from './components/StandingsView';
import { ZcnView, type ZcnSection } from './components/ZcnView';
import type { CalculatedMotySeason } from './data/legends';
import {
  syncDefendingChampionFromHistory,
  type ActiveManagerProfile,
} from './data/managers';
import {
  DEFAULT_BANTER_POSTS,
  DEFAULT_HISTORY_ROWS,
  DEFAULT_RECORDS,
  DEFAULT_SLEEPER_LEAGUE_ID,
  PGA_LOGO_IMAGE,
  SAMPLE_SNAPSHOT,
} from './data/mockLeague';
import {
  auth,
  isLeagueAdminEmail,
  signInCommissioner,
  signOutCommissioner,
} from './firebase';
import {
  deleteCloudBanterPost,
  fetchCloudBanterPosts,
  fetchCloudHistory,
  fetchCloudLeagueConfig,
  saveCloudBanterPost,
  saveCloudHistoryRow,
  saveCloudLeagueConfig,
} from './services/leagueStore';
import {
  buildCalculatedMotySeason,
  buildMotyCandidateMetrics,
  fetchRegularSeasonWeeklyPoints,
  type MotyCandidateMetric,
} from './services/motyStats';
import { fetchSleeperLeagueSnapshot } from './services/sleeper';
import type {
  ActiveTab,
  BanterPost,
  ChadBlitzSchedule,
  LeagueSnapshot,
  SeasonHistoryRow,
} from './types';

const STORAGE_KEYS = {
  leagueId: 'pga_sleeper_league_id',
  history: 'pga_history_rows_v10',
  banter: 'pga_banter_posts_v8',
};

function fixStale2026LastPlace(row: SeasonHistoryRow): {
  row: SeasonHistoryRow;
  corrected: boolean;
} {
  if (row.year !== 2026) return { row, corrected: false };
  const lowerLast = (row.lastPlace || '').toLowerCase();
  const hasStaleJake =
    lowerLast.includes('jake') ||
    lowerLast.includes('jbaelz') ||
    (row.notes || '').toLowerCase().includes('nicoletta memorial: jake');
  if (!hasStaleJake) return { row, corrected: false };

  const fixedNotes = (row.notes || '').replace(
    /Nicoletta Memorial:\s*Jake Baelz\s*\(lost to Matt Codd\)/i,
    'Nicoletta Memorial: Matt Codd (lost to Jake Baelz 125.28–125.82)'
  );
  return {
    corrected: true,
    row: {
      ...row,
      lastPlace: 'Tankadelphia (Matt Codd)',
      notes: fixedNotes.includes('Matt Codd')
        ? fixedNotes
        : 'Green Jacket Classic XIII: Sierra vs. Nathan (Riot) · Nicoletta Memorial: Matt Codd (lost to Jake Baelz 125.28–125.82)',
    },
  };
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readCookieLeagueId(): string | null {
  try {
    const match = document.cookie.match(/(?:^|;\s*)pga_sleeper_league_id=([^;]+)/);
    if (!match) return null;
    const val = decodeURIComponent(match[1]).trim();
    return /^\d+$/.test(val) ? val : null;
  } catch {
    return null;
  }
}

function readUrlLeagueId(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const val = (params.get('league') || params.get('leagueId') || '').trim();
    return /^\d+$/.test(val) ? val : null;
  } catch {
    return null;
  }
}

function writeLeagueIdEverywhere(leagueId: string) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.leagueId, leagueId);
  } catch {
    // Ignore storage errors
  }
  try {
    document.cookie = `pga_sleeper_league_id=${encodeURIComponent(leagueId)}; max-age=31536000; path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('league', leagueId);
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history errors
  }
}

function clearLeagueIdEverywhere() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.leagueId);
  } catch {
    // Ignore storage errors
  }
  try {
    document.cookie = 'pga_sleeper_league_id=; max-age=0; path=/; SameSite=Lax';
  } catch {
    // Ignore cookie errors
  }
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('league');
    url.searchParams.delete('leagueId');
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history errors
  }
}

function readInitialLocalLeagueId(): string | null {
  const fromUrl = readUrlLeagueId();
  if (fromUrl) {
    writeLeagueIdEverywhere(fromUrl);
    return fromUrl;
  }
  try {
    const fromStorage = window.localStorage.getItem(STORAGE_KEYS.leagueId)?.trim() ?? '';
    if (/^\d+$/.test(fromStorage)) return fromStorage;
  } catch {
    // Ignore storage errors
  }
  const fromCookie = readCookieLeagueId();
  if (fromCookie) return fromCookie;
  if (DEFAULT_SLEEPER_LEAGUE_ID && /^\d+$/.test(DEFAULT_SLEEPER_LEAGUE_ID)) {
    return DEFAULT_SLEEPER_LEAGUE_ID;
  }
  return null;
}

interface ParsedRoute {
  tab: ActiveTab;
  historySection: HistorySection;
  zcnSection: ZcnSection;
  rulesSection: RulesSection;
  articleId: string | null;
}

function parseLocationHash(): ParsedRoute {
  try {
    const raw = window.location.hash.replace(/^#/, '').trim();
    if (!raw) {
      return { tab: 'home', historySection: 'trophies', zcnSection: 'columns', rulesSection: 'constitution', articleId: null };
    }
    const [segment, sub] = raw.split('/');
    const key = segment.toLowerCase();
    if (key === 'standings') {
      return { tab: 'standings', historySection: 'trophies', zcnSection: 'columns', rulesSection: 'constitution', articleId: null };
    }
    if (key === 'matchups') {
      return { tab: 'matchups', historySection: 'trophies', zcnSection: 'columns', rulesSection: 'constitution', articleId: null };
    }
    if (key === 'history') {
      const subLower = (sub ?? '').toLowerCase();
      const hs: HistorySection =
        subLower === 'lounge' || subLower === 'hof' || subLower === 'legends'
          ? 'lounge'
          : subLower === 'h2h' || subLower === 'head-to-head' || subLower === 'matchups'
            ? 'h2h'
            : subLower === 'drafts' || subLower === 'draft'
              ? 'drafts'
              : 'trophies';
      return { tab: 'history', historySection: hs, zcnSection: 'columns', rulesSection: 'constitution', articleId: null };
    }
    if (key === 'lounge' || key === 'hof') {
      return { tab: 'history', historySection: 'lounge', zcnSection: 'columns', rulesSection: 'constitution', articleId: null };
    }
    if (key === 'rules') {
      const subLower = (sub ?? '').toLowerCase();
      const rs: RulesSection =
        subLower === 'offseason' || subLower === 'proposals' || subLower === 'votes'
          ? 'offseason'
          : 'constitution';
      return { tab: 'rules', historySection: 'trophies', zcnSection: 'columns', rulesSection: rs, articleId: null };
    }
    if (key === 'zcn') {
      if (sub && sub.toLowerCase() === 'chad') {
        return { tab: 'zcn', historySection: 'trophies', zcnSection: 'chad', rulesSection: 'constitution', articleId: null };
      }
      if (sub) {
        return {
          tab: 'zcn',
          historySection: 'trophies',
          zcnSection: 'columns',
          rulesSection: 'constitution',
          articleId: decodeURIComponent(sub),
        };
      }
      return { tab: 'zcn', historySection: 'trophies', zcnSection: 'columns', rulesSection: 'constitution', articleId: null };
    }
    return { tab: 'home', historySection: 'trophies', zcnSection: 'columns', rulesSection: 'constitution', articleId: null };
  } catch {
    return { tab: 'home', historySection: 'trophies', zcnSection: 'columns', rulesSection: 'constitution', articleId: null };
  }
}

function formatRouteHash(
  tab: ActiveTab,
  zcnSection: ZcnSection,
  rulesSection: RulesSection,
  articleId: string | null,
  historySection: HistorySection = 'trophies'
): string {
  if (tab === 'history') {
    if (historySection === 'lounge') return '#history/lounge';
    if (historySection === 'h2h') return '#history/h2h';
    if (historySection === 'drafts') return '#history/drafts';
    return '#history';
  }
  if (tab === 'zcn') {
    if (zcnSection === 'chad') return '#zcn/chad';
    if (articleId) return `#zcn/${encodeURIComponent(articleId)}`;
    return '#zcn';
  }
  if (tab === 'rules') {
    return rulesSection === 'offseason' ? '#rules/offseason' : '#rules';
  }
  return `#${tab}`;
}

export default function App() {
  const initialRoute = parseLocationHash();
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialRoute.tab);
  const [historySection, setHistorySection] = useState<HistorySection>(initialRoute.historySection);
  const [zcnSection, setZcnSection] = useState<ZcnSection>(initialRoute.zcnSection);
  const [rulesSection, setRulesSection] = useState<RulesSection>(initialRoute.rulesSection);
  const [selectedManager, setSelectedManager] = useState<ActiveManagerProfile | null>(null);
  const [pendingArticleId, setPendingArticleId] = useState<string | null>(initialRoute.articleId);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const isCommissioner = Boolean(
    authUser && authUser.emailVerified && isLeagueAdminEmail(authUser.email)
  );

  const [savedLeagueId, setSavedLeagueId] = useState<string | null>(() =>
    readInitialLocalLeagueId()
  );
  const [isCloudLeagueSynced, setIsCloudLeagueSynced] = useState(false);

  const [snapshot, setSnapshot] = useState<LeagueSnapshot>(SAMPLE_SNAPSHOT);
  const [loadingLeague, setLoadingLeague] = useState(false);
  const [leagueError, setLeagueError] = useState<string | null>(null);
  const [selectedWeek, setSelectedWeek] = useState<number>(SAMPLE_SNAPSHOT.currentWeek);

  const [historyRows, setHistoryRows] = useState<SeasonHistoryRow[]>(() =>
    readStorage<SeasonHistoryRow[]>(STORAGE_KEYS.history, DEFAULT_HISTORY_ROWS)
  );
  const [liveMotyMetrics, setLiveMotyMetrics] = useState<MotyCandidateMetric[]>([]);
  const [liveMotyLoading, setLiveMotyLoading] = useState(false);
  const [pendingCloud2026Fix, setPendingCloud2026Fix] = useState<SeasonHistoryRow | null>(null);
  const [banterPosts, setBanterPosts] = useState<BanterPost[]>(() =>
    readStorage<BanterPost[]>(STORAGE_KEYS.banter, DEFAULT_BANTER_POSTS)
  );
  const [chadSchedule, setChadSchedule] = useState<ChadBlitzSchedule | null>(null);
  const [generatingChad, setGeneratingChad] = useState(false);
  const [chadError, setChadError] = useState<string | null>(null);

  const mergeBanterLists = (incoming: BanterPost[], existing: BanterPost[]): BanterPost[] => {
    const seen = new Set<string>();
    const merged: BanterPost[] = [];
    for (const item of [...incoming, ...existing]) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
    }
    return merged;
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const liveChampName =
      snapshot.championshipGame?.status === 'final' &&
      snapshot.championshipGame.championStats
        ? snapshot.championshipGame.championStats.ownerId ||
          snapshot.championshipGame.championStats.name
        : null;
    syncDefendingChampionFromHistory(historyRows, liveChampName);
  }, [historyRows, snapshot.championshipGame]);

  // Mathematically compute regular-season Manager of the Year metrics (Weeks 1..regularSeasonWeeks, playoffs excluded)
  useEffect(() => {
    if (!snapshot.isLive || !snapshot.leagueId || snapshot.teams.length === 0) {
      setLiveMotyMetrics([]);
      setLiveMotyLoading(false);
      return;
    }
    let active = true;
    const seasonNum = Number(snapshot.season) || 2026;
    setLiveMotyLoading(true);
    fetchRegularSeasonWeeklyPoints(
      snapshot.leagueId,
      seasonNum,
      snapshot.regularSeasonWeeks
    )
      .then((weeklyMap) => {
        if (!active) return;
        setLiveMotyMetrics(buildMotyCandidateMetrics(snapshot, weeklyMap));
      })
      .catch(() => {
        if (!active) return;
        setLiveMotyMetrics(buildMotyCandidateMetrics(snapshot));
      })
      .finally(() => {
        if (active) setLiveMotyLoading(false);
      });
    return () => {
      active = false;
    };
  }, [snapshot]);

  const liveMotySeason = Number(snapshot.season) || 2026;
  const liveMotyFinalized =
    snapshot.isLive && snapshot.currentWeek > snapshot.regularSeasonWeeks;

  const calculatedMotySeasons = useMemo<CalculatedMotySeason[]>(() => {
    if (!liveMotyFinalized || liveMotyMetrics.length === 0) return [];
    const winner = buildCalculatedMotySeason(liveMotySeason, liveMotyMetrics);
    return winner ? [winner] : [];
  }, [liveMotyFinalized, liveMotySeason, liveMotyMetrics]);

  // If Firestore had the stale 2026 Jake Baelz last-place entry, push the Matt Codd fix once when commissioner signs in
  useEffect(() => {
    if (!isCommissioner || !pendingCloud2026Fix) return;
    const toSync = pendingCloud2026Fix;
    setPendingCloud2026Fix(null);
    saveCloudHistoryRow(toSync).catch(() => {});
  }, [isCommissioner, pendingCloud2026Fix]);

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseLocationHash();
      setActiveTab(next.tab);
      setHistorySection(next.historySection);
      setZcnSection(next.zcnSection);
      setRulesSection(next.rulesSection);
      setPendingArticleId(next.articleId);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const updateHash = (
    tab: ActiveTab,
    section: ZcnSection,
    articleId: string | null = null,
    nextRulesSection: RulesSection = rulesSection,
    nextHistorySection: HistorySection = historySection
  ) => {
    try {
      const nextHash = formatRouteHash(tab, section, nextRulesSection, articleId, nextHistorySection);
      if (window.location.hash !== nextHash) {
        const url = new URL(window.location.href);
        url.hash = nextHash;
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // Ignore history errors
    }
  };

  const loadLeague = async (leagueId: string, syncWeek = true) => {
    setLoadingLeague(true);
    setLeagueError(null);
    try {
      const next = await fetchSleeperLeagueSnapshot(leagueId);
      setSnapshot(next);
      if (syncWeek) {
        setSelectedWeek(next.currentWeek);
      }
      return next;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to load league data from Sleeper.';
      setLeagueError(msg);
      throw err;
    } finally {
      setLoadingLeague(false);
    }
  };

  // Boot sequence: read shared Firestore config/history/banter publicly (no login required!)
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const localId = savedLeagueId;
      let targetLeagueId = localId;

      try {
        const cloudConfig = await fetchCloudLeagueConfig();
        if (active && cloudConfig?.sleeperLeagueId) {
          setIsCloudLeagueSynced(true);
          if (!readUrlLeagueId()) {
            targetLeagueId = cloudConfig.sleeperLeagueId;
            setSavedLeagueId(cloudConfig.sleeperLeagueId);
            writeLeagueIdEverywhere(cloudConfig.sleeperLeagueId);
          }
        }
      } catch {
        // Fallback to local/URL/default silently
      }

      if (active && targetLeagueId) {
        writeLeagueIdEverywhere(targetLeagueId);
        loadLeague(targetLeagueId, true).catch(() => {});
      }

      // Load shared cloud history & banter if populated (merge so partial cloud sets keep official archive years)
      try {
        const cloudHistory = await fetchCloudHistory();
        if (active && cloudHistory && cloudHistory.length > 0) {
          const mergedByKey = new Map<string, SeasonHistoryRow>();
          for (const row of DEFAULT_HISTORY_ROWS) {
            mergedByKey.set(String(row.year), row);
          }
          for (const rawRow of cloudHistory) {
            const { row, corrected } = fixStale2026LastPlace(rawRow);
            if (corrected) {
              setPendingCloud2026Fix(row);
            }
            const key = row.year ? String(row.year) : row.id;
            mergedByKey.set(key, row);
          }
          const merged = Array.from(mergedByKey.values()).sort((a, b) => b.year - a.year);
          setHistoryRows(merged);
        }
      } catch {
        // Keep default history archive
      }

      let cloudBanter: BanterPost[] = [];
      try {
        const loaded = await fetchCloudBanterPosts();
        if (loaded && loaded.length > 0) {
          cloudBanter = loaded;
        }
      } catch {
        // Keep default Chad Blitz posts
      }

      let serverBanter: BanterPost[] = [];
      try {
        const resp = await fetch('/api/chad-blitz/columns', {
          headers: { Accept: 'application/json' },
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            columns?: BanterPost[];
            schedule?: ChadBlitzSchedule;
          };
          if (active && data.schedule) {
            setChadSchedule(data.schedule);
          }
          if (Array.isArray(data.columns)) {
            serverBanter = data.columns;
          }
        }
      } catch {
        // Server archive endpoint unavailable in static preview
      }

      if (active && (serverBanter.length > 0 || cloudBanter.length > 0)) {
        setBanterPosts((prev) => {
          const base = cloudBanter.length > 0 ? cloudBanter : prev;
          const merged = mergeBanterLists(serverBanter, base);
          try {
            window.localStorage.setItem(STORAGE_KEYS.banter, JSON.stringify(merged));
          } catch {
            // Ignore storage errors
          }
          return merged;
        });
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveLeagueId = async (leagueId: string) => {
    const cleaned = leagueId.trim();
    const loaded = await loadLeague(cleaned, true);
    setSavedLeagueId(cleaned);
    writeLeagueIdEverywhere(cleaned);

    if (isCommissioner) {
      await saveCloudLeagueConfig(cleaned, loaded.leagueName);
      setIsCloudLeagueSynced(true);
    } else {
      setIsCloudLeagueSynced(false);
    }
  };

  const handleDisconnectLeague = async () => {
    setSavedLeagueId(null);
    setSnapshot(SAMPLE_SNAPSHOT);
    setSelectedWeek(SAMPLE_SNAPSHOT.currentWeek);
    setLeagueError(null);
    clearLeagueIdEverywhere();

    if (isCommissioner) {
      try {
        await saveCloudLeagueConfig('', '');
        setIsCloudLeagueSynced(false);
      } catch {
        // Ignore cloud clear errors
      }
    }
  };

  const handleRefreshLeague = () => {
    if (!savedLeagueId) return;
    loadLeague(savedLeagueId, false).catch(() => {});
  };

  // Gently auto-refresh live championship score every 60s while viewing Home
  useEffect(() => {
    if (
      activeTab !== 'home' ||
      !savedLeagueId ||
      !snapshot.championshipGame ||
      snapshot.championshipGame.status === 'final'
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadLeague(savedLeagueId, false).catch(() => {});
      }
    }, 60_000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, savedLeagueId, snapshot.championshipGame?.status]);

  const handleSaveHistoryRow = (row: SeasonHistoryRow) => {
    setHistoryRows((prev) => {
      const exists = prev.some((item) => item.id === row.id);
      const next = exists
        ? prev.map((item) => (item.id === row.id ? row : item))
        : [row, ...prev];
      const sorted = next.sort((a, b) => b.year - a.year);
      try {
        window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(sorted));
      } catch {
        // Ignore storage errors
      }
      return sorted;
    });

    if (isCommissioner) {
      saveCloudHistoryRow(row).catch(() => {});
    }
  };

  const handleDeclareChampionEarly = async (params: {
    season: number;
    championLabel: string;
    runnerUpLabel: string;
    scoreNote?: string;
  }) => {
    if (!isCommissioner) {
      throw new Error('Sign in as Commissioner or Admin to push through a champion.');
    }
    const existing = historyRows.find((r) => r.year === params.season);
    const baseNote = params.scoreNote
      ? params.scoreNote
      : `Green Jacket Classic: ${params.championLabel} def. ${params.runnerUpLabel}`;
    const existingLastPlacePart = existing?.notes?.includes('Nicoletta Memorial:')
      ? ` · ${existing.notes.slice(existing.notes.indexOf('Nicoletta Memorial:'))}`
      : '';
    const updatedRow: SeasonHistoryRow = {
      id: existing?.id || String(params.season),
      year: params.season,
      champion: params.championLabel,
      runnerUp: params.runnerUpLabel,
      lastPlace: existing?.lastPlace || 'TBD',
      regSeasonFirst: existing?.regSeasonFirst || '—',
      notes: `${baseNote}${existingLastPlacePart}`.slice(0, 500),
      isMemorialTribute: false,
    };

    await saveCloudHistoryRow(updatedRow);

    setHistoryRows((prev) => {
      const exists = prev.some((item) => item.id === updatedRow.id || item.year === updatedRow.year);
      const next = exists
        ? prev.map((item) =>
            item.id === updatedRow.id || item.year === updatedRow.year ? updatedRow : item
          )
        : [updatedRow, ...prev];
      const sorted = next.sort((a, b) => b.year - a.year);
      try {
        window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(sorted));
      } catch {
        // Ignore storage errors
      }
      return sorted;
    });
  };

  const handleRevertChampionEarly = async (season: number) => {
    if (!isCommissioner) {
      throw new Error('Sign in as Commissioner or Admin to revert the season champion.');
    }
    const defaultRow = DEFAULT_HISTORY_ROWS.find((r) => r.year === season);
    const existing = historyRows.find((r) => r.year === season);
    const revertedRow: SeasonHistoryRow = {
      id: existing?.id || defaultRow?.id || String(season),
      year: season,
      champion: 'In Progress',
      runnerUp: 'TBD',
      lastPlace: existing?.lastPlace || defaultRow?.lastPlace || 'TBD',
      regSeasonFirst: existing?.regSeasonFirst || defaultRow?.regSeasonFirst || '—',
      notes:
        defaultRow?.notes ||
        `${season} Championship In Progress`,
      isMemorialTribute: false,
    };

    await saveCloudHistoryRow(revertedRow);

    setHistoryRows((prev) => {
      const next = prev.map((item) =>
        item.id === revertedRow.id || item.year === revertedRow.year ? revertedRow : item
      );
      const sorted = next.sort((a, b) => b.year - a.year);
      try {
        window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(sorted));
      } catch {
        // Ignore storage errors
      }
      return sorted;
    });
  };

  const handleResetHistory = () => {
    setHistoryRows(DEFAULT_HISTORY_ROWS);
    try {
      window.localStorage.removeItem(STORAGE_KEYS.history);
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddBanterPost = (post: BanterPost) => {
    setBanterPosts((prev) => {
      const next = [post, ...prev];
      try {
        window.localStorage.setItem(STORAGE_KEYS.banter, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });

    if (isCommissioner) {
      saveCloudBanterPost(post).catch(() => {});
    }
  };

  const handleDeleteBanterPost = (id: string) => {
    setBanterPosts((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        window.localStorage.setItem(STORAGE_KEYS.banter, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });

    if (isCommissioner) {
      deleteCloudBanterPost(id).catch(() => {});
    }
  };

  const handleGenerateChadColumn = async (week?: number): Promise<BanterPost> => {
    setGeneratingChad(true);
    setChadError(null);
    try {
      const resp = await fetch('/api/chad-blitz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leagueId: savedLeagueId || DEFAULT_SLEEPER_LEAGUE_ID,
          ...(week ? { week } : {}),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        post?: BanterPost;
        schedule?: ChadBlitzSchedule;
        error?: string;
      };
      if (!resp.ok || !data.post) {
        const msg =
          data.error || 'Chad Blitz could not generate a column right now. Please try again.';
        setChadError(msg);
        throw new Error(msg);
      }
      const created = data.post;
      if (data.schedule) setChadSchedule(data.schedule);
      setBanterPosts((prev) => {
        const next = mergeBanterLists([created], prev);
        try {
          window.localStorage.setItem(STORAGE_KEYS.banter, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      if (isCommissioner) {
        saveCloudBanterPost(created).catch(() => {});
      }
      return created;
    } finally {
      setGeneratingChad(false);
    }
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab === 'history') {
      setHistorySection('trophies');
      updateHash('history', zcnSection, null, rulesSection, 'trophies');
    } else {
      updateHash(tab, zcnSection, tab === 'zcn' && zcnSection === 'columns' ? pendingArticleId : null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArticleFromChad = (postId: string) => {
    setPendingArticleId(postId);
    setZcnSection('columns');
    setActiveTab('zcn');
    updateHash('zcn', 'columns', postId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenZcn = (section: ZcnSection) => {
    setZcnSection(section);
    setActiveTab('zcn');
    if (section === 'chad') {
      setPendingArticleId(null);
    }
    updateHash('zcn', section, null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeZcnSection = (section: ZcnSection) => {
    setZcnSection(section);
    if (section === 'chad') {
      setPendingArticleId(null);
    }
    updateHash('zcn', section, null);
  };

  const handleOpenHistory = (section: HistorySection) => {
    setHistorySection(section);
    setActiveTab('history');
    updateHash('history', zcnSection, null, rulesSection, section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeHistorySection = (section: HistorySection) => {
    setHistorySection(section);
    updateHash('history', zcnSection, null, rulesSection, section);
  };

  const handleOpenRules = (section: RulesSection) => {
    setRulesSection(section);
    setActiveTab('rules');
    updateHash('rules', zcnSection, null, section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeRulesSection = (section: RulesSection) => {
    setRulesSection(section);
    updateHash('rules', zcnSection, null, section);
  };

  const handleSelectZcnPostId = (postId: string | null) => {
    updateHash('zcn', 'columns', postId);
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#ECF3EE] overflow-x-clip">
      <Header
        activeTab={activeTab}
        historySection={historySection}
        zcnSection={zcnSection}
        rulesSection={rulesSection}
        onSelectTab={handleSelectTab}
        onOpenHistory={handleOpenHistory}
        onOpenZcn={handleOpenZcn}
        onOpenRules={handleOpenRules}
      />

      <main className="flex-1 w-full min-w-0 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'home' && (
          <HomeView
            snapshot={snapshot}
            historyRows={historyRows}
            latestPost={banterPosts[0]}
            loadingLeague={loadingLeague}
            onRefreshLeague={handleRefreshLeague}
            onViewStandings={() => handleSelectTab('standings')}
            onViewMatchups={(week) => {
              if (typeof week === 'number') setSelectedWeek(week);
              handleSelectTab('matchups');
            }}
            onViewHistory={() => handleSelectTab('history')}
            onViewBanter={() => handleOpenZcn('columns')}
            onViewChad={() => handleOpenZcn('chad')}
            onOpenArticle={handleOpenArticleFromChad}
            onOpenManager={(mgr) => setSelectedManager(mgr)}
            onViewOffseason={() => handleOpenRules('offseason')}
          />
        )}

        {activeTab === 'standings' && (
          <StandingsView
            snapshot={snapshot}
            historyRows={historyRows}
            loading={loadingLeague}
            error={leagueError}
            latestPost={banterPosts[0]}
            onRefresh={handleRefreshLeague}
            onOpenSettings={() => setSettingsOpen(true)}
            onViewMatchups={() => handleSelectTab('matchups')}
            onViewHistory={() => handleSelectTab('history')}
            onViewBanter={() => handleOpenZcn('columns')}
            onOpenArticle={handleOpenArticleFromChad}
            onOpenManager={(mgr) => setSelectedManager(mgr)}
          />
        )}

        {activeTab === 'matchups' && (
          <MatchupsView
            snapshot={snapshot}
            historyRows={historyRows}
            selectedWeek={selectedWeek}
            onSelectWeek={setSelectedWeek}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            section={historySection}
            onChangeSection={handleChangeHistorySection}
            leagueId={savedLeagueId || DEFAULT_SLEEPER_LEAGUE_ID}
            historyRows={historyRows}
            calculatedMotySeasons={calculatedMotySeasons}
            liveMotyMetrics={liveMotyMetrics}
            liveMotySeason={liveMotySeason}
            liveMotyRegularWeeks={snapshot.regularSeasonWeeks}
            liveMotyFinalized={liveMotyFinalized}
            liveMotyLoading={liveMotyLoading}
            records={DEFAULT_RECORDS}
            onSaveRow={handleSaveHistoryRow}
            onResetDefaults={handleResetHistory}
            onOpenManager={(mgr) => setSelectedManager(mgr)}
            onViewRules={() => handleSelectTab('rules')}
          />
        )}

        {activeTab === 'zcn' && (
          <ZcnView
            section={zcnSection}
            onChangeSection={handleChangeZcnSection}
            posts={banterPosts}
            initialPostId={pendingArticleId}
            onClearInitialPost={() => setPendingArticleId(null)}
            onSelectPostId={handleSelectZcnPostId}
            onOpenArticleFromChad={handleOpenArticleFromChad}
            onAddPost={handleAddBanterPost}
            onDeletePost={handleDeleteBanterPost}
            currentWeek={snapshot.currentWeek}
            chadSchedule={chadSchedule}
            generatingChad={generatingChad}
            chadError={chadError}
            onClearChadError={() => setChadError(null)}
            onGenerateChadColumn={handleGenerateChadColumn}
          />
        )}

        {activeTab === 'rules' && (
          <RulesView
            section={rulesSection}
            onChangeSection={handleChangeRulesSection}
            leagueId={savedLeagueId}
            authUser={authUser}
            isCommissioner={isCommissioner}
            onSignIn={async () => {
              await signInCommissioner();
            }}
            onSignOut={async () => {
              await signOutCommissioner();
            }}
            onViewHistory={() => handleSelectTab('history')}
            onViewStandings={() => handleSelectTab('standings')}
            onViewZcn={() => handleOpenZcn('columns')}
          />
        )}
      </main>

      <footer className="border-t border-white/[0.06] bg-[#06150E] mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <div className="flex items-center gap-2.5">
            <img
              src={PGA_LOGO_IMAGE}
              alt="The PGA logo"
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded object-contain bg-[#05091E] border border-[#D4A843]/25 p-0.5 shrink-0"
            />
            <p>
              Prime Gridiron Association (The PGA)
              <span className="mx-2" aria-hidden="true">·</span>
              Est. 2012
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => handleOpenHistory('trophies')}
              className="hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              Trophy Room
            </button>
            <button
              type="button"
              onClick={() => handleOpenHistory('lounge')}
              className="hover:text-[#EBC96E] transition-colors cursor-pointer"
            >
              Legends Lounge
            </button>
            <button
              type="button"
              onClick={() => handleOpenZcn('columns')}
              className="hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              ZCN
            </button>
            <button
              type="button"
              onClick={() => handleOpenZcn('chad')}
              className="hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              Chad Blitz
            </button>
            <button
              type="button"
              onClick={() => handleOpenRules('constitution')}
              className="hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              Constitution
            </button>
            <button
              type="button"
              onClick={() => handleOpenRules('offseason')}
              className="hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              Offseason Votes
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`transition-colors cursor-pointer ${
                isCommissioner
                  ? 'text-[#34D399] hover:text-[#FAF8F2]'
                  : 'hover:text-[#EBC96E]'
              }`}
            >
              {isCommissioner
                ? 'Admin · Settings'
                : authUser
                  ? 'League Settings'
                  : 'Admin Login'}
            </button>
          </div>
        </div>
      </footer>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        currentLeagueId={savedLeagueId}
        currentLeagueName={snapshot.leagueName}
        currentSeason={Number(snapshot.season) || new Date().getFullYear()}
        championshipGame={snapshot.championshipGame ?? null}
        teams={snapshot.teams}
        currentSeasonRow={
          historyRows.find(
            (r) => r.year === (Number(snapshot.season) || new Date().getFullYear())
          ) ?? null
        }
        isLive={snapshot.isLive}
        isCloudSynced={isCloudLeagueSynced}
        lastSyncedAt={snapshot.lastSyncedAt}
        userEmail={authUser?.email ?? null}
        isCommissioner={isCommissioner}
        onSignIn={async () => {
          await signInCommissioner();
        }}
        onSignOut={async () => {
          await signOutCommissioner();
        }}
        onSaveLeagueId={handleSaveLeagueId}
        onDisconnect={handleDisconnectLeague}
        onDeclareChampionEarly={handleDeclareChampionEarly}
        onRevertChampionEarly={handleRevertChampionEarly}
      />

      <ManagerProfileModal
        manager={selectedManager}
        historyRows={historyRows}
        calculatedMotySeasons={calculatedMotySeasons}
        onClose={() => setSelectedManager(null)}
      />
    </div>
  );
}
