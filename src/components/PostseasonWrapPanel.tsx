import { useMemo, useState } from 'react';
import { ArrowRight, ArrowLeftRight } from 'lucide-react';
import {
  findActiveManagerByIdOrName,
  getEffectiveManagerAvatar,
  isDarkBackdropAvatarUrl,
  type ActiveManagerProfile,
} from '../data/managers';
import { computePostseasonBoard, type FinalStandingEntry } from '../services/postseasonBoard';
import type { LeagueSnapshot, LeagueTeam, SeasonHistoryRow } from '../types';
import { TeamAvatar } from './TeamAvatar';

interface PostseasonWrapPanelProps {
  snapshot: LeagueSnapshot;
  historyRows: SeasonHistoryRow[];
  crownedChampionRosterId: number | null;
  previewChampionRosterId?: number | null;
  onOpenManager: (manager: ActiveManagerProfile) => void;
  onViewStandings: () => void;
  onViewMatchups?: (week?: number) => void;
}

function formatRecord(team: LeagueTeam): string {
  return team.ties > 0
    ? `${team.wins}-${team.losses}-${team.ties}`
    : `${team.wins}-${team.losses}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface PodiumPortraitProps {
  entry: FinalStandingEntry;
  place: 1 | 2 | 3;
  historyRows: SeasonHistoryRow[];
  hasConfirmedOrPreviewedChamp: boolean;
  onSelect: (team: LeagueTeam) => void;
}

function PodiumPortrait({
  entry,
  place,
  historyRows,
  hasConfirmedOrPreviewedChamp,
  onSelect,
}: PodiumPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const profile =
    findActiveManagerByIdOrName(entry.team.ownerId) ??
    findActiveManagerByIdOrName(entry.team.ownerName) ??
    findActiveManagerByIdOrName(entry.team.teamName);

  const avatarSrc = profile
    ? hasConfirmedOrPreviewedChamp
      ? place === 1
        ? getEffectiveManagerAvatar(profile, historyRows, true)
        : profile.avatar
      : getEffectiveManagerAvatar(profile, historyRows, false)
    : entry.team.avatarUrl;
  const isDarkBg = isDarkBackdropAvatarUrl(avatarSrc);

  const placeMeta =
    place === 1
      ? {
          ordinal: '1st',
          accentText: 'text-[#F3D37A]',
          ringClass: 'border-[#E8C15A]/75 shadow-[0_10px_28px_rgba(212,168,67,0.22)]',
          frameSize: 'w-24 h-24 sm:w-28 sm:h-28',
        }
      : place === 2
        ? {
            ordinal: '2nd',
            accentText: 'text-[#D8E3DC]',
            ringClass: 'border-[#CBD5E1]/40',
            frameSize: 'w-20 h-20 sm:w-24 sm:h-24',
          }
        : {
            ordinal: '3rd',
            accentText: 'text-[#E0A96D]',
            ringClass: 'border-[#CD7F32]/45',
            frameSize: 'w-20 h-20 sm:w-24 sm:h-24',
          };

  return (
    <button
      type="button"
      onClick={() => onSelect(entry.team)}
      className={`group flex flex-col items-center text-center min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C15A]/70 rounded-xl p-1.5 transition-transform duration-150 hover:-translate-y-0.5 ${
        place === 1 ? 'order-2' : place === 2 ? 'order-1' : 'order-3'
      }`}
    >
      <p className={`text-xs font-semibold tabular-nums ${placeMeta.accentText}`}>
        {placeMeta.ordinal}
        <span className="mx-1 text-[#4E705D]" aria-hidden="true">·</span>
        <span className="font-medium">{entry.finishLabel}</span>
      </p>

      <div
        className={`mt-2 ${placeMeta.frameSize} rounded-2xl overflow-hidden border-2 ${placeMeta.ringClass} ${
          isDarkBg ? 'bg-[#05091E]' : 'bg-[#ECE2C8] p-1'
        } shrink-0 transition-transform duration-200 group-hover:scale-[1.03]`}
      >
        {avatarSrc && !imgFailed ? (
          <img
            src={avatarSrc}
            alt={`${entry.team.ownerName} (${entry.team.teamName})`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full rounded-xl ${
              isDarkBg ? 'object-cover object-top' : 'object-contain'
            }`}
          />
        ) : (
          <div className="w-full h-full rounded-xl bg-[#0F3525] flex items-center justify-center font-display text-xl font-bold text-[#F3D37A]">
            {getInitials(entry.team.teamName)}
          </div>
        )}
      </div>

      <p className="font-display text-base sm:text-lg font-bold text-[#FAF8F2] group-hover:text-[#F3D37A] transition-colors mt-2.5 truncate max-w-full leading-tight">
        {entry.team.teamName}
      </p>
      <p className="text-[11px] sm:text-xs text-[#9CB8A8] truncate max-w-full">
        {entry.team.ownerName}
      </p>
      <p className="font-mono text-[11px] tabular-nums text-[#C8DBD0] mt-0.5">
        {formatRecord(entry.team)}
        {entry.scoreNote && (
          <>
            <span className="mx-1 text-[#4E705D]" aria-hidden="true">·</span>
            <span className={entry.status === 'live' ? 'text-[#4ADE80]' : 'text-[#9CB8A8]'}>
              {entry.scoreNote}
            </span>
          </>
        )}
      </p>
    </button>
  );
}

