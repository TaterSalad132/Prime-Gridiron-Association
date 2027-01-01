import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Film, Loader2, Trophy } from 'lucide-react';
import {
  findActiveManagerByIdOrName,
  getEffectiveManagerAvatar,
  isDarkBackdropAvatarUrl,
  type ActiveManagerProfile,
} from '../data/managers';
import { PRESIDENTS_CUP_IMAGE } from '../data/mockLeague';
import {
  exportChampionGraphicGif,
  exportChampionGraphicPng,
  type ChampionExportPayload,
} from '../services/championExport';
import type { ChampionShowcaseStats, SeasonHistoryRow } from '../types';

interface ChampionShowcaseProps {
  champion: ChampionShowcaseStats;
  historyRows: SeasonHistoryRow[];
  onOpenManager?: (manager: ActiveManagerProfile) => void;
  onViewHistory: () => void;
  onViewMatchups?: () => void;
  onExitPreview?: () => void;
  onSwapPreviewFinalist?: () => void;
  swapLabel?: string;
}

interface ConfettiPiece {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  tilt: number;
  tiltSpeed: number;
  color: string;
  opacity: number;
  shape: 'rect' | 'ribbon';
}

const CONFETTI_COLORS = [
  '#F4D67E', // Augusta bright gold
  '#E8C15A', // PGA championship gold
  '#D4A843', // Antique brass gold
  '#FAF8F2', // Crisp white
  '#34D399', // Bright emerald
  '#10B981', // Masters green accent
  '#FDE68A', // Champagne gold
];

function splitChampionName(fullName: string): { first: string; last: string } {
  const cleaned = fullName.replace(/·.*$/, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { first: '', last: cleaned || 'Champion' };
  }
  return {
    first: parts.slice(0, -1).join(' '),
    last: parts[parts.length - 1],
  };
}

function SuperBowlConfettiOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let pieces: ConfettiPiece[] = [];

    const createPiece = (initialBurst: boolean): ConfettiPiece => {
      const isRibbon = Math.random() > 0.45;
      const w = isRibbon ? 5 + Math.random() * 5 : 6 + Math.random() * 7;
      const h = isRibbon ? 12 + Math.random() * 10 : 5 + Math.random() * 5;
      return {
        x: Math.random() * Math.max(width, 320),
        y: initialBurst
          ? Math.random() * Math.max(height, 420) - height * 0.15
          : -20 - Math.random() * 120,
        w,
        h,
        vx: (Math.random() - 0.5) * 1.15,
        vy: 1.05 + Math.random() * 1.85,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.08,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: 0.05 + Math.random() * 0.07,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        opacity: 0.72 + Math.random() * 0.28,
        shape: isRibbon ? 'ribbon' : 'rect',
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 640 ? 58 : 96;
      if (pieces.length === 0) {
        pieces = Array.from({ length: targetCount }, () => createPiece(true));
      } else if (pieces.length < targetCount) {
        while (pieces.length < targetCount) pieces.push(createPiece(true));
      } else if (pieces.length > targetCount) {
        pieces = pieces.slice(0, targetCount);
      }
    };

    const drawPiece = (p: ConfettiPiece) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      const scaleY = Math.cos(p.tilt);
      ctx.scale(1, Math.abs(scaleY) < 0.2 ? 0.2 : scaleY);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    };

    const renderStaticFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of pieces) {
        drawPiece(p);
      }
    };

    resize();

    if (reducedMotion) {
      renderStaticFrame();
      const ro = new ResizeObserver(() => {
        resize();
        renderStaticFrame();
      });
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    let lastTime = performance.now();
    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (document.visibilityState === 'hidden') {
        lastTime = now;
        return;
      }
      const dt = Math.min((now - lastTime) / 16.67, 2.2);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        p.tilt += p.tiltSpeed * dt;
        p.rotation += p.vRot * dt;
        p.x += (p.vx + Math.sin(p.tilt) * 0.65) * dt;
        p.y += p.vy * dt;

        if (p.y > height + 24) {
          pieces[i] = createPiece(false);
          continue;
        }
        if (p.x < -24) p.x = width + 20;
        if (p.x > width + 24) p.x = -20;

        drawPiece(p);
      }
    };

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 w-full h-full"
    />
  );
}

