import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Vote } from 'lucide-react';
import { TRACKER_PROPOSALS } from '../data/offseasonProposals';
import { fetchCloudProposals } from '../services/leagueStore';
import type { ProposalStatus, RuleProposal } from '../types';

interface HomeOffseasonVotesBandProps {
  onOpenOffseason: () => void;
}

const STATUS_LABEL: Record<ProposalStatus, { text: string; colorClass: string }> = {
  ballot: { text: 'On Ballot', colorClass: 'text-[#F3D37A]' },
  proposed: { text: 'Proposed', colorClass: 'text-[#60A5FA]' },
  passed: { text: 'Passed', colorClass: 'text-[#4ADE80]' },
  failed: { text: 'Failed', colorClass: 'text-[#FCA5A5]' },
  tabled: { text: 'Tabled', colorClass: 'text-[#9CB8A8]' },
};

function shortArticleLabel(article: string): string {
  const match = article.match(/^Article\s+[IVX]+/i);
  if (match) return match[0];
  return article.split('·')[0].trim() || 'League Rule';
}

export function HomeOffseasonVotesBand({ onOpenOffseason }: HomeOffseasonVotesBandProps) {
  const [cloudProposals, setCloudProposals] = useState<RuleProposal[]>([]);
  const [tab, setTab] = useState<'open' | 'ballot' | 'proposed'>('open');

  useEffect(() => {
    let active = true;
    fetchCloudProposals()
      .then((rows) => {
        if (active && Array.isArray(rows)) {
          setCloudProposals(rows);
        }
      })
      .catch(() => {
        // Fallback to tracker proposals silently
      });
    return () => {
      active = false;
    };
  }, []);

  const mergedProposals = useMemo(() => {
    const cloudIds = new Set(cloudProposals.map((p) => p.id));
    const missing = TRACKER_PROPOSALS.filter((tp) => !cloudIds.has(tp.id));
    return [...cloudProposals, ...missing];
  }, [cloudProposals]);

  const ballotItems = useMemo(
    () => mergedProposals.filter((p) => p.status === 'ballot'),
    [mergedProposals]
  );

  const proposedItems = useMemo(
    () => mergedProposals.filter((p) => p.status === 'proposed'),
    [mergedProposals]
  );

  const openItems = useMemo(
    () => [...ballotItems, ...proposedItems],
    [ballotItems, proposedItems]
  );

  const visibleItems = useMemo(() => {
    const source =
      tab === 'ballot'
        ? ballotItems
        : tab === 'proposed'
          ? proposedItems
          : openItems;
    return source.slice(0, 6);
  }, [tab, ballotItems, proposedItems, openItems]);

  const totalForTab =
    tab === 'ballot'
      ? ballotItems.length
      : tab === 'proposed'
        ? proposedItems.length
        : openItems.length;

  return (
    <section
      aria-label="2027 Offseason Votes and Rule Proposals"
      className="rounded-2xl overflow-hidden bg-[#0A2419] border border-[#D4A843]/30 shadow-[0_14px_36px_rgba(0,0,0,0.32)]"
    >
      {/* Top Bar */}
      <div className="px-5 sm:px-6 py-3 bg-[#071A12] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-[#F3D37A]">
            Up Next · 2027 Owners Meeting
          </span>
          <span className="text-[#4E705D]" aria-hidden="true">·</span>
          <span className="text-[#C8DBD0] font-mono tabular-nums">
            {ballotItems.length > 0
              ? `${ballotItems.length} On Ballot · ${proposedItems.length} Proposed`
              : `${proposedItems.length} Open Rule Proposals`}
          </span>
          <span className="hidden sm:inline text-[#4E705D]" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-[#83A492]">
            Article 10.2 · Majority passes (min. 6 votes)
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenOffseason}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3D37A] hover:text-[#FAF8F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Vote className="w-3.5 h-3.5" aria-hidden="true" />
          Open Full Ballot &amp; Vote
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Main Horizontal Body */}
      <div className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#FAF8F2] leading-tight">
              Offseason Votes &amp; Rule Proposals
            </h2>
            <p className="text-xs sm:text-sm text-[#9CB8A8] mt-1">
              Review and vote on every proposed Constitution amendment ahead of the January Owners Meeting.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {ballotItems.length > 0 && (
              <div
                role="tablist"
                aria-label="Filter offseason agenda"
                className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#071A12] border border-white/[0.08]"
              >
                {(
                  [
                    { id: 'open', label: `All (${openItems.length})` },
                    { id: 'ballot', label: `Ballot (${ballotItems.length})` },
                    { id: 'proposed', label: `Proposed (${proposedItems.length})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    onClick={() => setTab(item.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      tab === item.id
                        ? 'bg-[#17402E] text-[#F3D37A]'
                        : 'text-[#9CB8A8] hover:text-[#FAF8F2]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenOffseason}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Vote &amp; Propose
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Clean 2-Column Agenda List (Zero Nested Cards) */}
        {visibleItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-8 divide-y divide-white/[0.06] md:divide-y-0 mt-1">
            {visibleItems.map((item) => {
              const statusInfo = STATUS_LABEL[item.status] ?? STATUS_LABEL.proposed;
              const yesVotes = item.votes.filter((v) => v.choice === 'yes').length;
              const noVotes = item.votes.filter((v) => v.choice === 'no').length;
              const totalVotes = item.votes.length;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={onOpenOffseason}
                  className="group w-full py-3.5 md:border-b md:border-white/[0.06] flex items-start justify-between gap-4 text-left hover:bg-white/[0.025] px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                      <span className="font-mono font-semibold text-[#E8C15A] tabular-nums">
                        {shortArticleLabel(item.article)}
                      </span>
                      <span className="text-[#4E705D]" aria-hidden="true">·</span>
                      <span className={`font-medium ${statusInfo.colorClass}`}>
                        {statusInfo.text}
                      </span>
                      {totalVotes > 0 && (
                        <>
                          <span className="text-[#4E705D]" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#C8DBD0]">
                            {yesVotes} Yes / {noVotes} No
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm sm:text-[15px] font-semibold text-[#FAF8F2] group-hover:text-[#F3D37A] transition-colors mt-1 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#9CB8A8] mt-0.5 line-clamp-1">
                      {item.summary}
                    </p>
                  </div>

                  <ArrowRight
                    className="w-4 h-4 text-[#6E927E] group-hover:text-[#F3D37A] group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#9CB8A8]">
            <p>No active ballot items yet. Submit a rule change proposal for the Owners Meeting.</p>
            <button
              type="button"
              onClick={onOpenOffseason}
              className="text-xs font-semibold text-[#F3D37A] hover:text-[#FAF8F2] whitespace-nowrap cursor-pointer"
            >
              Submit a Proposal →
            </button>
          </div>
        )}

        {/* Quiet Footer Strip */}
        <div className="mt-4 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-[#83A492]">
          <span>
            {totalForTab > visibleItems.length
              ? `Showing ${visibleItems.length} of ${totalForTab} open offseason items`
              : `${totalForTab} ${totalForTab === 1 ? 'item' : 'items'} on the 2027 Owners Meeting agenda`}
          </span>
          <button
            type="button"
            onClick={onOpenOffseason}
            className="inline-flex items-center gap-1 font-semibold text-[#F3D37A] hover:text-[#FAF8F2] transition-colors whitespace-nowrap cursor-pointer"
          >
            See all proposals &amp; submit an idea
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
