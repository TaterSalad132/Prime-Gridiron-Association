import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Link2,
  Loader2,
  PenLine,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CHAD_BLITZ_PORTRAIT } from '../data/chadBlitz';
import { BANTER_FOOTBALL_IMAGE, BANTER_STADIUM_IMAGE } from '../data/mockLeague';
import type { BanterPost, ChadBlitzSchedule } from '../types';

interface BanterViewProps {
  posts: BanterPost[];
  initialPostId?: string | null;
  onClearInitialPost?: () => void;
  onSelectPostId?: (postId: string | null) => void;
  onOpenAuthorProfile: () => void;
  onAddPost: (post: BanterPost) => void;
  onDeletePost: (id: string) => void;
  currentWeek: number;
  chadSchedule: ChadBlitzSchedule | null;
  generatingChad: boolean;
  chadError: string | null;
  onClearChadError: () => void;
  onGenerateChadColumn: (week?: number) => Promise<BanterPost>;
}

function formatNextDropEt(iso: string): string | null {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return null;
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(dt);
  } catch {
    return null;
  }
}

export function BanterView({
  posts,
  initialPostId,
  onClearInitialPost,
  onSelectPostId,
  onOpenAuthorProfile,
  onAddPost,
  onDeletePost,
  currentWeek,
  chadSchedule,
  generatingChad,
  chadError,
  onClearChadError,
  onGenerateChadColumn,
}: BanterViewProps) {
  const [selectedPostId, setSelectedPostId] = useState<string | null>(
    initialPostId ?? null
  );
  const [seasonFilter, setSeasonFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [writerModalOpen, setWriterModalOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const nextDropLabel = chadSchedule?.nextWednesdayIso
    ? formatNextDropEt(chadSchedule.nextWednesdayIso)
    : null;

  const selectPost = (postId: string | null) => {
    setSelectedPostId(postId);
    onSelectPostId?.(postId);
  };

  useEffect(() => {
    if (initialPostId) {
      setSelectedPostId(initialPostId);
      onClearInitialPost?.();
    }
  }, [initialPostId, onClearInitialPost]);

  const handleCopyArticleLink = async (postId: string) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}${window.location.search}#zcn/${encodeURIComponent(postId)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(postId);
    } catch {
      try {
        const input = document.createElement('textarea');
        input.value = shareUrl;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        setCopiedId(postId);
      } catch {
        // Ignore clipboard errors in restricted iframes
      }
    }
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === postId ? null : prev));
    }, 2000);
  };

  const seasons = useMemo(
    () => Array.from(new Set(posts.map((p) => p.season))).sort((a, b) => b - a),
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesSeason = seasonFilter === 'all' || post.season === seasonFilter;
      const matchesSearch =
        !query ||
        post.title.toLowerCase().includes(query) ||
        post.week.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query);
      return matchesSeason && matchesSearch;
    });
  }, [posts, seasonFilter, searchQuery]);

  const activePost = useMemo(
    () => posts.find((p) => p.id === selectedPostId) ?? null,
    [posts, selectedPostId]
  );

  const renderAuthorChip = (authorName: string) => {
    const isChad = /chad blitz/i.test(authorName);
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenAuthorProfile();
        }}
        className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] hover:text-[#EBC96E] transition-colors cursor-pointer"
      >
        {isChad && !avatarFailed ? (
          <img
            src={CHAD_BLITZ_PORTRAIT}
            alt="Chad Blitz"
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
            className="w-6 h-6 rounded-full object-cover object-top border border-[#D4A843]/40 shrink-0"
          />
        ) : (
          <span className="w-6 h-6 rounded-full bg-[#D4A843]/15 text-[#EBC96E] border border-[#D4A843]/30 font-display text-[11px] font-bold flex items-center justify-center shrink-0">
            CB
          </span>
        )}
        <span className="font-medium">{authorName}</span>
      </button>
    );
  };

  if (activePost) {
    const coverFailed = failedImages[activePost.id];
    return (
      <article className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => selectPost(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Weekly Banter
          </button>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => void handleCopyArticleLink(activePost.id)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8C15A] hover:text-[#FAF8F2] transition-colors cursor-pointer"
            >
              {copiedId === activePost.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span className="text-[#4ADE80]">Copied!</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  Copy Link
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onDeletePost(activePost.id);
                selectPost(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F87171] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Post
            </button>
          </div>
        </div>

        <header className="space-y-3 pt-2">
          <p className="text-xs sm:text-[13px] font-medium text-[#EBC96E]">
            {activePost.season} Season
            <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
            {activePost.week}
            <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
            <span className="text-[#94A3B8] font-normal">{activePost.date}</span>
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.05] [text-wrap:balance]">
            {activePost.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {renderAuthorChip(activePost.author)}
            <span className="text-xs text-[#64748B]" aria-hidden="true">·</span>
            <span className="text-xs text-[#94A3B8]">Senior PGA Beat Writer</span>
            <span className="text-xs text-[#64748B]" aria-hidden="true">·</span>
            <span className="text-xs text-[#94A3B8]">{activePost.readTime}</span>
          </div>
        </header>

        {activePost.coverImage && !coverFailed && (
          <div
            className={`rounded-xl overflow-hidden border border-white/[0.08] ${
              activePost.coverImage.includes('construction_33383f9a')
                ? 'bg-[#05091E] max-w-md mx-auto aspect-square'
                : 'bg-[#0D261B] aspect-[16/9]'
            }`}
          >
            <img
              src={activePost.coverImage}
              alt={activePost.coverAlt || activePost.title}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedImages((prev) => ({ ...prev, [activePost.id]: true }))
              }
              className={`w-full h-full object-center ${
                activePost.coverImage.includes('construction_33383f9a')
                  ? 'object-contain'
                  : 'object-cover'
              }`}
            />
          </div>
        )}

        <div className="space-y-5 text-[16px] leading-[1.72] text-[#D8E1EB] pt-2">
          {activePost.content.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        {activePost.superlatives && activePost.superlatives.length > 0 && (
          <section className="mt-8 rounded-xl bg-[#0D261B] border border-white/[0.08] p-6">
            <h2 className="font-display text-2xl font-bold text-white mb-4">
              Weekly Honors &amp; Receipts
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
              {activePost.superlatives.map((item, idx) => (
                <div
                  key={item.label}
                  className={idx > 0 ? 'pt-4 sm:pt-0 sm:pl-5' : ''}
                >
                  <p className="text-xs font-medium text-[#EBC96E]">{item.label}</p>
                  <p className="text-sm font-semibold text-white mt-1">
                    {item.winner}
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="pt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => selectPost(null)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            All ZCN Columns
          </button>

          <button
            type="button"
            onClick={onOpenAuthorProfile}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#EBC96E] hover:text-white transition-colors cursor-pointer"
          >
            More from Chad Blitz
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-xs font-medium text-[#EBC96E] mb-1.5">
            ZCN · Zero Coverage Network
            <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
            By Chad Blitz
            <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
            {posts.length} {posts.length === 1 ? 'Column' : 'Columns'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-none">
            Weekly Banter
          </h1>
          <p className="mt-2 inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#9CB8A8]">
            <Clock className="w-3.5 h-3.5 text-[#E8C15A] shrink-0" aria-hidden="true" />
            <span>Auto-writes from Sleeper every Wednesday at 12:00 PM ET</span>
            {nextDropLabel && (
              <>
                <span className="text-[#64748B]" aria-hidden="true">·</span>
                <span className="text-[#CBD5E1] tabular-nums">Next: {nextDropLabel} ET</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            disabled={generatingChad}
            onClick={() => {
              onClearChadError();
              setWriterModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] disabled:opacity-65 disabled:cursor-wait rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {generatingChad ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Writing…
              </>
            ) : (
              <>
                <PenLine className="w-4 h-4" />
                Have Chad Write
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#FAF8F2] bg-[#0E2F21] hover:bg-[#17402E] border border-white/[0.12] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Post
          </button>
        </div>
      </section>

      {chadError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl bg-[#2A1515] border border-[#F87171]/35 px-4 py-3 text-sm text-[#FECACA]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#F87171] mt-0.5 shrink-0" />
            <p className="leading-relaxed">{chadError}</p>
          </div>
          <button
            type="button"
            onClick={onClearChadError}
            aria-label="Dismiss error"
            className="p-1 text-[#FCA5A5] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#0D261B] rounded-lg border border-white/[0.06] self-start">
          <button
            type="button"
            onClick={() => setSeasonFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              seasonFilter === 'all'
                ? 'bg-[#17402E] text-white'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            All Seasons
          </button>
          {seasons.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setSeasonFilter(yr)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors font-mono tabular-nums cursor-pointer whitespace-nowrap ${
                seasonFilter === yr
                  ? 'bg-[#17402E] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search recaps..."
            aria-label="Search banter posts"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0D261B] border border-white/[0.08] text-sm text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#D4A843]"
          />
        </div>
      </div>

      {/* Blog Feed */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-xl bg-[#0D261B] border border-white/[0.08] px-6 py-14 text-center">
          <p className="font-display text-2xl font-bold text-white">No Posts Match</p>
          <p className="text-sm text-[#94A3B8] mt-1.5">
            Adjust your search filter or publish a new weekly recap.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredPosts.map((post, index) => {
            const isLead = index === 0 && !searchQuery.trim();
            const imgFailed = failedImages[post.id];

            return (
              <article
                key={post.id}
                onClick={() => selectPost(post.id)}
                className={`group rounded-xl overflow-hidden bg-[#0D261B] border border-white/[0.08] hover:border-[#D4A843]/35 transition-colors cursor-pointer grid ${
                  isLead
                    ? 'grid-cols-1 lg:grid-cols-12 items-stretch'
                    : 'grid-cols-1 md:grid-cols-12 items-stretch'
                }`}
              >
                <div
                  className={`${
                    isLead ? 'lg:col-span-6' : 'md:col-span-4'
                  } relative overflow-hidden ${
                    post.coverImage?.includes('construction_33383f9a')
                      ? 'bg-[#05091E] aspect-square lg:aspect-auto lg:min-h-[300px]'
                      : 'bg-[#0A1E15] min-h-[210px]'
                  }`}
                >
                  {post.coverImage && !imgFailed ? (
                    <img
                      src={post.coverImage}
                      alt={post.coverAlt || post.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [post.id]: true }))
                      }
                      className={`w-full h-full object-center transition-transform duration-300 group-hover:scale-[1.02] ${
                        post.coverImage.includes('construction_33383f9a')
                          ? 'object-contain p-2'
                          : 'object-cover'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#133526] to-[#06150E] px-6 text-center">
                      <span className="font-display text-2xl font-bold text-[#EBC96E]">
                        {post.season} · {post.week}
                      </span>
                    </div>
                  )}
                </div>

                <div
                  className={`${
                    isLead ? 'lg:col-span-6 p-6 sm:p-8' : 'md:col-span-8 p-5 sm:p-6'
                  } flex flex-col justify-between gap-4`}
                >
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-[#EBC96E]">
                      {post.season} Season
                      <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
                      {post.week}
                      <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
                      <span className="text-[#94A3B8] font-normal">{post.date}</span>
                    </p>

                    <h2
                      className={`font-display font-bold tracking-tight text-white group-hover:text-[#EBC96E] transition-colors leading-[1.08] [text-wrap:balance] ${
                        isLead ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                      }`}
                    >
                      {post.title}
                    </h2>

                    <p className="text-sm sm:text-[15px] text-[#CBD5E1] leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      {renderAuthorChip(post.author)}
                      <span className="text-[#475569] hidden sm:inline" aria-hidden="true">·</span>
                      <span className="text-[#94A3B8] hidden sm:inline">{post.readTime}</span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#34D399] group-hover:text-[#EBC96E] transition-colors whitespace-nowrap shrink-0">
                      Read Column
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Chad Blitz Live Sleeper Writer Modal */}
      {writerModalOpen && (
        <WriteChadColumnModal
          currentWeek={currentWeek}
          schedule={chadSchedule}
          generating={generatingChad}
          onClose={() => {
            if (!generatingChad) setWriterModalOpen(false);
          }}
          onGenerate={async (week) => {
            const post = await onGenerateChadColumn(week);
            setWriterModalOpen(false);
            selectPost(post.id);
          }}
        />
      )}

      {/* New Post Composer Modal */}
      {composerOpen && (
        <NewPostModal
          onClose={() => setComposerOpen(false)}
          onPublish={(post) => {
            onAddPost(post);
            setComposerOpen(false);
            selectPost(post.id);
          }}
        />
      )}
    </div>
  );
}

interface WriteChadColumnModalProps {
  currentWeek: number;
  schedule: ChadBlitzSchedule | null;
  generating: boolean;
  onClose: () => void;
  onGenerate: (week?: number) => Promise<void>;
}

function WriteChadColumnModal({
  currentWeek,
  schedule,
  generating,
  onClose,
  onGenerate,
}: WriteChadColumnModalProps) {
  const [selectedWeek, setSelectedWeek] = useState<string>('auto');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const weekNum = selectedWeek === 'auto' ? undefined : Number(selectedWeek);
    try {
      await onGenerate(weekNum);
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Chad Blitz could not finish that draft. Please try again.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chad-writer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-[#0D261B] border border-[#D4A843]/25 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h2 id="chad-writer-title" className="font-display text-2xl font-bold text-white">
              ZCN Press Box
            </h2>
            <p className="text-xs text-[#9CB8A8] mt-0.5">
              Live Sleeper standings, scores, matchups &amp; wire activity
            </p>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={onClose}
            aria-label="Close press box"
            className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-[#D8E1EB] leading-relaxed">
            Chad automatically files a new column every{' '}
            <span className="text-[#EBC96E] font-medium">Wednesday at 12:00 PM ET</span>.
            Need an edition right now? Tell him which week to pull from Sleeper.
          </p>

          <div>
            <label
              htmlFor="chad-week-select"
              className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
            >
              Sleeper Week
            </label>
            <select
              id="chad-week-select"
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(e.target.value)}
              disabled={generating}
              className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
            >
              <option value="auto">
                Current Sleeper Week (Week {currentWeek})
              </option>
              {Array.from({ length: 18 }, (_, i) => i + 1).map((wk) => (
                <option key={wk} value={String(wk)}>
                  Week {wk}
                </option>
              ))}
            </select>
          </div>

          {schedule && !schedule.geminiConfigured && (
            <div className="rounded-lg bg-[#2A2210] border border-[#E8C15A]/30 px-3.5 py-2.5 text-xs text-[#F4D67E] leading-relaxed">
              Live writing requires <code className="font-mono">GEMINI_API_KEY</code> to be set
              in Settings → Secrets.
            </div>
          )}

          {localError && (
            <div className="rounded-lg bg-[#2A1515] border border-[#F87171]/35 px-3.5 py-2.5 text-xs text-[#FECACA] leading-relaxed">
              {localError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              disabled={generating}
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:text-white hover:bg-white/5 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] disabled:opacity-65 disabled:cursor-wait rounded-lg transition-colors cursor-pointer"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Chad Is Writing…
                </>
              ) : (
                <>
                  <PenLine className="w-4 h-4" />
                  Write &amp; Publish
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface NewPostModalProps {
  onClose: () => void;
  onPublish: (post: BanterPost) => void;
}

function NewPostModal({ onClose, onPublish }: NewPostModalProps) {
  const [season, setSeason] = useState(2026);
  const [week, setWeek] = useState('Week 17 Recap');
  const [category, setCategory] = useState<'weekly' | 'championship' | 'special'>('weekly');
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [coverChoice, setCoverChoice] = useState<'stadium' | 'football'>('stadium');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const paragraphs = body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const words = body.trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.round(words / 200));

    onPublish({
      id: `post-${Date.now()}`,
      season: Number(season) || 2026,
      week: week.trim() || 'Weekly Recap',
      category,
      title: title.trim(),
      date: new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      author: 'Chad Blitz',
      readTime: `${mins} min read`,
      excerpt: excerpt.trim() || paragraphs[0]?.slice(0, 180) || '',
      content: paragraphs.length > 0 ? paragraphs : [excerpt.trim()],
      coverImage: coverChoice === 'stadium' ? BANTER_STADIUM_IMAGE : BANTER_FOOTBALL_IMAGE,
      coverAlt:
        coverChoice === 'stadium'
          ? 'Floodlit football stadium at dusk'
          : 'Leather football on emerald stadium turf',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-banter-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-[#0D261B] border border-white/10 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h2 id="new-banter-title" className="font-display text-2xl font-bold text-white">
              Publish Chad Blitz Column
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Byline automatically set to Chad Blitz · ZCN (Zero Coverage Network)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Season
              </label>
              <input
                type="number"
                required
                min={2012}
                max={2100}
                value={season}
                onChange={(e) => setSeason(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm font-mono focus:outline-none focus:border-[#D4A843]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Week Label
              </label>
              <input
                type="text"
                required
                value={week}
                onChange={(e) => setWeek(e.target.value)}
                placeholder="Week 17 Recap"
                className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as 'weekly' | 'championship' | 'special')
                }
                className="w-full px-2.5 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
              >
                <option value="weekly">Weekly</option>
                <option value="championship">Championship</option>
                <option value="special">Special</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Headline
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="The Blitz Report: Post-Classic Fallout"
              className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Excerpt
            </label>
            <input
              type="text"
              required
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="One-sentence teaser shown on the feed card..."
              className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm focus:outline-none focus:border-[#D4A843]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Article Body
            </label>
            <textarea
              rows={6}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Separate paragraphs with a blank line..."
              className="w-full px-3 py-2 rounded-lg bg-[#06150E] border border-white/12 text-white text-sm leading-relaxed focus:outline-none focus:border-[#D4A843]"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-[#CBD5E1] mb-2">Header Artwork</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCoverChoice('stadium')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  coverChoice === 'stadium'
                    ? 'bg-[#D4A843]/15 border-[#D4A843]/40 text-[#EBC96E]'
                    : 'bg-[#06150E] border-white/10 text-[#94A3B8] hover:text-white'
                }`}
              >
                Stadium Lights
              </button>
              <button
                type="button"
                onClick={() => setCoverChoice('football')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  coverChoice === 'football'
                    ? 'bg-[#D4A843]/15 border-[#D4A843]/40 text-[#EBC96E]'
                    : 'bg-[#06150E] border-white/10 text-[#94A3B8] hover:text-white'
                }`}
              >
                Turf &amp; Leather
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#CBD5E1] hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] rounded-lg transition-colors cursor-pointer"
            >
              Publish Column
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
