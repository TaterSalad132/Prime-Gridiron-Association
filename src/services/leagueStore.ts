import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import type {
  BanterPost,
  ProposalKind,
  ProposalStatus,
  ProposalVote,
  RuleProposal,
  SeasonHistoryRow,
  VoteChoice,
} from '../types';

const CONFIG_PATH = 'config/league';
const HISTORY_COLLECTION = 'history';
const BANTER_COLLECTION = 'banter';
const PROPOSALS_COLLECTION = 'proposals';

function isLegacyMotyDoc(id: string, article: unknown): boolean {
  return id.startsWith('moty-') || article === 'Award · MOTY';
}

export interface CloudLeagueConfig {
  sleeperLeagueId: string;
  leagueName?: string;
}

export async function fetchCloudLeagueConfig(): Promise<CloudLeagueConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'config', 'league'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const id = typeof data.sleeperLeagueId === 'string' ? data.sleeperLeagueId.trim() : '';
    if (!id) return null;
    return {
      sleeperLeagueId: id,
      leagueName: typeof data.leagueName === 'string' ? data.leagueName : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, CONFIG_PATH);
  }
}

export async function saveCloudLeagueConfig(
  sleeperLeagueId: string,
  leagueName?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in as the commissioner to save the League ID for everyone.');
  }
  const cleanedId = sleeperLeagueId.trim();
  if (cleanedId && !/^\d+$/.test(cleanedId)) {
    throw new Error('Sleeper League ID must be numeric.');
  }
  const payload: Record<string, unknown> = {
    sleeperLeagueId: cleanedId.slice(0, 32),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  if (leagueName !== undefined) {
    payload.leagueName = leagueName.trim().slice(0, 120);
  }
  try {
    await setDoc(doc(db, 'config', 'league'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, CONFIG_PATH);
  }
}

export async function fetchCloudHistory(): Promise<SeasonHistoryRow[] | null> {
  try {
    const q = query(collection(db, HISTORY_COLLECTION), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const rows: SeasonHistoryRow[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        year: Number(data.year ?? 0),
        champion: String(data.champion ?? ''),
        runnerUp: String(data.runnerUp ?? ''),
        lastPlace: String(data.lastPlace ?? ''),
        regSeasonFirst: String(data.regSeasonFirst ?? ''),
        notes: String(data.notes ?? ''),
        isMemorialTribute: Boolean(data.isMemorialTribute),
        memorialTitle:
          typeof data.memorialTitle === 'string' ? data.memorialTitle : undefined,
        memorialMessage:
          typeof data.memorialMessage === 'string' ? data.memorialMessage : undefined,
      };
    });
    return rows.sort((a, b) => b.year - a.year);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, HISTORY_COLLECTION);
  }
}

