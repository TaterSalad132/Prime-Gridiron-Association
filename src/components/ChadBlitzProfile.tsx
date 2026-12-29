import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CHAD_BLITZ_BIO,
  CHAD_BLITZ_PORTRAIT,
  CHAD_BLITZ_QUOTES,
  CHAD_BLITZ_TITLES,
  CHAD_LEAGUE_BEATS,
  CHAD_PREDICTION_RECORD,
  CHAD_RECENT_RECEIPTS,
  CHAD_SEGMENTS,
} from '../data/chadBlitz';
import type { BanterPost } from '../types';

interface ChadBlitzProfileProps {
  posts: BanterPost[];
  onOpenArticle: (postId: string) => void;
}

type ArticleShelfFilter = 'all' | 'championship' | 'weekly';

export function ChadBlitzProfile({
  posts,
  onOpenArticle,
}: ChadBlitzProfileProps) {
  const [articleFilter, setArticleFilter] = useState<ArticleShelfFilter>('all');
  const [portraitFailed, setPortraitFailed] = useState(false);

  const filteredArticles = useMemo(() => {
    if (articleFilter === 'championship') {
      return posts.filter(
        (p) =>
          p.category === 'championship' ||
          /championship|green jacket|classic/i.test(`${p.week} ${p.title}`)
      );
    }
    if (articleFilter === 'weekly') {
      return posts.filter(
        (p) =>
          p.category === 'weekly' ||
          (!p.category && !/championship|green jacket|classic/i.test(`${p.week} ${p.title}`))
      );
    }
    return posts;
  }, [posts, articleFilter]);

  const winPct =
    CHAD_PREDICTION_RECORD.wins + CHAD_PREDICTION_RECORD.losses > 0
      ? (
          (CHAD_PREDICTION_RECORD.wins /
            (CHAD_PREDICTION_RECORD.wins + CHAD_PREDICTION_RECORD.losses)) *
          100
        ).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-12">
      {/* Author Hero */}
      <section className="rounded-xl overflow-hidden bg-[#0D261B] border border-[#D4A843]/25 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-4 relative bg-[#1A0D0A] min-h-[340px] lg:min-h-[420px] flex items-center justify-center overflow-hidden">
          {!portraitFailed ? (
            <img
              src={CHAD_BLITZ_PORTRAIT}
              alt="Chad Blitz, Senior PGA Beat Writer"
              referrerPolicy="no-referrer"
              onError={() => setPortraitFailed(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#2B120B] to-[#06150E] px-6 text-center">
              <span className="font-display text-6xl font-bold text-[#EBC96E]">CB</span>
              <span className="text-xs text-[#CBD5E1] mt-2">Chad Blitz</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#EBC96E] tracking-wide">
              ZCN · Zero Coverage Network
              <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
              The Voice of the League
              <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
              Wednesdays at Noon ET
            </p>
            <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-white leading-[0.98]">
              Chad Blitz
            </h1>
            <p className="text-xs sm:text-[13px] text-[#34D399] font-medium leading-relaxed">
              {CHAD_BLITZ_TITLES.join(' · ')}
            </p>

            <div className="space-y-3 text-sm sm:text-[15px] text-[#D8E1EB] leading-relaxed max-w-2xl pt-1">
              {CHAD_BLITZ_BIO.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/[0.08]">
            <div>
              <p className="text-xs text-[#94A3B8]">Blitz Lock Record</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#EBC96E] tabular-nums mt-0.5">
                {CHAD_PREDICTION_RECORD.wins}–{CHAD_PREDICTION_RECORD.losses}
              </p>
              <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums mt-0.5">
                {winPct}% accuracy
              </p>
            </div>
            <div>
              <p className="text-xs text-[#94A3B8]">Published Columns</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums mt-0.5">
                {posts.length}
              </p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">
                Active archive
              </p>
            </div>
            <div>
              <p className="text-xs text-[#94A3B8]">Humility Rating</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#F87171] tabular-nums mt-0.5">
                0%
              </p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">
                Confirmed by Chad
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Prediction Record & The Receipts */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              The Blitz Lock &amp; Receipts
            </h2>
            <p className="text-sm text-[#94A3B8] mt-0.5">
              {CHAD_PREDICTION_RECORD.note}
            </p>
          </div>
          <p className="font-mono text-sm font-semibold text-[#34D399] tabular-nums">
            {CHAD_PREDICTION_RECORD.wins}W – {CHAD_PREDICTION_RECORD.losses}L
            {CHAD_PREDICTION_RECORD.pending > 0 && ` (${CHAD_PREDICTION_RECORD.pending} pending)`}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHAD_RECENT_RECEIPTS.map((receipt) => {
            const labelColor =
              receipt.result === 'hit'
                ? 'text-[#34D399]'
                : receipt.result === 'miss'
                  ? 'text-[#F87171]'
                  : 'text-[#EBC96E]';
            const labelText =
              receipt.result === 'hit'
                ? 'Hit'
                : receipt.result === 'miss'
                  ? 'Miss'
                  : 'Pending';

            return (
              <div
                key={receipt.id}
                className="rounded-xl bg-[#0D261B] border border-white/[0.08] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#94A3B8] font-medium">{receipt.weekLabel}</span>
                  <span className={`font-mono font-semibold uppercase tracking-wide ${labelColor}`}>
                    {labelText}
                  </span>
                </div>
                <p className="text-sm sm:text-[15px] font-semibold text-white">
                  {receipt.pick}
                </p>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  {receipt.note}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Published Articles Shelf */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Published Articles
            </h2>
            <p className="text-sm text-[#94A3B8] mt-0.5">
              Weekly columns, power rankings, and Green Jacket Classic previews.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0D261B] rounded-lg border border-white/[0.06] self-start">
            {(
              [
                { id: 'all', label: 'All Articles' },
                { id: 'championship', label: 'Championship' },
                { id: 'weekly', label: 'Weekly Columns' },
              ] as { id: ArticleShelfFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setArticleFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  articleFilter === tab.id
                    ? 'bg-[#17402E] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-white/[0.06] rounded-xl bg-[#0D261B] border border-white/[0.08] overflow-hidden">
          {filteredArticles.length === 0 ? (
            <p className="px-6 py-10 text-sm text-[#94A3B8] text-center">
              No articles in this category yet.
            </p>
          ) : (
            filteredArticles.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenArticle(post.id)}
                className="w-full text-left px-5 sm:px-6 py-5 hover:bg-[#133526] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1.5 min-w-0">
                  <p className="text-xs text-[#EBC96E] font-medium">
                    {post.season} Season
                    <span className="mx-2 text-[#475569]" aria-hidden="true">·</span>
                    {post.week}
                    <span className="mx-2 text-[#475569]" aria-hidden="true">·</span>
                    <span className="text-[#94A3B8] font-normal">{post.date}</span>
                  </p>
                  <h3 className="font-display text-2xl font-bold text-white tracking-tight truncate">
                    {post.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] line-clamp-2 max-w-3xl">
                    {post.excerpt}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34D399] whitespace-nowrap shrink-0">
                  Read Column
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))
          )}
        </div>
      </section>

      {/* Featured Quotes */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl font-bold tracking-tight text-white">
          Featured Quotes
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CHAD_BLITZ_QUOTES.map((quote) => (
            <blockquote
              key={quote}
              className="rounded-xl bg-[#0D261B] border border-white/[0.08] p-5 text-sm text-[#ECF3EE] leading-relaxed"
            >
              {quote}
            </blockquote>
          ))}
        </div>
      </section>

      {/* Beat Notes & Recurring Segments */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-xl bg-[#0D261B] border border-white/[0.08] p-6 space-y-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              League Beat Notes
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Ongoing editorial storylines across the PGA locker room.
            </p>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {CHAD_LEAGUE_BEATS.map((beat) => (
              <div key={beat.manager} className="py-3.5 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-white">
                  {beat.manager}
                  <span className="mx-2 text-[#475569] font-normal" aria-hidden="true">·</span>
                  <span className="text-xs font-normal text-[#EBC96E]">{beat.role}</span>
                </p>
                <p className="text-xs text-[#CBD5E1] mt-1 leading-relaxed">
                  {beat.note}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-[#0D261B] border border-white/[0.08] p-6 space-y-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Recurring Weekly Segments
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Published every Wednesday at noon ET during active league weeks.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3">
            {CHAD_SEGMENTS.map((seg) => (
              <div key={seg.name} className="border-b border-white/[0.05] pb-2.5">
                <p className="text-sm font-semibold text-white">{seg.name}</p>
                <p className="text-xs text-[#94A3B8] mt-0.5 leading-snug">{seg.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