export function ChampionShowcase({
  champion,
  historyRows,
  onOpenManager,
  onViewHistory,
  onViewMatchups,
  onExitPreview,
  onSwapPreviewFinalist,
  swapLabel,
}: ChampionShowcaseProps) {
  const [cupFailed, setCupFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'gif' | null>(null);
  const [gifProgress, setGifProgress] = useState<number>(0);
  const [exportError, setExportError] = useState<string | null>(null);

  const matchedManager =
    (champion.ownerId ? findActiveManagerByIdOrName(champion.ownerId) : undefined) ??
    findActiveManagerByIdOrName(champion.name) ??
    findActiveManagerByIdOrName(champion.teamName);

  // Show the featured champion's Green Jacket portrait whenever one exists for them
  const resolvedAvatar = matchedManager
    ? getEffectiveManagerAvatar(matchedManager, historyRows, true)
    : champion.avatarUrl;

  const useDarkBackdrop = isDarkBackdropAvatarUrl(resolvedAvatar);
  const { first, last } = splitChampionName(matchedManager?.name || champion.name);
  const recordText =
    champion.ties > 0
      ? `${champion.wins}-${champion.losses}-${champion.ties}`
      : `${champion.wins}-${champion.losses}`;
  const avgPointsText =
    champion.avgPoints !== null ? champion.avgPoints.toFixed(2) : '—';
  const titleLabel =
    champion.titleLabel || 'The Green Jacket Classic · The Presidents Cup';

  const buildExportPayload = (): ChampionExportPayload => ({
    season: champion.season,
    firstName: first,
    lastName: last,
    teamName: champion.teamName,
    avatarUrl: resolvedAvatar,
    recordText,
    avgPointsText,
    titleLabel,
    finalScoreLine: champion.finalScoreLine,
  });

  const handleSavePng = async () => {
    if (exporting) return;
    setExporting('png');
    setExportError(null);
    try {
      await exportChampionGraphicPng(buildExportPayload());
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Unable to save PNG right now.'
      );
    } finally {
      setExporting(null);
    }
  };

  const handleSaveGif = async () => {
    if (exporting) return;
    setExporting('gif');
    setGifProgress(0);
    setExportError(null);
    try {
      await exportChampionGraphicGif(buildExportPayload(), (pct) => {
        setGifProgress(pct);
      });
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Unable to save animated GIF right now.'
      );
    } finally {
      setExporting(null);
      setGifProgress(0);
    }
  };

  return (
    <section
      aria-label={`${champion.season} PGA Champion Showcase`}
      className="relative rounded-2xl overflow-hidden border border-[#E8C15A]/55 bg-[#082117] shadow-[0_28px_70px_rgba(0,0,0,0.52)]"
    >
      {/* Stadium Championship Spotlight Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_72%_58%_at_50%_0%,rgba(232,193,90,0.24)_0%,rgba(0,103,71,0.34)_44%,rgba(6,21,14,0.98)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#F4D67E] to-transparent"
      />

      {/* Super Bowl Confetti Rain Flying Over the Showcase */}
      <SuperBowlConfettiOverlay />

      {/* Preview Mode Strip (only shown if previewing while Championship Weekend is still live) */}
      {champion.isPreview && (
        <div className="relative z-30 px-5 sm:px-7 py-2.5 bg-[#05140D]/90 border-b border-[#E8C15A]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-[#F3D37A] font-medium">
            Champion Showcase Preview
            <span className="mx-2 text-[#4E705D]" aria-hidden="true">·</span>
            <span className="text-[#C8DBD0] font-normal">
              Automatically goes live for 60 days once the final whistle blows
            </span>
          </p>
          <div className="flex items-center gap-3 shrink-0">
            {onSwapPreviewFinalist && swapLabel && (
              <button
                type="button"
                onClick={onSwapPreviewFinalist}
                className="text-xs font-medium text-[#C8DBD0] hover:text-[#FAF8F2] transition-colors whitespace-nowrap cursor-pointer"
              >
                {swapLabel}
              </button>
            )}
            {onExitPreview && (
              <button
                type="button"
                onClick={onExitPreview}
                className="px-3 py-1 rounded-md text-xs font-semibold text-[#06150E] bg-[#E8C15A] hover:bg-[#F4D67E] transition-colors whitespace-nowrap cursor-pointer"
              >
                Back to Live Score
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Layer */}
      <div className="relative z-10 px-5 sm:px-8 lg:px-10 pt-8 sm:pt-10 pb-7 sm:pb-9 space-y-7 sm:space-y-8">
        {/* Centered Header: Year + Giant CHAMPION Display Headline */}
        <div className="text-center">
          <p className="font-display text-2xl sm:text-3xl font-bold tracking-[0.18em] text-[#F3D37A] tabular-nums leading-none">
            {champion.season}
          </p>
          <h1 className="font-display text-6xl sm:text-7xl lg:text-[88px] font-bold tracking-tight text-[#FAF8F2] leading-[0.9] mt-1 drop-shadow-[0_6px_26px_rgba(0,0,0,0.65)]">
            CHAMPION
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#C8DBD0] mt-2.5 tracking-wide">
            {champion.titleLabel || 'The Green Jacket Classic · The Presidents Cup'}
          </p>
        </div>

        {/* 3-Column Mockup-Inspired Stage: Trophy | Champion Portrait | Record & Avg Points */}
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch gap-5 max-w-5xl mx-auto">
          {/* Left Bay: The Presidents Cup */}
          <div className="md:col-span-4 rounded-2xl bg-[#071B12]/90 border border-[#D4A843]/30 p-5 sm:p-6 flex flex-col items-center justify-between gap-4">
            <div className="flex-1 w-full flex items-center justify-center min-h-[210px] sm:min-h-[250px] bg-[radial-gradient(circle,rgba(232,193,90,0.18)_0%,transparent_70%)]">
              {!cupFailed ? (
                <img
                  src={PRESIDENTS_CUP_IMAGE}
                  alt="The Presidents Cup Championship Trophy"
                  referrerPolicy="no-referrer"
                  onError={() => setCupFailed(true)}
                  className="max-h-[240px] sm:max-h-[265px] w-auto object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.7)]"
                />
              ) : (
                <Trophy className="w-20 h-20 text-[#E8C15A]" aria-hidden="true" />
              )}
            </div>
            <div className="text-center border-t border-white/[0.08] pt-3 w-full">
              <p className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F3D37A]">
                The Presidents Cup
              </p>
              <p className="text-[11px] text-[#9CB8A8] mt-0.5">
                Professional Gridiron Association
              </p>
            </div>
          </div>

          {/* Center Hero Bay: Champion Portrait + Name */}
          <div className="md:col-span-4 rounded-2xl bg-[#071B12]/95 border-2 border-[#E8C15A]/75 shadow-[0_22px_50px_rgba(0,0,0,0.55)] p-5 sm:p-6 flex flex-col items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => matchedManager && onOpenManager?.(matchedManager)}
              disabled={!matchedManager || !onOpenManager}
              className="group w-full flex flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D67E] rounded-xl cursor-pointer disabled:cursor-default"
            >
              <div
                className={`w-full aspect-square max-w-[240px] rounded-xl overflow-hidden border border-[#E8C15A]/45 shadow-inner ${
                  useDarkBackdrop ? 'bg-[#05091E]' : 'bg-[#ECE2C8] p-2'
                }`}
              >
                {resolvedAvatar && !avatarFailed ? (
                  <img
                    src={resolvedAvatar}
                    alt={`${matchedManager?.name || champion.name}, ${champion.season} PGA Champion`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className={`w-full h-full group-hover:scale-[1.03] transition-transform duration-200 ${
                      useDarkBackdrop ? 'object-cover object-top' : 'object-contain'
                    }`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#0C2B1E] font-display text-5xl font-bold text-[#F3D37A]">
                    {(matchedManager?.name || champion.name).slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="mt-4 w-full">
                {first && (
                  <p className="text-xs sm:text-sm font-bold tracking-[0.18em] text-[#F3D37A] uppercase">
                    {first}
                  </p>
                )}
                <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#FAF8F2] group-hover:text-[#F4D67E] transition-colors leading-[0.95] mt-0.5">
                  {last.toUpperCase()}
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#9CB8A8] mt-1.5 truncate">
                  {champion.teamName}
                </p>
              </div>
            </button>
          </div>

          {/* Right Bay: Stacked RECORD & AVG POINTS Tiles */}
          <div className="md:col-span-4 flex flex-col gap-5">
            <div className="flex-1 rounded-2xl bg-[#071B12]/90 border border-[#D4A843]/30 px-6 py-6 flex flex-col items-center justify-center text-center">
              <p className="text-xs sm:text-sm font-bold tracking-[0.16em] text-[#F3D37A] pb-2 border-b border-[#D4A843]/35 w-36">
                RECORD
              </p>
              <p className="font-mono text-4xl sm:text-5xl font-bold text-[#FAF8F2] tabular-nums tracking-tight mt-4 leading-none">
                {recordText}
              </p>
              <p className="text-[11px] text-[#9CB8A8] mt-2">
                {champion.season} Regular Season
              </p>
            </div>

            <div className="flex-1 rounded-2xl bg-[#071B12]/90 border border-[#D4A843]/30 px-6 py-6 flex flex-col items-center justify-center text-center">
              <p className="text-xs sm:text-sm font-bold tracking-[0.16em] text-[#F3D37A] pb-2 border-b border-[#D4A843]/35 w-36">
                AVG POINTS
              </p>
              <p className="font-mono text-4xl sm:text-5xl font-bold text-[#4ADE80] tabular-nums tracking-tight mt-4 leading-none">
                {champion.avgPoints !== null ? champion.avgPoints.toFixed(2) : '—'}
              </p>
              <p className="text-[11px] text-[#9CB8A8] mt-2">
                Regular Season PPG
              </p>
            </div>
          </div>
        </div>

        {/* Footer Recap & Quick Actions */}
        <div className="relative z-30 max-w-5xl mx-auto pt-4 border-t border-white/[0.10] space-y-2.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs sm:text-sm">
            <p className="text-[#C8DBD0] font-medium">
              {champion.finalScoreLine || `Reigning ${champion.season} Presidents Cup Champion`}
            </p>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleSavePng}
                disabled={exporting !== null}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#FAF8F2] bg-[#0F3122] hover:bg-[#174430] border border-[#D4A843]/40 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {exporting === 'png' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-[#F3D37A]" aria-hidden="true" />
                )}
                {exporting === 'png' ? 'Saving PNG...' : 'Save PNG'}
              </button>
              <button
                type="button"
                onClick={handleSaveGif}
                disabled={exporting !== null}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#06150E] bg-[#E8C15A] hover:bg-[#F4D67E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {exporting === 'gif' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Film className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {exporting === 'gif'
                  ? `Rendering GIF ${gifProgress}%`
                  : 'Save Confetti GIF'}
              </button>
              {onViewMatchups && (
                <button
                  type="button"
                  onClick={onViewMatchups}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#C8DBD0] hover:text-[#FAF8F2] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Box Score
                </button>
              )}
              <button
                type="button"
                onClick={onViewHistory}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#F3D37A] hover:text-[#FAF8F2] transition-colors whitespace-nowrap cursor-pointer"
              >
                Trophy Room
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          {exportError && (
            <p className="text-xs text-[#FCA5A5]" role="alert">
              {exportError}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