export async function saveCloudHistoryRow(row: SeasonHistoryRow): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in as the commissioner to save season history to the cloud.');
  }
  const safeId = row.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || String(row.year);
  const payload: Record<string, unknown> = {
    id: safeId,
    year: Math.min(Math.max(Number(row.year) || 2026, 1990), 2100),
    champion: (row.champion || '').slice(0, 120),
    runnerUp: (row.runnerUp || '').slice(0, 120),
    lastPlace: (row.lastPlace || '').slice(0, 120),
    regSeasonFirst: (row.regSeasonFirst || '').slice(0, 160),
    notes: (row.notes || '').slice(0, 500),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };
  if (row.isMemorialTribute !== undefined) {
    payload.isMemorialTribute = Boolean(row.isMemorialTribute);
  }
  if (row.memorialTitle) {
    payload.memorialTitle = row.memorialTitle.slice(0, 160);
  }
  if (row.memorialMessage) {
    payload.memorialMessage = row.memorialMessage.slice(0, 1000);
  }
  try {
    await setDoc(doc(db, HISTORY_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${HISTORY_COLLECTION}/${safeId}`);
  }
}

export async function fetchCloudBanterPosts(): Promise<BanterPost[] | null> {
  try {
    const q = query(collection(db, BANTER_COLLECTION), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs
      .map((d) => {
        const data = d.data();
        const content = Array.isArray(data.content)
          ? data.content.map((p) => String(p))
          : [];
        return {
          id: d.id,
          season: Number(data.season ?? 2026),
          week: String(data.week ?? ''),
          title: String(data.title ?? ''),
          date: String(data.date ?? ''),
          author: String(data.author ?? 'The Commissioner'),
          readTime: String(data.readTime ?? '2 min read'),
          excerpt: String(data.excerpt ?? ''),
          content,
          coverImage:
            typeof data.coverImage === 'string' ? data.coverImage : undefined,
          coverAlt:
            typeof data.coverAlt === 'string' ? data.coverAlt : undefined,
        } as BanterPost;
      })
      .sort((a, b) => b.season - a.season || b.id.localeCompare(a.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, BANTER_COLLECTION);
  }
}

export async function saveCloudBanterPost(post: BanterPost): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in as the commissioner to publish to the cloud.');
  }
  const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `post-${Date.now()}`;
  const paragraphs = post.content
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 40);
  if (paragraphs.length === 0) {
    paragraphs.push(post.excerpt.trim() || post.title.trim());
  }
  const payload: Record<string, unknown> = {
    id: safeId,
    season: Math.min(Math.max(Number(post.season) || 2026, 2000), 2100),
    week: (post.week || 'Weekly Recap').slice(0, 64),
    title: (post.title || 'Untitled Column').slice(0, 180),
    date: (post.date || new Date().toLocaleDateString('en-US')).slice(0, 64),
    author: (post.author || 'The Commissioner').slice(0, 80),
    readTime: (post.readTime || '2 min read').slice(0, 32),
    excerpt: (post.excerpt || '').slice(0, 400),
    content: paragraphs,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (post.coverImage) payload.coverImage = post.coverImage.slice(0, 300);
  if (post.coverAlt) payload.coverAlt = post.coverAlt.slice(0, 200);
  try {
    await setDoc(doc(db, BANTER_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${BANTER_COLLECTION}/${safeId}`);
  }
}

