import type { User } from 'firebase/auth';
import {
  Check,
  Download,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Scale,
  Trash2,
  Upload,
  Vote,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ACTIVE_MANAGERS } from '../data/managers';
import { RULE_TRACKER_PDF_URL, TRACKER_PROPOSALS } from '../data/offseasonProposals';
import {
  castCloudVote,
  createCloudProposal,
  deleteCloudProposal,
  fetchCloudProposals,
  removeCloudVote,
  updateCloudProposal,
} from '../services/leagueStore';
import type {
  ProposalKind,
  ProposalStatus,
  RuleProposal,
  VoteChoice,
} from '../types';

interface OffseasonProposalsViewProps {
  authUser: User | null;
  isCommissioner: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const FRANCHISE_STORAGE_KEY = 'pga_offseason_franchise_name';

const ARTICLE_OPTIONS = [
  'Article I · Name & Platform',
  'Article II · Membership & Money',
  'Article III · Governance',
  'Article IV · Rosters',
  'Article V · Scoring',
  'Article VI · Season & Playoffs',
  'Article VII · Transactions & FAAB',
  'Article VIII · Rookie Draft',
  'Article IX · Conduct & Inactivity',
  'Article X · Disputes & Amendments',
  'New Rule / Other Topic',
];

const STATUS_META: Record<ProposalStatus, { label: string; colorClass: string }> = {
  ballot: { label: 'On Offseason Ballot', colorClass: 'text-[#F3D37A]' },
  proposed: { label: 'Proposed', colorClass: 'text-[#60A5FA]' },
  passed: { label: 'Passed', colorClass: 'text-[#4ADE80]' },
  failed: { label: 'Failed', colorClass: 'text-[#FCA5A5]' },
  tabled: { label: 'Tabled', colorClass: 'text-[#9CB8A8]' },
};

function getSavedFranchise(user: User | null): string {
  try {
    const saved = window.localStorage.getItem(FRANCHISE_STORAGE_KEY);
    if (saved) return saved;
  } catch {
    // Ignore storage errors
  }
  return user?.displayName || ACTIVE_MANAGERS[0].name;
}

function saveFranchise(name: string) {
  try {
    window.localStorage.setItem(FRANCHISE_STORAGE_KEY, name);
  } catch {
    // Ignore storage errors
  }
}

function parseFriendlyError(err: unknown): string {
  if (!(err instanceof Error)) return 'Something went wrong. Please try again.';
  try {
    const parsed = JSON.parse(err.message) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch {
    // Not wrapped JSON
  }
  if (err.message.includes('popup-closed-by-user')) {
    return 'Sign-in popup was closed before finishing.';
  }
  return err.message;
}

type ProposalFilter = 'proposed' | 'decided' | 'all';

export function OffseasonProposalsView({
  authUser,
  isCommissioner,
  onSignIn,
  onSignOut,
}: OffseasonProposalsViewProps) {
  const [proposals, setProposals] = useState<RuleProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ProposalFilter>('proposed');
  const [selectedFranchise, setSelectedFranchise] = useState<string>(() =>
    getSavedFranchise(authUser)
  );
  const [composerState, setComposerState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    defaultKind: ProposalKind;
    editing?: RuleProposal;
  }>({ open: false, mode: 'create', defaultKind: 'proposal' });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const loadProposals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchCloudProposals();
      setProposals(rows);
    } catch (err) {
      setError(parseFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProposals();
  }, [loadProposals]);

  useEffect(() => {
    if (authUser && !selectedFranchise) {
      setSelectedFranchise(getSavedFranchise(authUser));
    }
  }, [authUser, selectedFranchise]);

  const mergedProposals = useMemo(() => {
    const cloudIds = new Set(proposals.map((p) => p.id));
    const missingFromCloud = TRACKER_PROPOSALS.filter((tp) => !cloudIds.has(tp.id));
    return [...proposals, ...missingFromCloud];
  }, [proposals]);

  const unimportedCount = useMemo(() => {
    const cloudIds = new Set(proposals.map((p) => p.id));
    return TRACKER_PROPOSALS.filter((tp) => !cloudIds.has(tp.id)).length;
  }, [proposals]);

  const ballotItems = useMemo(
    () => mergedProposals.filter((p) => p.status === 'ballot'),
    [mergedProposals]
  );

  const filteredList = useMemo(() => {
    if (filter === 'proposed') {
      return mergedProposals.filter((p) => p.status === 'proposed');
    }
    if (filter === 'decided') {
      return mergedProposals.filter(
        (p) => p.status === 'passed' || p.status === 'failed' || p.status === 'tabled'
      );
    }
    return mergedProposals;
  }, [mergedProposals, filter]);

  const handleImportTrackerToCloud = async (promoteToBallot: boolean) => {
    if (!authUser || !isCommissioner) return;
    setImporting(true);
    setError(null);
    try {
      const cloudIds = new Set(proposals.map((p) => p.id));
      const toImport = TRACKER_PROPOSALS.filter((tp) => !cloudIds.has(tp.id));
      const created: RuleProposal[] = [];
      for (const tp of toImport) {
        const saved = await createCloudProposal({
          id: tp.id,
          season: tp.season,
          kind: promoteToBallot ? 'ballot' : 'proposal',
          status: promoteToBallot ? 'ballot' : 'proposed',
          article: tp.article,
          title: tp.title,
          summary: tp.summary,
          rationale: tp.rationale,
          submittedByName: tp.submittedByName,
        });
        created.push(saved);
      }
      setProposals((prev) => [...created, ...prev]);
    } catch (err) {
      setError(parseFriendlyError(err));
    } finally {
      setImporting(false);
    }
  };

  const handleFranchiseChange = (next: string) => {
    setSelectedFranchise(next);
    saveFranchise(next);
  };

  const handleSignInClick = async () => {
    setAuthBusy(true);
    setError(null);
    try {
      await onSignIn();
    } catch (err) {
      setError(parseFriendlyError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVote = async (proposal: RuleProposal, choice: VoteChoice) => {
    if (!authUser) {
      setError('Please sign in with Google to cast your vote.');
      return;
    }
    setBusyId(proposal.id);
    setError(null);
    const existingVote = proposal.votes.find((v) => v.voterUid === authUser.uid);

    try {
      if (existingVote?.choice === choice) {
        await removeCloudVote(proposal.id);
        setProposals((prev) =>
          prev.map((p) =>
            p.id === proposal.id
              ? { ...p, votes: p.votes.filter((v) => v.voterUid !== authUser.uid) }
              : p
          )
        );
      } else {
        const voterName = selectedFranchise || authUser.displayName || 'PGA Manager';
        const saved = await castCloudVote(proposal.id, voterName, choice);
        setProposals((prev) =>
          prev.map((p) => {
            if (p.id !== proposal.id) return p;
            const others = p.votes.filter((v) => v.voterUid !== authUser.uid);
            return { ...p, votes: [...others, saved] };
          })
        );
      }
    } catch (err) {
      setError(parseFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (
    proposal: RuleProposal,
    nextStatus: ProposalStatus
  ) => {
    setBusyId(proposal.id);
    setError(null);
    try {
      const nextKind: ProposalKind =
        nextStatus === 'ballot' ? 'ballot' : proposal.kind;

      // If this proposal is still only from the bundled PDF, create it in Firestore first
      if (proposal.createdBy === 'tracker-pdf') {
        const saved = await createCloudProposal({
          id: proposal.id,
          season: proposal.season,
          kind: nextKind,
          status: nextStatus,
          article: proposal.article,
          title: proposal.title,
          summary: proposal.summary,
          rationale: proposal.rationale,
          submittedByName: proposal.submittedByName,
        });
        setProposals((prev) => [saved, ...prev]);
      } else {
        await updateCloudProposal(proposal.id, {
          status: nextStatus,
          kind: nextKind,
        });
        setProposals((prev) =>
          prev.map((p) =>
            p.id === proposal.id ? { ...p, status: nextStatus, kind: nextKind } : p
          )
        );
      }
    } catch (err) {
      setError(parseFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (proposal: RuleProposal) => {
    setBusyId(proposal.id);
    setError(null);
    try {
      await deleteCloudProposal(proposal.id);
      setProposals((prev) => prev.filter((p) => p.id !== proposal.id));
    } catch (err) {
      setError(parseFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  const openCreate = (kind: ProposalKind) => {
    if (!authUser) {
      setError('Please sign in with Google first to submit a proposal.');
      return;
    }
    setComposerState({ open: true, mode: 'create', defaultKind: kind });
  };

  return (
    <div className="space-y-10">
      {/* Auth & Quick Action Bar */}
      <section className="rounded-2xl bg-[#0E2F21] border border-[#D4A843]/25 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#E8C15A] tracking-wide">
            Owners Meeting · Article X
            <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
            Universal League Board
            {isCommissioner && (
              <>
                <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                <span className="text-[#4ADE80]">Admin Mode Active</span>
              </>
            )}
          </p>
          <p className="text-sm text-[#C8DBD0] max-w-2xl leading-relaxed">
            Anyone can view proposed changes and live ballot tallies. Sign in with Google to submit a rule change or cast your vote (at least 6 votes cast · majority passes · tie fails). Commissioners &amp; admins sign in here too to manage ballots and rule changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {authUser ? (
            <>
              <div className="flex items-center gap-2">
                <label htmlFor="pga-franchise-select" className="text-xs text-[#9CB8A8] sr-only">
                  Your franchise
                </label>
                <select
                  id="pga-franchise-select"
                  value={selectedFranchise}
                  onChange={(e) => handleFranchiseChange(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#082016] border border-white/15 text-xs sm:text-sm text-[#FAF8F2] focus:outline-none focus:border-[#E8C15A]"
                >
                  {ACTIVE_MANAGERS.map((m) => (
                    <option key={m.id} value={`${m.teamName} (${m.name.split(' ')[0]})`}>
                      {m.teamName} ({m.name.split(' ')[0]})
                    </option>
                  ))}
                  {authUser.displayName && (
                    <option value={authUser.displayName}>{authUser.displayName}</option>
                  )}
                </select>
              </div>

              <button
                type="button"
                onClick={() => openCreate('proposal')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Propose Rule Change
              </button>

              {isCommissioner && (
                <button
                  type="button"
                  onClick={() => openCreate('ballot')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#FAF8F2] bg-[#14402D] hover:bg-[#1A5039] border border-[#D4A843]/35 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Vote className="w-4 h-4 text-[#E8C15A]" aria-hidden="true" />
                  Add Ballot Item
                </button>
              )}

              <button
                type="button"
                onClick={() => void onSignOut()}
                title={`Signed in as ${authUser.email ?? 'member'}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs text-[#9CB8A8] hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign out
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleSignInClick()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {authBusy ? 'Signing in...' : 'Sign in to Propose or Vote'}
            </button>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-[#7F1D1D]/25 border border-[#FCA5A5]/35 px-4 py-3 text-xs sm:text-sm text-[#FECACA] flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="p-1 text-[#FECACA]/75 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Article X Voting Rules Summary (from Tracker PDF Page 1) */}
      <div className="rounded-xl bg-[#0B2318] border border-white/[0.08] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs text-[#C8DBD0]">
        <p className="leading-relaxed">
          <span className="font-semibold text-[#F3D37A]">How Voting Works:</span>{' '}
          Proposals posted at least 7 days before the January Owners Meeting · Voting stays open 72 hours · One vote per franchise · Abstentions count toward the 6-manager minimum, but not as Yes/No · Tie fails · Changes take effect the following season.
        </p>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={RULE_TRACKER_PDF_URL}
            download="PGA_Rule_Changes.pdf"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8C15A] hover:text-[#FAF8F2] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Tracker PDF
          </a>
          {isCommissioner && unimportedCount > 0 && (
            <button
              type="button"
              disabled={importing}
              onClick={() => void handleImportTrackerToCloud(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              {importing ? 'Publishing...' : `Open All ${unimportedCount} for Live Voting`}
            </button>
          )}
        </div>
      </div>

      {/* Section 1: Offseason Ballot (Up for Vote) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <Vote className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
              <h2 className="font-display text-3xl font-bold text-[#FAF8F2]">
                Up for Vote · Offseason Ballot
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#9CB8A8] mt-1">
              Official proposals and offseason topics open for league voting. One vote per franchise.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadProposals()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8DBD0] hover:text-[#F3D37A] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08] px-6 py-10 text-center text-sm text-[#9CB8A8]">
            Loading offseason ballot...
          </div>
        ) : ballotItems.length === 0 ? (
          <div className="rounded-2xl bg-[#0A2519] border border-dashed border-[#D4A843]/30 px-6 py-10 text-center space-y-2">
            <p className="font-display text-2xl font-bold text-[#FAF8F2]">
              No Active Ballot Items Yet
            </p>
            <p className="text-xs sm:text-sm text-[#9CB8A8] max-w-lg mx-auto">
              Once proposals are promoted to the Owners Meeting ballot (or added directly by the commissioner), managers can cast live Yes / No / Abstain votes right here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {ballotItems.map((item) => {
              const yesVotes = item.votes.filter((v) => v.choice === 'yes');
              const noVotes = item.votes.filter((v) => v.choice === 'no');
              const abstainVotes = item.votes.filter((v) => v.choice === 'abstain');
              const totalCast = item.votes.length;
              const decidingVotes = yesVotes.length + noVotes.length;
              const yesPct = decidingVotes > 0 ? Math.round((yesVotes.length / decidingVotes) * 100) : 0;
              const noPct = decidingVotes > 0 ? Math.round((noVotes.length / decidingVotes) * 100) : 0;
              const myVote = authUser
                ? item.votes.find((v) => v.voterUid === authUser.uid)
                : undefined;
              const quorumMet = totalCast >= 6;
              const isBusy = busyId === item.id;

              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#0E2F21] border border-[#D4A843]/35 p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-xs font-medium text-[#F3D37A]">
                        {item.season} Offseason Ballot
                        <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                        {item.article}
                        <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                        <span className="text-[#9CB8A8] font-normal">
                          Submitted by {item.submittedByName}
                        </span>
                      </p>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] leading-tight">
                        {item.title}
                      </h3>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#F3D37A] whitespace-nowrap shrink-0">
                      {totalCast}/10 voted
                      {quorumMet ? ' · Quorum met' : ' · Need 6'}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm text-[#D6E4DC] leading-relaxed">
                    <p>{item.summary}</p>
                    {item.rationale && (
                      <p className="text-xs sm:text-sm text-[#9CB8A8]">
                        <span className="font-semibold text-[#C8DBD0]">Rationale:</span>{' '}
                        {item.rationale}
                      </p>
                    )}
                  </div>

                  {/* Vote Tally Strip */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
                      <div className="flex items-center gap-4">
                        <span className="text-[#4ADE80] font-semibold">
                          Yes: {yesVotes.length}
                        </span>
                        <span className="text-[#FCA5A5] font-semibold">
                          No: {noVotes.length}
                        </span>
                        <span className="text-[#9CB8A8]">
                          Abstain: {abstainVotes.length}
                        </span>
                      </div>
                      {decidingVotes > 0 && (
                        <span className="text-[#C8DBD0]">
                          {yesPct}% Yes · {noPct}% No
                        </span>
                      )}
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#082016] overflow-hidden flex">
                      {yesVotes.length > 0 && (
                        <div
                          style={{ width: `${(yesVotes.length / Math.max(totalCast, 1)) * 100}%` }}
                          className="h-full bg-[#4ADE80] transition-all"
                        />
                      )}
                      {noVotes.length > 0 && (
                        <div
                          style={{ width: `${(noVotes.length / Math.max(totalCast, 1)) * 100}%` }}
                          className="h-full bg-[#F87171] transition-all"
                        />
                      )}
                      {abstainVotes.length > 0 && (
                        <div
                          style={{ width: `${(abstainVotes.length / Math.max(totalCast, 1)) * 100}%` }}
                          className="h-full bg-[#64748B] transition-all"
                        />
                      )}
                    </div>
                  </div>

                  {/* Public Votes Cast */}
                  {item.votes.length > 0 && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] sm:text-xs text-[#9CB8A8]">
                      {item.votes.map((v) => (
                        <span key={v.voterUid}>
                          <span className="text-[#ECF3EE]">{v.voterName}</span>:{' '}
                          <span
                            className={
                              v.choice === 'yes'
                                ? 'text-[#4ADE80] font-semibold'
                                : v.choice === 'no'
                                  ? 'text-[#FCA5A5] font-semibold'
                                  : 'text-[#9CB8A8]'
                            }
                          >
                            {v.choice.toUpperCase()}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Cast Vote Actions */}
                  <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {(['yes', 'no', 'abstain'] as VoteChoice[]).map((choice) => {
                        const isMine = myVote?.choice === choice;
                        const label =
                          choice === 'yes' ? 'Vote Yes' : choice === 'no' ? 'Vote No' : 'Abstain';
                        const activeStyle =
                          choice === 'yes'
                            ? 'bg-[#10B981]/25 border-[#4ADE80]/60 text-[#4ADE80]'
                            : choice === 'no'
                              ? 'bg-[#EF4444]/25 border-[#FCA5A5]/60 text-[#FCA5A5]'
                              : 'bg-white/15 border-white/35 text-white';
                        return (
                          <button
                            key={choice}
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleVote(item, choice)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                              isMine
                                ? activeStyle
                                : 'bg-[#082016] border-white/12 text-[#C8DBD0] hover:border-[#E8C15A]/45 hover:text-white'
                            }`}
                          >
                            {isMine && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    {isCommissioner && (
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(item, 'passed')}
                          className="text-[#4ADE80] hover:text-white transition-colors cursor-pointer"
                        >
                          Mark Passed
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(item, 'failed')}
                          className="text-[#FCA5A5] hover:text-white transition-colors cursor-pointer"
                        >
                          Mark Failed
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(item, 'tabled')}
                          className="text-[#9CB8A8] hover:text-white transition-colors cursor-pointer"
                        >
                          Table
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(item)}
                          className="text-[#94A3B8] hover:text-[#F87171] transition-colors cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Proposed Rule Changes Board */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <Scale className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
              <h2 className="font-display text-3xl font-bold text-[#FAF8F2]">
                Proposed Rule Changes
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#9CB8A8] mt-1">
              Everyone can see recommendations here and add their own for the January Owners Meeting.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0E2F21] border border-white/[0.08] self-start">
            {(
              [
                { id: 'proposed', label: 'Proposed' },
                { id: 'decided', label: 'Decided' },
                { id: 'all', label: 'All' },
              ] as { id: ProposalFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#17402E] text-[#FAF8F2]'
                    : 'text-[#9CB8A8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08] px-6 py-10 text-center text-sm text-[#9CB8A8]">
            Loading proposed rule changes...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08] px-6 py-12 text-center space-y-3">
            <p className="font-display text-2xl font-bold text-[#FAF8F2]">
              {filter === 'proposed' ? 'No Rule Proposals Yet' : 'Nothing in This View Yet'}
            </p>
            <p className="text-xs sm:text-sm text-[#9CB8A8] max-w-md mx-auto">
              Be the first to recommend an offseason rule change so the whole league can review and discuss it in one shared place.
            </p>
            <button
              type="button"
              onClick={() => (authUser ? openCreate('proposal') : void handleSignInClick())}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {authUser ? 'Submit First Proposal' : 'Sign in to Submit Proposal'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredList.map((item) => {
              const meta = STATUS_META[item.status];
              const isOwner = Boolean(authUser && item.createdBy === authUser.uid);
              const canEdit = isCommissioner || (isOwner && item.status === 'proposed');
              const isBusy = busyId === item.id;
              const yesCount = item.votes.filter((v) => v.choice === 'yes').length;
              const noCount = item.votes.filter((v) => v.choice === 'no').length;

              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#0E2F21] border border-white/[0.08] p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-medium">
                        <span className={meta.colorClass}>{meta.label}</span>
                        <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                        <span className="text-[#E8C15A]">{item.season} Season</span>
                        <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
                        <span className="text-[#9CB8A8]">{item.article}</span>
                      </p>
                      <h3 className="font-display text-2xl font-bold text-[#FAF8F2] leading-tight">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#9CB8A8] whitespace-nowrap shrink-0">
                      By <span className="text-[#ECF3EE]">{item.submittedByName}</span>
                    </p>
                  </div>

                  <p className="text-sm text-[#D6E4DC] leading-relaxed">{item.summary}</p>
                  {item.rationale && (
                    <p className="text-xs sm:text-sm text-[#9CB8A8] leading-relaxed">
                      <span className="font-semibold text-[#C8DBD0]">Rationale:</span>{' '}
                      {item.rationale}
                    </p>
                  )}

                  {item.votes.length > 0 && item.status !== 'proposed' && (
                    <p className="text-xs font-mono tabular-nums text-[#9CB8A8]">
                      Final Tally: <span className="text-[#4ADE80]">{yesCount} Yes</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span className="text-[#FCA5A5]">{noCount} No</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>{item.votes.length} total votes</span>
                    </p>
                  )}

                  {item.votes.length === 0 && item.createdBy === 'tracker-pdf' ? (
                    <p className="text-[11px] text-[#9CB8A8]">
                      Ref: <span className="font-mono text-[#E8C15A]">{item.id}</span> · Loaded from 2026–2027 Rule Change Tracker PDF
                    </p>
                  ) : null}

                  {(canEdit || isCommissioner) && (
                    <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-4">
                        {isCommissioner && item.status === 'proposed' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusChange(item, 'ballot')}
                            className="font-semibold text-[#F3D37A] hover:text-white transition-colors cursor-pointer"
                          >
                            Move to Ballot
                          </button>
                        )}
                        {isCommissioner && item.status !== 'proposed' && item.status !== 'ballot' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusChange(item, 'ballot')}
                            className="text-[#F3D37A] hover:text-white transition-colors cursor-pointer"
                          >
                            Re-open on Ballot
                          </button>
                        )}
                        {isCommissioner && item.status === 'proposed' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleStatusChange(item, 'tabled')}
                            className="text-[#9CB8A8] hover:text-white transition-colors cursor-pointer"
                          >
                            Table
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-4">
                        {canEdit && item.createdBy !== 'tracker-pdf' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              setComposerState({
                                open: true,
                                mode: 'edit',
                                defaultKind: item.kind,
                                editing: item,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[#C8DBD0] hover:text-[#F3D37A] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            Edit
                          </button>
                        )}
                        {canEdit && item.createdBy !== 'tracker-pdf' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(item)}
                            className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-[#F87171] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {composerState.open && (
        <ProposalComposerModal
          mode={composerState.mode}
          defaultKind={composerState.defaultKind}
          defaultFranchise={selectedFranchise || authUser?.displayName || ACTIVE_MANAGERS[0].name}
          editing={composerState.editing}
          isCommissioner={isCommissioner}
          onClose={() => setComposerState({ open: false, mode: 'create', defaultKind: 'proposal' })}
          onSaved={(saved, isEdit) => {
            setComposerState({ open: false, mode: 'create', defaultKind: 'proposal' });
            if (isEdit) {
              setProposals((prev) =>
                prev.map((p) => (p.id === saved.id ? { ...p, ...saved, votes: p.votes } : p))
              );
            } else {
              setProposals((prev) => [saved, ...prev]);
            }
          }}
        />
      )}
    </div>
  );
}

interface ProposalComposerModalProps {
  mode: 'create' | 'edit';
  defaultKind: ProposalKind;
  defaultFranchise: string;
  editing?: RuleProposal;
  isCommissioner: boolean;
  onClose: () => void;
  onSaved: (proposal: RuleProposal, isEdit: boolean) => void;
}

function ProposalComposerModal({
  mode,
  defaultKind,
  defaultFranchise,
  editing,
  isCommissioner,
  onClose,
  onSaved,
}: ProposalComposerModalProps) {
  const [season, setSeason] = useState(editing?.season ?? 2027);
  const [kind, setKind] = useState<ProposalKind>(editing?.kind ?? defaultKind);
  const [article, setArticle] = useState(editing?.article ?? ARTICLE_OPTIONS[3]);
  const [submittedByName, setSubmittedByName] = useState(
    editing?.submittedByName ?? defaultFranchise
  );
  const [title, setTitle] = useState(editing?.title ?? '');
  const [summary, setSummary] = useState(editing?.summary ?? '');
  const [rationale, setRationale] = useState(editing?.rationale ?? '');
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || summary.trim().length < 3) {
      setLocalError('Please enter a clear title and proposed change summary.');
      return;
    }
    setSaving(true);
    setLocalError(null);
    saveFranchise(submittedByName);

    try {
      if (mode === 'edit' && editing) {
        await updateCloudProposal(editing.id, {
          season: isCommissioner ? season : editing.season,
          kind: isCommissioner ? kind : editing.kind,
          article,
          title,
          summary,
          rationale,
          submittedByName,
        });
        onSaved(
          {
            ...editing,
            season: isCommissioner ? season : editing.season,
            kind: isCommissioner ? kind : editing.kind,
            article: article.trim(),
            title: title.trim(),
            summary: summary.trim(),
            rationale: rationale.trim(),
            submittedByName: submittedByName.trim(),
            updatedAt: new Date().toISOString(),
          },
          true
        );
      } else {
        const effectiveKind: ProposalKind = isCommissioner ? kind : 'proposal';
        const effectiveStatus: ProposalStatus =
          isCommissioner && kind === 'ballot' ? 'ballot' : 'proposed';
        const created = await createCloudProposal({
          season,
          kind: effectiveKind,
          status: effectiveStatus,
          article,
          title,
          summary,
          rationale,
          submittedByName,
        });
        onSaved(created, false);
      }
    } catch (err) {
      setLocalError(parseFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[#0B2318] border border-[#D4A843]/35 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#071B12] border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2
              id="proposal-modal-title"
              className="font-display text-2xl font-bold text-[#FAF8F2]"
            >
              {mode === 'edit'
                ? 'Edit Proposal'
                : kind === 'ballot'
                  ? 'Add Offseason Ballot Item'
                  : 'Recommend a Rule Change'}
            </h2>
            <p className="text-xs text-[#9CB8A8] mt-0.5">
              Visible to the whole league immediately once saved.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#9CB8A8] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4 overflow-y-auto">
          {localError && (
            <p className="text-xs text-[#FECACA] bg-[#7F1D1D]/25 border border-[#FCA5A5]/30 rounded-lg px-3 py-2">
              {localError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#C8DBD0] mb-1.5">
                Submitted By (Team / Name)
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={submittedByName}
                onChange={(e) => setSubmittedByName(e.target.value)}
                placeholder="Taylor Made (Tyler)"
                className="w-full px-3 py-2 rounded-lg bg-[#082016] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E8C15A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C8DBD0] mb-1.5">
                Target Season
              </label>
              <input
                type="number"
                required
                min={2024}
                max={2100}
                value={season}
                onChange={(e) => setSeason(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#082016] border border-white/12 text-sm font-mono text-white focus:outline-none focus:border-[#E8C15A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#C8DBD0] mb-1.5">
                Constitution Article
              </label>
              <select
                value={article}
                onChange={(e) => setArticle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#082016] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E8C15A]"
              >
                {ARTICLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {isCommissioner && (
              <div>
                <label className="block text-xs font-medium text-[#C8DBD0] mb-1.5">
                  Placement
                </label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as ProposalKind)}
                  className="w-full px-3 py-2 rounded-lg bg-[#082016] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E8C15A]"
                >
                  <option value="proposal">Proposed Change (Review First)</option>
                  <option value="ballot">Offseason Ballot (Open for Vote)</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C8DBD0] mb-1.5">
              Proposal Title
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Add a 4th IR spot for dynasty rosters"
              className="w-full px-3 py-2 rounded-lg bg-[#082016] border border-white/12 text-sm text-white focus:outline-none focus:border-[#E8C15A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C8DBD0] mb-1.5">
              Proposed Change
            </label>
            <textarea
              rows={3}
              required
              minLength={3}
              maxLength={1000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe clearly what rule should change or what question the league is voting on..."
              className="w-full px-3 py-2 rounded-lg bg-[#082016] border border-white/12 text-sm text-white leading-relaxed focus:outline-none focus:border-[#E8C15A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C8DBD0] mb-1.5">
              Why It Helps the League (Optional)
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              placeholder="Share your reasoning for the Owners Meeting discussion..."
              className="w-full px-3 py-2 rounded-lg bg-[#082016] border border-white/12 text-sm text-white leading-relaxed focus:outline-none focus:border-[#E8C15A]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#C8DBD0] hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : mode === 'edit'
                  ? 'Save Changes'
                  : kind === 'ballot'
                    ? 'Post to Ballot'
                    : 'Submit Proposal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