export function PostseasonWrapPanel({
  snapshot,
  historyRows,
  crownedChampionRosterId,
  previewChampionRosterId,
  onOpenManager,
  onViewStandings,
  onViewMatchups,
}: PostseasonWrapPanelProps) {
  const [selectedRound, setSelectedRound] = useState<1 | 2 | 3>(1);
  const [scenarioRosterId, setScenarioRosterId] = useState<number | null>(null);

  const champGame = snapshot.championshipGame ?? null;
  const effectiveOverrideId =
    crownedChampionRosterId === null
      ? (previewChampionRosterId ?? scenarioRosterId)
      : null;

  const board = useMemo(
    () => computePostseasonBoard(snapshot, crownedChampionRosterId, effectiveOverrideId),
    [snapshot, crownedChampionRosterId, effectiveOverrideId]
  );

  if (!board) return null;

  const openTeamManager = (team: LeagueTeam) => {
    const found =
      findActiveManagerByIdOrName(team.ownerId) ??
      findActiveManagerByIdOrName(team.ownerName) ??
      findActiveManagerByIdOrName(team.teamName);
    if (found) onOpenManager(found);
  };

  const topThree = board.standings.slice(0, 3);
  const restStandings = board.standings.slice(3);
  const activeRoundPicks = board.rounds[selectedRound];
  const tradedCountInRound = activeRoundPicks.filter((p) => p.isTraded).length;
  const lockedCountInRound = activeRoundPicks.filter((p) => p.isLocked).length;

  return (
    <section
      aria-label={`${board.season} Final Standings and ${board.draftYear} Dynasty Draft Order`}
      className="rounded-2xl overflow-hidden bg-[#0A2419] border border-[#D4A843]/30 shadow-[0_14px_36px_rgba(0,0,0,0.32)]"
    >
      {/* Clean Top Bar */}
      <div className="px-5 sm:px-6 py-3 bg-[#071A12] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-[#F3D37A]">
            {board.season} Postseason Standings &amp; {board.draftYear} Rookie Draft Order
          </span>
          <span className="text-[#4E705D]" aria-hidden="true">·</span>
          <span
            className={
              board.isDraftOrderOfficial
                ? 'font-semibold text-[#4ADE80]'
                : 'text-[#C8DBD0]'
            }
          >
            {board.isDraftOrderOfficial
              ? 'Official & Locked'
              : `${lockedCountInRound}/${activeRoundPicks.length} Picks Locked · Live Projection`}
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {onViewMatchups && champGame && (
            <button
              type="button"
              onClick={() => onViewMatchups(champGame.week)}
              className="text-xs font-medium text-[#C8DBD0] hover:text-[#FAF8F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Week {champGame.week} Bracket
            </button>
          )}
          <button
            type="button"
            onClick={onViewStandings}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#F3D37A] hover:text-[#FAF8F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Regular Season Stats
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main 2-Column Split: Final Standings (Left) | 2027 Dynasty Draft Order (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-y lg:divide-y-0 divide-white/[0.08]">
        {/* LEFT: Final Standings with Top-3 Headshots Podium */}
        <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#FAF8F2] leading-tight">
                {board.season} Final Standings
              </h2>
              <p className="text-xs text-[#9CB8A8] mt-0.5">
                {board.isChampionLocked && board.isThirdPlaceLocked
                  ? 'Final playoff & consolation bracket finish'
                  : 'Playoff & consolation finish · Updates live through Week 17'}
              </p>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[#83A492] shrink-0">
              {board.standings.length} Teams
            </span>
          </div>

          {/* Top 3 Podium with Manager Headshots */}
          {topThree.length === 3 && (
            <div className="grid grid-cols-3 items-end gap-2 sm:gap-4 pt-1 pb-5 border-b border-white/[0.08]">
              {topThree.map((entry, idx) => (
                <PodiumPortrait
                  key={entry.team.rosterId}
                  entry={entry}
                  place={(idx + 1) as 1 | 2 | 3}
                  historyRows={historyRows}
                  hasConfirmedOrPreviewedChamp={
                    board.isChampionLocked || effectiveOverrideId !== null
                  }
                  onSelect={openTeamManager}
                />
              ))}
            </div>
          )}

          {/* Positions 4th through 10th */}
          <div className="divide-y divide-white/[0.06] mt-1 flex-1">
            {restStandings.map((entry) => (
              <button
                key={entry.team.rosterId}
                type="button"
                onClick={() => openTeamManager(entry.team)}
                className="w-full py-2.5 px-1.5 -mx-1.5 rounded-lg hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold tabular-nums text-[#83A492] w-5 text-right shrink-0">
                    {entry.rank}
                  </span>
                  <TeamAvatar
                    name={entry.team.teamName}
                    avatarUrl={entry.team.avatarUrl}
                    historyRows={historyRows}
                    size="sm"
                    accent={entry.rank === board.standings.length ? 'default' : 'emerald'}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#FAF8F2] group-hover:text-[#F3D37A] transition-colors truncate leading-snug">
                      {entry.team.teamName}
                    </p>
                    <p className="text-[11px] text-[#83A492] truncate">
                      {entry.team.ownerName}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-mono text-xs font-semibold tabular-nums text-[#ECF3EE]">
                    {formatRecord(entry.team)}
                  </p>
                  <p
                    className={`text-[11px] tabular-nums ${
                      entry.status === 'live'
                        ? 'text-[#4ADE80]'
                        : entry.rank === board.standings.length
                          ? 'text-[#F472B6]'
                          : 'text-[#83A492]'
                    }`}
                  >
                    {entry.scoreNote
                      ? `${entry.finishLabel} · ${entry.scoreNote}`
                      : entry.finishLabel}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT: 2027 Dynasty Rookie Draft Order */}
        <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#FAF8F2] leading-tight">
                {board.draftYear} Dynasty Draft Order
              </h2>
              <p className="text-xs text-[#9CB8A8] mt-0.5">
                Reverse record · Runner-Up picks 9th · Champ picks 10th
              </p>
            </div>

            {/* Round Selector (3-Round Rookie Draft per Art. 8.1) */}
            <div
              role="tablist"
              aria-label={`${board.draftYear} Rookie Draft rounds`}
              className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#071A12] border border-white/[0.08] shrink-0"
            >
              {([1, 2, 3] as const).map((rd) => (
                <button
                  key={rd}
                  type="button"
                  role="tab"
                  aria-selected={selectedRound === rd}
                  onClick={() => setSelectedRound(rd)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedRound === rd
                      ? 'bg-[#17402E] text-[#F3D37A]'
                      : 'text-[#9CB8A8] hover:text-[#FAF8F2]'
                  }`}
                >
                  Rd {rd}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Championship Outcome Scenario Switcher (only while Week 17 is still live) */}
          {!board.isChampionLocked && champGame && (
            <div className="mb-3 pb-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#9CB8A8]">Championship outcome:</span>
              <div
                role="group"
                aria-label="Preview draft order by championship winner"
                className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#071A12] border border-white/[0.08]"
              >
                {[champGame.teamA, champGame.teamB].map((side) => {
                  const isActive = board.assumedChampionRosterId === side.rosterId;
                  return (
                    <button
                      key={side.rosterId}
                      type="button"
                      onClick={() => setScenarioRosterId(side.rosterId)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#17402E] text-[#F3D37A]'
                          : 'text-[#9CB8A8] hover:text-[#FAF8F2]'
                      }`}
                    >
                      If {side.team.teamName} wins
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Draft Slots 1 through 10 */}
          <div className="divide-y divide-white/[0.06] flex-1">
            {activeRoundPicks.map((slot) => (
              <button
                key={slot.pickCode}
                type="button"
                onClick={() => openTeamManager(slot.ownerTeam)}
                className={`w-full py-2.5 px-1.5 -mx-1.5 rounded-lg hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-3 text-left group cursor-pointer ${
                  !slot.isLocked ? 'bg-[#D4A843]/[0.03]' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono text-xs font-bold tabular-nums w-9 shrink-0 ${
                      slot.pickInRound === 1
                        ? 'text-[#F3D37A]'
                        : slot.isChampionSlot
                          ? 'text-[#4ADE80]'
                          : 'text-[#C8DBD0]'
                    }`}
                  >
                    {slot.pickCode}
                  </span>
                  <TeamAvatar
                    name={slot.ownerTeam.teamName}
                    avatarUrl={slot.ownerTeam.avatarUrl}
                    historyRows={historyRows}
                    size="sm"
                    accent={slot.pickInRound === 1 ? 'gold' : 'emerald'}
                  />
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <p className="text-sm font-semibold text-[#FAF8F2] group-hover:text-[#F3D37A] transition-colors truncate leading-snug">
                        {slot.ownerTeam.teamName}
                      </p>
                      {slot.isTraded && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#E8C15A] whitespace-nowrap shrink-0">
                          <ArrowLeftRight className="w-2.5 h-2.5" aria-hidden="true" />
                          via {slot.originalTeam.teamName}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#83A492] truncate">
                      {slot.ownerTeam.ownerName}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-mono text-[11px] tabular-nums text-[#C8DBD0]">
                    {slot.basisLabel}
                  </p>
                  {!board.isDraftOrderOfficial && (
                    <p
                      className={`text-[10px] font-medium ${
                        slot.isLocked ? 'text-[#4ADE80]' : 'text-[#F3D37A]'
                      }`}
                    >
                      {slot.isLocked ? 'Locked' : 'Pending Final'}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>

          {/* Quiet Footer Note */}
          <div className="mt-4 pt-3 border-t border-white/[0.08] flex flex-col gap-1 text-[11px] text-[#83A492]">
            {board.championshipFlipNote ? (
              <p className="text-[#C8DBD0] leading-relaxed">
                {board.championshipFlipNote}
              </p>
            ) : (
              <p className="text-[#9CB8A8]">
                {board.draftYear} Rookie Draft order is set per Constitution Art. 8.2 &amp; Art. 8.3.
              </p>
            )}
            <p className="font-mono tabular-nums text-[#6E927E]">
              Round {selectedRound}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {tradedCountInRound > 0
                ? `${tradedCountInRound} traded ${tradedCountInRound === 1 ? 'pick' : 'picks'} synced from Sleeper`
                : 'No traded picks in this round'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