export async function deleteCloudBanterPost(postId: string): Promise<void> {
  const safeId = postId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!safeId) return;
  try {
    await deleteDoc(doc(db, BANTER_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${BANTER_COLLECTION}/${safeId}`);
  }
}

function toIsoString(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return typeof val === 'string' ? val : undefined;
}

export async function fetchCloudProposals(): Promise<RuleProposal[]> {
  try {
    const q = query(collection(db, PROPOSALS_COLLECTION), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) return [];

    const ruleDocs = snap.docs.filter((d) => !isLegacyMotyDoc(d.id, d.data().article));
    if (ruleDocs.length === 0) return [];

    const proposals = await Promise.all(
      ruleDocs.map(async (d) => {
        const data = d.data();
        const status = (data.status ?? 'proposed') as ProposalStatus;
        let votes: ProposalVote[] = [];

        if (status !== 'proposed') {
          try {
            const votesSnap = await getDocs(
              query(collection(db, PROPOSALS_COLLECTION, d.id, 'votes'), limit(50))
            );
            votes = votesSnap.docs.map((vd) => {
              const vdata = vd.data();
              return {
                voterUid: String(vdata.voterUid ?? vd.id),
                voterName: String(vdata.voterName ?? 'Manager'),
                choice: (vdata.choice ?? 'abstain') as VoteChoice,
                updatedAt: toIsoString(vdata.updatedAt),
              };
            });
          } catch {
            votes = [];
          }
        }

        return {
          id: d.id,
          season: Number(data.season ?? 2027),
          kind: (data.kind ?? 'proposal') as ProposalKind,
          status,
          article: String(data.article ?? 'Other'),
          title: String(data.title ?? ''),
          summary: String(data.summary ?? ''),
          rationale: String(data.rationale ?? ''),
          submittedByName: String(data.submittedByName ?? 'Manager'),
          createdBy: String(data.createdBy ?? ''),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
          votes,
        } satisfies RuleProposal;
      })
    );

    const statusOrder: Record<ProposalStatus, number> = {
      ballot: 0,
      proposed: 1,
      passed: 2,
      tabled: 3,
      failed: 4,
    };

    return proposals.sort((a, b) => {
      const sDiff = statusOrder[a.status] - statusOrder[b.status];
      if (sDiff !== 0) return sDiff;
      return (b.updatedAt ?? b.createdAt ?? '').localeCompare(a.updatedAt ?? a.createdAt ?? '');
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROPOSALS_COLLECTION);
  }
}

export interface SaveProposalInput {
  id?: string;
  season: number;
  kind: ProposalKind;
  status: ProposalStatus;
  article: string;
  title: string;
  summary: string;
  rationale: string;
  submittedByName: string;
}

export async function createCloudProposal(input: SaveProposalInput): Promise<RuleProposal> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with Google to submit a rule change.');
  }
  const safeId =
    (input.id || `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64);

  const payload = {
    id: safeId,
    season: Math.min(Math.max(Math.round(Number(input.season) || 2027), 2024), 2100),
    kind: input.kind,
    status: input.status,
    article: input.article.trim().slice(0, 64) || 'Other',
    title: input.title.trim().slice(0, 140),
    summary: input.summary.trim().slice(0, 1000),
    rationale: input.rationale.trim().slice(0, 1000),
    submittedByName: input.submittedByName.trim().slice(0, 80) || 'PGA Manager',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, PROPOSALS_COLLECTION, safeId), payload);
    const nowIso = new Date().toISOString();
    return {
      ...payload,
      createdAt: nowIso,
      updatedAt: nowIso,
      votes: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${PROPOSALS_COLLECTION}/${safeId}`);
  }
}

export async function updateCloudProposal(
  proposalId: string,
  updates: Partial<
    Pick<
      RuleProposal,
      'season' | 'kind' | 'status' | 'article' | 'title' | 'summary' | 'rationale' | 'submittedByName'
    >
  >
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with Google to update this item.');
  }
  const safeId = proposalId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.season !== undefined) {
    payload.season = Math.min(Math.max(Math.round(Number(updates.season) || 2027), 2024), 2100);
  }
  if (updates.kind !== undefined) payload.kind = updates.kind;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.article !== undefined) payload.article = updates.article.trim().slice(0, 64);
  if (updates.title !== undefined) payload.title = updates.title.trim().slice(0, 140);
  if (updates.summary !== undefined) payload.summary = updates.summary.trim().slice(0, 1000);
  if (updates.rationale !== undefined) payload.rationale = updates.rationale.trim().slice(0, 1000);
  if (updates.submittedByName !== undefined) {
    payload.submittedByName = updates.submittedByName.trim().slice(0, 80);
  }

  try {
    await updateDoc(doc(db, PROPOSALS_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PROPOSALS_COLLECTION}/${safeId}`);
  }
}

export async function deleteCloudProposal(proposalId: string): Promise<void> {
  const safeId = proposalId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!safeId) return;
  try {
    await deleteDoc(doc(db, PROPOSALS_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${PROPOSALS_COLLECTION}/${safeId}`);
  }
}

export async function castCloudVote(
  proposalId: string,
  voterName: string,
  choice: VoteChoice
): Promise<ProposalVote> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with Google to vote.');
  }
  const safeProposalId = proposalId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const safeName = voterName.trim().slice(0, 80) || 'PGA Manager';
  try {
    await setDoc(doc(db, PROPOSALS_COLLECTION, safeProposalId, 'votes', uid), {
      voterUid: uid,
      voterName: safeName,
      choice,
      updatedAt: serverTimestamp(),
    });
    return {
      voterUid: uid,
      voterName: safeName,
      choice,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${PROPOSALS_COLLECTION}/${safeProposalId}/votes/${uid}`
    );
  }
}

export async function removeCloudVote(proposalId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeProposalId = proposalId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  try {
    await deleteDoc(doc(db, PROPOSALS_COLLECTION, safeProposalId, 'votes', uid));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${PROPOSALS_COLLECTION}/${safeProposalId}/votes/${uid}`
    );
  }
}


