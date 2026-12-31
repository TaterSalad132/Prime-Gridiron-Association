import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CHAD_BLITZ_PORTRAIT } from '../data/chadBlitz';
import {
  ACTIVE_MANAGERS,
  getDefendingChampionManager,
  getDefendingChampionRow,
  getEffectiveManagerAvatar,
  isGreenJacketAvatarUrl,
} from '../data/managers';
import {
  GREEN_JACKET_TEASER_IMAGE,
  MASTERS_HERO_IMAGE,
  NICOLETTA_MEMORIAL_IMAGE,
  OFFICIAL_WIN_LIST,
  PGA_LOGO_IMAGE,
  PRESIDENTS_CUP_IMAGE,
} from '../data/mockLeague';
import type { ActiveManagerProfile } from '../data/managers';
import type { BanterPost, LeagueSnapshot, SeasonHistoryRow } from '../types';

interface HomeViewProps {
  snapshot: LeagueSnapshot;
  historyRows: SeasonHistoryRow[];
  latestPost?: BanterPost;
  onViewStandings: () => void;
  onViewMatchups: () => void;
  onViewHistory: () => void;
  onViewBanter: () => void;
  onViewChad: () => void;
  onOpenArticle: (postId: string) => void;
  onOpenManager: (manager: ActiveManagerProfile) => void;
  onViewOffseason?: () => void;
}

