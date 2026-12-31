import { useEffect, useMemo, useState } from 'react';
import { Award, X } from 'lucide-react';
import {
  HALL_OF_FAME_INDUCTEES,
  OWNER_HOF_THRESHOLD,
  computeOwnerHallOfFameScore,
  getLatestCalculatedSeason,
  type OwnerHofScoreBreakdown,
} from '../data/legends';
import { OFFICIAL_WIN_LIST } from '../data/mockLeague';
import type { ManagerCareerRow, SeasonHistoryRow } from '../types';

interface LegendsLoungeViewProps {
  historyRows: SeasonHistoryRow[];
  onOpenManagerProfile: (row: ManagerCareerRow) => void;
}

interface GalleryMember {
  id: string;
  name: string;
  nickname: string;
  classYear: number;
  subtitle: string;
  bio: string;
  bustImage: string | null;
  winListRow: ManagerCareerRow | null;
  score: OwnerHofScoreBreakdown | null;
}

export function LegendsLoungeView({
  historyRows,
  onOpenManagerProfile,
}: LegendsLoungeViewProps) {
  const [selectedMember, setSelectedMember] = useState<GalleryMember | null>(null);

  useEffect(() => {
    if (!selectedMember) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMember(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedMember]);

  const latestHofYear = useMemo(
    () => getLatestCalculatedSeason(historyRows),
    [historyRows]
  );

  const ownerHofScores = useMemo(
    () =>
      OFFICIAL_WIN_LIST.map((row) => ({
        row,
        score: computeOwnerHallOfFameScore(row, historyRows),
      })).sort((a, b) => b.score.totalScore - a.score.totalScore || b.row.wins - a.row.wins),
    [historyRows]
  );

  // Group all inducted Hall of Famers chronologically by induction class year (Class of 2024 first, then subsequent classes below).
  const classesByYear = useMemo(() => {
    const map = new Map<number, GalleryMember[]>();

    for (const ind of HALL_OF_FAME_INDUCTEES) {
      const winListRow =
        OFFICIAL_WIN_LIST.find(
          (m) => m.name.toLowerCase() === ind.winListName.toLowerCase()
        ) ?? null;
      const score = winListRow
        ? computeOwnerHallOfFameScore(winListRow, historyRows)
        : null;
      const list = map.get(ind.classYear) ?? [];
      list.push({
        id: ind.id,
        name: ind.name,
        nickname: ind.nickname,
        classYear: ind.classYear,
        subtitle: ind.subtitle,
        bio: ind.bio,
        bustImage: ind.bustImage,
        winListRow,
        score,
      });
      map.set(ind.classYear, list);
    }

    const inauguralNames = new Set(
      HALL_OF_FAME_INDUCTEES.map((i) => i.winListName.toLowerCase())
    );

    for (const { row, score } of ownerHofScores) {
      if (!score.isEligible || !score.inductionClassYear) continue;
      if (inauguralNames.has(row.name.toLowerCase())) continue;
      const list = map.get(score.inductionClassYear) ?? [];
      list.push({
        id: `auto-${row.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name: row.name,
        nickname: row.status === 'active' ? 'Active Owner' : 'PGA Alumni',
        classYear: score.inductionClassYear,
        subtitle: `${score.championships}× Champion · ${score.seasonsPlayed} Seasons`,
        bio: `Inducted into the PGA Owner Hall of Fame (Class of ${score.inductionClassYear}) after crossing the ${OWNER_HOF_THRESHOLD}-point Lifetime Owner Score threshold with ${score.totalScore} points.`,
        bustImage: null,
        winListRow: row,
        score,
      });
      map.set(score.inductionClassYear, list);
    }

    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [historyRows, ownerHofScores]);

  const topTrackerRows = useMemo(() => ownerHofScores.slice(0, 12), [ownerHofScores]);

  return (
    <div className="space-y-12">
      {/* Gallery Hero Header */}
      <section className="rounded-2xl bg-[radial-gradient(ellipse_at_top,_rgba(232,193,90,0.12)_0%,_rgba(10,32,22,0.98)_58%,_rgba(6,21,14,1)_100%)] border border-[#D4A843]/30 px-6 py-8 sm:px-8 sm:py-10 text-center space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E8C15A] tracking-[0.14em] uppercase">
          <Award className="w-4 h-4" aria-hidden="true" />
          Legends Lounge
        </div>
        <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#FAF8F2] leading-none">
          PGA Owner Hall of Fame
        </h2>
        <p className="text-sm sm:text-[15px] text-[#C8DBD0] max-w-2xl mx-auto leading-relaxed">
          Legacy. Loyalty. Legend. Select any bronze bust to read their induction bio and lifetime resume.
        </p>
        <p className="text-xs font-mono text-[#9CB8A8] tabular-nums pt-1">
          {OWNER_HOF_THRESHOLD}+ pts to enter
          <span className="mx-2 text-[#64748B]" aria-hidden="true">·</span>
          5 pts Ring · 3 pts 10-Win · 1 pt Playoff · 1 pt Season
        </p>
      </section>

      {/* Canton-Style Horizontal Class Rows */}
      <div className="space-y-12">
        {classesByYear.map(([year, members]) => (
          <section key={year} aria-labelledby={`hof-class-${year}`} className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#D4A843]/25">
              <div className="flex items-baseline gap-3">
                <h3
                  id={`hof-class-${year}`}
                  className="font-display text-3xl sm:text-4xl font-bold text-[#F3D37A] tracking-tight tabular-nums"
                >
                  Class of {year}
                </h3>
                <span className="text-xs font-medium text-[#9CB8A8]">
                  {year === 2024 ? 'Inaugural Class' : 'Owner Hall of Fame'}
                </span>
              </div>
              <span className="text-xs text-[#9CB8A8] tabular-nums">
                {members.length} {members.length === 1 ? 'Inductee' : 'Inductees'}
              </span>
            </div>

            {/* Single horizontal shelf per induction class (horizontal scroll on narrow mobile, side-by-side on desktop) */}
            <div
              className="flex flex-nowrap gap-5 sm:gap-7 overflow-x-auto w-full max-w-full pb-3 snap-x snap-mandatory justify-start md:justify-center"
              role="list"
              aria-label={`Class of ${year} bronze busts`}
            >
              {members.map((member) => {
                const initials = member.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2);

                return (
                  <button
                    key={member.id}
                    type="button"
                    role="listitem"
                    onClick={() => setSelectedMember(member)}
                    className="group snap-center shrink-0 w-[230px] sm:w-[260px] lg:w-[290px] rounded-2xl overflow-hidden bg-[#0A0805] border border-[#D4A843]/35 hover:border-[#F4D67E] transition-all hover:-translate-y-0.5 text-center flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]"
                  >
                    <div className="w-full aspect-[4/5] bg-[#0A0805] flex items-center justify-center overflow-hidden">
                      {member.bustImage ? (
                        <img
                          src={member.bustImage}
                          alt={`Bronze Hall of Fame bust of ${member.name}`}
                          className="w-full h-full object-contain object-center transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-b from-[#2A1E10] to-[#0A0805] flex flex-col items-center justify-center gap-3 px-6">
                          <div className="w-24 h-24 rounded-full bg-[#3C2B14] border-2 border-[#D4A843]/60 text-[#F3D37A] font-display text-4xl font-bold flex items-center justify-center">
                            {initials}
                          </div>
                          <span className="text-[11px] font-medium text-[#E8C15A] uppercase tracking-wider">
                            Bronze Bust Pending
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="px-4 py-3.5 bg-[#0D2B1D] border-t border-[#D4A843]/25">
                      <p className="font-display text-xl font-bold text-[#FAF8F2] leading-tight truncate group-hover:text-[#F3D37A] transition-colors">
                        {member.name}
                      </p>
                      <p className="text-[11px] text-[#E8C15A] mt-0.5">
                        Click for bio →
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        {/* Placeholder strip showing where future classes line up underneath */}
        {classesByYear.length === 1 && (
          <section className="rounded-xl bg-[#0D261B]/60 border border-dashed border-[#D4A843]/25 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#E8C15A]">
                Future Induction Classes
              </p>
              <p className="text-xs sm:text-sm text-[#C8DBD0] mt-0.5">
                Each new owner who crosses {OWNER_HOF_THRESHOLD} Lifetime Owner Score points automatically joins their induction class row right here.
              </p>
            </div>
            <span className="text-xs font-mono text-[#9CB8A8] whitespace-nowrap tabular-nums">
              On the bubble: {topTrackerRows.find((t) => !t.score.isEligible)?.row.name} (
              {topTrackerRows.find((t) => !t.score.isEligible)?.score.pointsNeeded} pt away)
            </span>
          </section>
        )}
      </div>

      {/* Automatic Offseason Owner Score & Class Tracker */}
      <section className="rounded-2xl bg-[#0D261B] border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0A1E15] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#FAF8F2]">
              Owner Hall of Fame Score &amp; Class Tracker
            </h3>
            <p className="text-[11px] text-[#9CB8A8] mt-0.5">
              Recalculated automatically from 2012–{latestHofYear} history each offseason
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#E8C15A] tabular-nums">
            {OWNER_HOF_THRESHOLD}+ pts = Induction
          </span>
        </div>
        <div className="overflow-x-auto w-full max-w-full">
          <table className="w-full text-left border-collapse text-xs min-w-[680px]">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-[#94A3B8]">
                <th className="py-2.5 pl-5 pr-2">Owner</th>
                <th className="py-2.5 px-2 text-right">Rings (×5)</th>
                <th className="py-2.5 px-2 text-right">10-Win (×3)</th>
                <th className="py-2.5 px-2 text-right">Playoffs (×1)</th>
                <th className="py-2.5 px-2 text-right">Seasons (×1)</th>
                <th className="py-2.5 px-2 text-right">HOF Score</th>
                <th className="py-2.5 pl-2 pr-5 text-right">Class / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {topTrackerRows.map(({ row, score }) => (
                <tr key={row.name} className="hover:bg-[#133526] transition-colors">
                  <td className="py-2.5 pl-5 pr-2">
                    <button
                      type="button"
                      onClick={() => onOpenManagerProfile(row)}
                      className="font-semibold text-[#FAF8F2] hover:text-[#F3D37A] transition-colors cursor-pointer"
                    >
                      {row.name}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#EBC96E]">
                    {score.championships}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#CBD5E1]">
                    {score.tenWinSeasons}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#67E8F9]">
                    {score.playoffAppearances}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#94A3B8]">
                    {score.seasonsPlayed}
                  </td>
                  <td
                    className={`py-2.5 px-2 text-right font-mono tabular-nums font-bold ${
                      score.isEligible ? 'text-[#F3D37A]' : 'text-[#FAF8F2]'
                    }`}
                  >
                    {score.totalScore}
                  </td>
                  <td className="py-2.5 pl-2 pr-5 text-right whitespace-nowrap">
                    {score.isEligible && score.inductionClassYear ? (
                      <span className="font-semibold text-[#E8C15A] tabular-nums">
                        Class of {score.inductionClassYear}
                      </span>
                    ) : (
                      <span className="text-[#94A3B8] font-mono tabular-nums">
                        {score.pointsNeeded} pts away
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Inductee Bio Modal (opens when clicking any bronze bust) */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hof-bio-title"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-[#0D261B] border border-[#D4A843]/40 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col md:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:w-[44%] bg-[#0A0805] border-b md:border-b-0 md:border-r border-[#D4A843]/25 flex items-center justify-center shrink-0">
              {selectedMember.bustImage ? (
                <img
                  src={selectedMember.bustImage}
                  alt={`Bronze Hall of Fame bust of ${selectedMember.name}`}
                  className="w-full max-h-[300px] md:max-h-full md:h-full object-contain object-center"
                />
              ) : (
                <div className="py-16 px-8 text-center">
                  <Award className="w-14 h-14 text-[#D4A843] mx-auto" />
                  <p className="text-xs text-[#E8C15A] mt-3">
                    Class of {selectedMember.classYear}
                  </p>
                </div>
              )}
            </div>

            <div className="flex-1 p-6 sm:p-7 overflow-y-auto flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#F3D37A] tabular-nums">
                      Owner Hall of Fame · Class of {selectedMember.classYear}
                    </p>
                    <h3
                      id="hof-bio-title"
                      className="font-display text-3xl sm:text-4xl font-bold text-[#FAF8F2] leading-tight mt-0.5"
                    >
                      {selectedMember.name}
                    </h3>
                    <p className="text-xs text-[#9CB8A8] mt-0.5">
                      {selectedMember.nickname}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    aria-label="Close inductee bio"
                    className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs font-medium text-[#4ADE80]">
                  {selectedMember.subtitle}
                </p>

                <p className="text-sm leading-relaxed text-[#D8E1EB]">
                  {selectedMember.bio}
                </p>

                {selectedMember.score && (
                  <div className="grid grid-cols-5 gap-2 rounded-xl bg-[#082016] border border-white/[0.08] p-3 text-center">
                    <div>
                      <p className="font-mono text-base font-bold text-[#EBC96E] tabular-nums">
                        {selectedMember.score.championships}
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">Rings</p>
                    </div>
                    <div>
                      <p className="font-mono text-base font-bold text-white tabular-nums">
                        {selectedMember.score.tenWinSeasons}
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">10-Win</p>
                    </div>
                    <div>
                      <p className="font-mono text-base font-bold text-[#67E8F9] tabular-nums">
                        {selectedMember.score.playoffAppearances}
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">Playoffs</p>
                    </div>
                    <div>
                      <p className="font-mono text-base font-bold text-[#CBD5E1] tabular-nums">
                        {selectedMember.score.seasonsPlayed}
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">Seasons</p>
                    </div>
                    <div className="border-l border-white/[0.08]">
                      <p className="font-mono text-base font-bold text-[#F3D37A] tabular-nums">
                        {selectedMember.score.totalScore}
                      </p>
                      <p className="text-[10px] text-[#E8C15A]">HoF Pts</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                >
                  Close
                </button>
                {selectedMember.winListRow && (
                  <button
                    type="button"
                    onClick={() => {
                      const row = selectedMember.winListRow!;
                      setSelectedMember(null);
                      onOpenManagerProfile(row);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-[#06150E] bg-[#D4A843] hover:bg-[#EBC96E] rounded-lg transition-colors cursor-pointer"
                  >
                    Full Career Profile →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