export function HomeView({
  snapshot,
  historyRows,
  latestPost,
  onViewStandings,
  onViewMatchups,
  onViewHistory,
  onViewBanter,
  onViewChad,
  onOpenArticle,
  onOpenManager,
  onViewOffseason,
}: HomeViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);
  const [teaserFailed, setTeaserFailed] = useState(false);
  const [cupFailed, setCupFailed] = useState(false);
  const [nicolettaFailed, setNicolettaFailed] = useState(false);
  const [chadFailed, setChadFailed] = useState(false);

  const defendingRow = getDefendingChampionRow(historyRows);
  const defendingChamp = getDefendingChampionManager(historyRows);
  const defendingChampAvatar = defendingChamp
    ? getEffectiveManagerAvatar(defendingChamp, historyRows)
    : null;
  const defendingAvatarIsJacket = isGreenJacketAvatarUrl(defendingChampAvatar);

  const latestNicolettaRow = [...historyRows]
    .sort((a, b) => b.year - a.year)
    .find((row) => {
      if (row.isMemorialTribute) return false;
      const val = row.lastPlace?.trim().toLowerCase() ?? '';
      return val.length > 0 && val !== '—' && val !== '-' && val !== 'tbd' && val !== 'in progress';
    });

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* 1. Sunlit Augusta Clubhouse Hero */}
      <section className="relative rounded-2xl overflow-hidden border border-[#D4A843]/30 bg-[#0C2E20] shadow-[0_24px_60px_rgba(0,0,0,0.42)]">
        {!heroFailed && (
          <img
            src={MASTERS_HERO_IMAGE}
            alt="Sunlit Masters emerald green football field lined with Georgia pines and blooming azaleas"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#052316]/90 via-[#072B1C]/62 to-[#062015]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#051F14]/82 via-transparent to-[#051F14]/20"
        />

        <div className="relative z-10 px-6 sm:px-10 lg:px-14 py-14 sm:py-20 lg:py-24 max-w-3xl">
          <div className="flex items-center gap-3.5 mb-6">
            <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-[#05091E] border border-[#D4A843]/50 shadow-lg shrink-0 flex items-center justify-center">
              <img
                src={PGA_LOGO_IMAGE}
                alt="Official PGA League Logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain p-1"
              />
            </span>
            <p className="text-xs sm:text-sm font-medium text-[#F3D37A] tracking-wide drop-shadow-sm">
              Est. 2012
              <span className="mx-2 text-white/50" aria-hidden="true">·</span>
              Professional Gridiron Association
            </p>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-[68px] font-bold tracking-tight text-[#FAF8F2] leading-[0.98] [text-wrap:balance] drop-shadow-[0_2px_16px_rgba(0,0,0,0.45)]">
            A Tradition Unlike Any Other.…
            <span className="block text-[#F3D37A] mt-1">Just Louder</span>
          </h1>

          <p className="text-base sm:text-lg text-[#EEF3EE] mt-5 leading-relaxed max-w-xl drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
            Welcome home to The PGA — where friends gather every Sunday, legends earn their name on the Presidents Cup, and over a decade of league stories live forever.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 mt-8">
            <button
              type="button"
              onClick={onViewStandings}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {snapshot.season} Standings
            </button>
            <button
              type="button"
              onClick={onViewHistory}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#FAF8F2] bg-[#062015]/60 hover:bg-[#062015]/80 backdrop-blur-sm border border-[#FAF8F2]/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Trophy Room &amp; History
            </button>
            {onViewOffseason && (
              <button
                type="button"
                onClick={onViewOffseason}
                className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-medium text-[#F3D37A] hover:text-[#FAF8F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer drop-shadow-sm"
              >
                Rules &amp; Offseason Votes
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. Classic Augusta-Style Open League Snapshot */}
      <section
        aria-label="League snapshot"
        className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#D4A843]/25 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.10]"
      >
        <div className="py-6 px-4 sm:px-6 text-center">
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#F3D37A] tabular-nums leading-none">
            14
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#FAF8F2] mt-2">
            Seasons Played
          </p>
          <p className="text-xs text-[#9CB8A8] mt-0.5">
            Running strong since 2012
          </p>
        </div>

        <div className="py-6 px-4 sm:px-6 text-center">
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#FAF8F2] tabular-nums leading-none">
            {OFFICIAL_WIN_LIST.length}
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#FAF8F2] mt-2">
            All-Time Managers
          </p>
          <p className="text-xs text-[#9CB8A8] mt-0.5">
            {snapshot.totalRosters} active competitors in {snapshot.season}
          </p>
        </div>

        <div className="py-6 px-4 sm:px-6 text-center">
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#FAF8F2] tabular-nums leading-none">
            5
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#FAF8F2] mt-2">
            Most Championships
          </p>
          <p className="text-xs text-[#9CB8A8] mt-0.5">
            Tyler Summerfield · Record
          </p>
        </div>

        <div className="py-6 px-4 sm:px-6 text-center">
          <p className="font-display text-4xl sm:text-5xl font-bold text-[#4ADE80] leading-none">
            XIII
          </p>
          <p className="text-xs sm:text-sm font-medium text-[#FAF8F2] mt-2">
            Green Jacket Classic
          </p>
          <p className="text-xs text-[#9CB8A8] mt-0.5">
            Sierra vs. Nathan · Miami
          </p>
        </div>
      </section>

      {/* 3. Main Event + The Two Trophies */}
      <section aria-label="Championship spotlight and trophies" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Big Feature: Green Jacket Classic XIII */}
        <div className="lg:col-span-7 rounded-2xl overflow-hidden bg-[#0D2B1D] border border-[#D4A843]/25 grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-6 bg-[#05091E] flex items-center justify-center p-4 sm:p-5">
            {!teaserFailed ? (
              <img
                src={GREEN_JACKET_TEASER_IMAGE}
                alt="The Green Jacket Classic XIII Miami Florida Vice City Edition matchup poster: Sierra vs. Nathan"
                referrerPolicy="no-referrer"
                onError={() => setTeaserFailed(true)}
                className="w-full h-full max-h-[340px] object-contain"
              />
            ) : (
              <div className="aspect-square w-full flex items-center justify-center bg-[#062015] text-[#F3D37A] font-display text-3xl font-bold text-center px-6">
                Green Jacket Classic XIII
              </div>
            )}
          </div>

          <div className="sm:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#F3D37A]">
                {snapshot.season} Championship · Miami, FL
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] mt-1.5 leading-tight">
                The Green Jacket Classic XIII
              </h2>
              <p className="text-sm sm:text-[15px] text-[#C8DBD0] mt-3 leading-relaxed">
                Vice City Edition. Two-time champion Sierra (Idontwannabehere) faces defending champion Nathan (Riot) with the Presidents Cup on the line.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => (latestPost ? onOpenArticle(latestPost.id) : onViewBanter())}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Read Preview
              </button>
              <button
                type="button"
                onClick={onViewMatchups}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FAF8F2] hover:text-[#F3D37A] transition-colors whitespace-nowrap cursor-pointer"
              >
                View Matchups <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Stacked Trophies */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <button
            type="button"
            onClick={onViewHistory}
            className="group flex-1 text-left rounded-2xl bg-[#0D2B1D] hover:bg-[#123826] border border-white/[0.10] hover:border-[#D4A843]/40 p-5 sm:p-6 flex items-center gap-5 transition-colors cursor-pointer"
          >
            <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl bg-[radial-gradient(circle,rgba(16,185,129,0.24)_0%,rgba(6,32,21,0.7)_72%)] flex items-center justify-center p-2">
              {!cupFailed && (
                <img
                  src={PRESIDENTS_CUP_IMAGE}
                  alt="The Presidents Cup trophy"
                  referrerPolicy="no-referrer"
                  onError={() => setCupFailed(true)}
                  className="w-full h-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.5)] group-hover:scale-[1.04] transition-transform"
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#4ADE80]">League Championship</p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] mt-0.5">
                The Presidents Cup
              </h3>
              <p className="text-xs sm:text-sm text-[#B7CEC0] mt-1 leading-relaxed">
                Defending {defendingRow?.year ?? 2025} Champion:{' '}
                <span className="text-[#FAF8F2] font-medium">
                  {defendingChamp
                    ? `${defendingChamp.name} (${defendingChamp.teamName})`
                    : defendingRow?.champion ?? 'Nathan Crowther (Riot)'}
                </span>
              </p>
              <div className="flex items-center gap-2.5 mt-2.5">
                {defendingChampAvatar && (
                  <img
                    src={defendingChampAvatar}
                    alt={`${defendingChamp?.name ?? 'Defending champion'} wearing the PGA Green Jacket`}
                    referrerPolicy="no-referrer"
                    className={`w-8 h-8 rounded-full object-cover object-top border border-[#E8C15A]/50 shrink-0 ${
                      defendingAvatarIsJacket ? 'bg-[#05091E]' : 'bg-[#ECE2C8]'
                    }`}
                  />
                )}
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F3D37A]">
                  Past Champions <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onViewHistory}
            className="group flex-1 text-left rounded-2xl bg-[#0D2B1D] hover:bg-[#123826] border border-white/[0.10] hover:border-[#F472B6]/45 p-5 sm:p-6 flex items-center gap-5 transition-colors cursor-pointer"
          >
            <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl bg-[#FFE2FB] overflow-hidden flex items-center justify-center p-1.5 shadow-inner">
              {!nicolettaFailed && (
                <img
                  src={NICOLETTA_MEMORIAL_IMAGE}
                  alt="The Nicoletta Memorial trophy"
                  referrerPolicy="no-referrer"
                  onError={() => setNicolettaFailed(true)}
                  className="w-full h-full object-contain group-hover:scale-[1.04] transition-transform"
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F472B6]">League Tradition</p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] mt-0.5">
                The Nicoletta Memorial
              </h3>
              <p className="text-xs sm:text-sm text-[#B7CEC0] mt-1 leading-relaxed">
                {latestNicolettaRow ? (
                  <>
                    {latestNicolettaRow.year} Holder:{' '}
                    <span className="text-[#FAF8F2] font-medium">
                      {latestNicolettaRow.lastPlace}
                    </span>{' '}
                    — decided in bright pink glory.
                  </>
                ) : (
                  'Bright pink glory awarded each winter to last place.'
                )}
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F472B6] mt-2.5">
                Past Recipients <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* 4. Meet the 2026 League — Active Roster Gallery */}
      <section aria-label="2026 Active Managers" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#F3D37A] tracking-wide">
              2026 Season · 10 Active Managers
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] mt-1 leading-tight">
              Meet the League
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewStandings}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F3D37A] hover:text-[#FAF8F2] transition-colors self-start sm:self-auto cursor-pointer"
          >
            View Standings <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5 sm:gap-4">
          {ACTIVE_MANAGERS.map((mgr) => {
            const avatarSrc = getEffectiveManagerAvatar(mgr, historyRows);
            const isGreenJacket = isGreenJacketAvatarUrl(avatarSrc);
            const isDefendingChamp = defendingChamp?.id === mgr.id;
            return (
              <button
                key={mgr.id}
                type="button"
                onClick={() => onOpenManager(mgr)}
                className={`group rounded-xl overflow-hidden bg-[#0D2B1D] hover:bg-[#123826] border transition-colors text-center flex flex-col cursor-pointer ${
                  isDefendingChamp
                    ? 'border-[#E8C15A]/50 hover:border-[#F3D37A]/80'
                    : 'border-white/[0.08] hover:border-[#D4A843]/40'
                }`}
              >
                <div
                  className={`aspect-square w-full overflow-hidden ${
                    isGreenJacket ? 'bg-[#05091E]' : 'bg-[#ECE2C8] p-1.5'
                  }`}
                >
                  <img
                    src={avatarSrc}
                    alt={`${mgr.name} (${mgr.teamName})${
                      isGreenJacket ? ' wearing the PGA Green Jacket' : ''
                    }`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full group-hover:scale-[1.04] transition-transform duration-200 ${
                      isGreenJacket ? 'object-cover object-top' : 'object-contain'
                    }`}
                  />
                </div>
                <div className="px-2.5 py-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-[13px] font-semibold text-[#FAF8F2] truncate">
                      {mgr.teamName}
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#9CB8A8] truncate mt-0.5">
                      {mgr.name}
                    </p>
                    {(isDefendingChamp || mgr.badge) && (
                      <p className="text-[10px] font-medium text-[#F3D37A] mt-1">
                        {isDefendingChamp ? 'Defending Champ' : mgr.badge}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center justify-center gap-1 pt-2 border-t border-white/[0.07] text-[11px] font-semibold text-[#E8C15A] group-hover:text-[#FAF8F2] transition-colors">
                    View Profile <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. From the Press Box: Chad Blitz */}
      <section className="rounded-2xl overflow-hidden bg-[#0D2B1D] border border-white/[0.10] grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-4 lg:col-span-3 relative bg-[#1D0F0B] min-h-[240px]">
          {!chadFailed ? (
            <img
              src={CHAD_BLITZ_PORTRAIT}
              alt="Chad Blitz, Senior PGA Beat Writer"
              referrerPolicy="no-referrer"
              onError={() => setChadFailed(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#062015] text-[#F3D37A] font-display text-3xl font-bold">
              CB
            </div>
          )}
        </div>

        <div className="md:col-span-8 lg:col-span-9 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs sm:text-[13px] font-medium text-[#F3D37A]">
              ZCN · Zero Coverage Network
              <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
              Chad Blitz
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] mt-1.5 leading-tight">
              {latestPost?.title || 'The Latest from Chad Blitz'}
            </h2>
            <p className="text-sm sm:text-base text-[#C8DBD0] mt-3 leading-relaxed max-w-2xl">
              {latestPost?.excerpt ||
                'Every week Chad Blitz breaks down the biggest wins, boldest calls, and loudest league debates.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => (latestPost ? onOpenArticle(latestPost.id) : onViewBanter())}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Read Latest Column
            </button>
            <button
              type="button"
              onClick={onViewChad}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FAF8F2] hover:text-[#F3D37A] transition-colors whitespace-nowrap cursor-pointer"
            >
              Meet Chad Blitz <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onViewBanter}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9CB8A8] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              All Columns
            </button>
          </div>
        </div>
      </section>

      {/* 5. Respectful Heritage & Memorial Tribute Band */}
      <section className="border-t border-[#D4A843]/25 pt-8 pb-2 text-center max-w-2xl mx-auto">
        <p className="text-xs font-medium text-[#F3D37A] tracking-wide">
          In Loving Memory · Est. 2012
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] mt-1.5">
          Jonathan “JJ Knotts” Knotts
        </h2>
        <p className="text-sm text-[#B7CEC0] mt-2.5 leading-relaxed">
          Two-time Presidents Cup Champion (2013 &amp; 2014) and founding OG member. The league paused the 2017 season in his honor — forever a part of PGA history.
        </p>
        <button
          type="button"
          onClick={onViewHistory}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#F3D37A] hover:text-[#FAF8F2] mt-4 transition-colors cursor-pointer"
        >
          Explore Full 2012–2026 History <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
