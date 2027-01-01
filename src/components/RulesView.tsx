import type { User } from 'firebase/auth';
import {
  ArrowLeftRight,
  Award,
  BookOpen,
  Calendar,
  Download,
  Gavel,
  Scale,
  Shield,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import {
  DEFAULT_SLEEPER_LEAGUE_ID,
  NICOLETTA_MEMORIAL_IMAGE,
  PGA_LOGO_IMAGE,
  PRESIDENTS_CUP_IMAGE,
} from '../data/mockLeague';
import { OffseasonProposalsView } from './OffseasonProposalsView';

export type RulesSection = 'constitution' | 'offseason';

interface RulesViewProps {
  section: RulesSection;
  onChangeSection: (section: RulesSection) => void;
  leagueId: string | null;
  authUser: User | null;
  isCommissioner: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onViewHistory: () => void;
  onViewStandings: () => void;
  onViewZcn: () => void;
}

const CONSTITUTION_PDF_URL =
  '/assets/aistudio/Professional_Gridiron_Association_Constitution_ec486f6f.pdf';

interface ArticleClause {
  num: string;
  text: string;
}

const TOC_ITEMS = [
  { id: 'art-1', label: 'I. Name & Platform' },
  { id: 'art-2', label: 'II. Membership & Money' },
  { id: 'art-3', label: 'III. Governance' },
  { id: 'art-4', label: 'IV. Rosters' },
  { id: 'art-5', label: 'V. Scoring' },
  { id: 'art-6', label: 'VI. Season & Playoffs' },
  { id: 'art-7', label: 'VII. Transactions' },
  { id: 'art-8', label: 'VIII. Rookie Draft' },
  { id: 'art-9', label: 'IX. Conduct & Inactivity' },
  { id: 'art-10', label: 'X. Disputes & Amendments' },
  { id: 'art-11', label: 'XI. Ratification' },
];

const ARTICLE_1: ArticleClause[] = [
  {
    num: '1.1',
    text: 'The league is the Professional Gridiron Association (the "PGA" or "the League").',
  },
  {
    num: '1.2',
    text: 'The League exists for competition, bragging rights and long-term roster building. It is a dynasty, head-to-head league with 10 teams, hosted on Sleeper.',
  },
  {
    num: '1.3',
    text: 'This Constitution governs all League matters. Where it is silent, the Commissioner decides, subject to Article X.',
  },
];

const ARTICLE_2: ArticleClause[] = [
  {
    num: '2.1',
    text: 'The League has 10 franchises, each run by one Manager. Managers own their franchise for as long as they remain active and in good standing.',
  },
  {
    num: '2.2',
    text: 'There is currently no buy-in and no mandatory payout. The Commissioner may reward the champion at his or her own discretion.',
  },
  {
    num: '2.3',
    text: 'If a buy-in or prize pool is ever introduced, it requires a League vote under Article X and an amendment to this Constitution setting out the amount, due date, payout structure and who holds the money.',
  },
  {
    num: '2.4',
    text: 'If a franchise is vacated, the Commissioner will find a replacement. The replacement inherits the roster, picks and FAAB balance as they stand.',
  },
  {
    num: '2.5',
    text: "One person may run only one franchise. Co-managers are allowed with the Commissioner's approval, but a franchise has one vote.",
  },
  {
    num: '2.6',
    text: "A franchise may be sold, given away or handed to a new Manager only with the Commissioner's approval and notice to the whole League. The new Manager inherits the roster, picks and FAAB exactly as they stand, and a transfer may not be used to dodge removal or review.",
  },
  {
    num: '2.7',
    text: 'Any buy-in introduced in future is non-refundable once the season starts, unless the amendment that creates it says otherwise.',
  },
];

const ARTICLE_3: ArticleClause[] = [
  {
    num: '3.1',
    text: 'The Commissioner (currently Tyler Summerfield) administers the League, keeps the Sleeper settings in line with this Constitution, rules on disputes, and may act to prevent abuse of the rules.',
  },
  {
    num: '3.2',
    text: 'The Commissioner is bound by this Constitution like every other Manager. A Commissioner with a conflict of interest in a dispute (for example, a trade involving his or her own team) recuses from that ruling, and the League votes instead.',
  },
  {
    num: '3.3',
    text: 'The Commissioner may be replaced by a majority vote of the Managers.',
  },
  {
    num: '3.4',
    text: 'The Commissioner may not change this Constitution or the Sleeper settings on his or her own authority. If the Sleeper settings and this Constitution ever differ, this Constitution wins and the Commissioner must correct Sleeper.',
  },
];

const STARTING_LINEUP = [
  { slot: 'QB', count: '1', note: 'Quarterback' },
  { slot: 'RB', count: '2', note: 'Running Backs' },
  { slot: 'WR', count: '3', note: 'Wide Receivers' },
  { slot: 'TE', count: '1', note: 'Tight End' },
  { slot: 'FLEX', count: '1', note: 'WR / RB / TE' },
  { slot: 'SUPERFLEX', count: '1', note: 'QB / WR / RB / TE' },
  { slot: 'DEF', count: '1', note: 'Team Defense (no kicker)' },
];

const SCORING_GROUPS: { title: string; rows: { label: string; value: string }[] }[] = [
  {
    title: 'Passing',
    rows: [
      { label: 'Passing yards', value: '1 pt / 25 yds (0.04/yd)' },
      { label: 'Passing TD', value: '6' },
      { label: 'Interception thrown', value: '-3' },
      { label: 'Sacked', value: '-1' },
      { label: '2-point conversion', value: '2' },
      { label: '40+ yard pass TD bonus', value: '+1' },
      { label: '50+ yard pass TD bonus', value: '+2*' },
    ],
  },
  {
    title: 'Rushing',
    rows: [
      { label: 'Rushing yards', value: '1 pt / 10 yds (0.1/yd)' },
      { label: 'Rushing TD (QBs included)', value: '6' },
      { label: '2-point conversion', value: '2' },
      { label: '40+ yard rush TD bonus', value: '+1' },
      { label: '50+ yard rush TD bonus', value: '+2*' },
    ],
  },
  {
    title: 'Receiving',
    rows: [
      { label: 'Reception (Full-PPR)', value: '1' },
      { label: 'Receiving yards', value: '1 pt / 10 yds (0.1/yd)' },
      { label: 'Receiving TD', value: '6' },
      { label: '2-point conversion', value: '2' },
      { label: '40+ yard receiving TD bonus', value: '+1' },
      { label: '50+ yard receiving TD bonus', value: '+2*' },
    ],
  },
  {
    title: 'Fumbles & Player Special Teams',
    rows: [
      { label: 'Fumble', value: '-1' },
      { label: 'Fumble lost (-2 total)', value: '-1' },
      { label: 'Fumble recovery TD', value: '6' },
      { label: 'Special teams TD (player)', value: '6' },
      { label: 'Forced fumble (player ST)', value: '1' },
      { label: 'Fumble recovery (player ST)', value: '1' },
    ],
  },
  {
    title: 'Yardage Milestones (Per Game)',
    rows: [
      { label: 'Rushing 100–199 yds / 200+ yds', value: '+1 / +2' },
      { label: 'Receiving 100–199 yds / 200+ yds', value: '+1 / +2' },
      { label: 'Passing 300–399 yds / 400+ yds', value: '+1 / +2' },
      { label: 'Combined rush + rec 100–199 / 200+', value: '+1 / +2' },
    ],
  },
  {
    title: 'Team Defense / Special Teams',
    rows: [
      { label: 'Sack', value: '1' },
      { label: 'Interception', value: '2' },
      { label: 'Fumble recovery', value: '2' },
      { label: 'Forced fumble', value: '1' },
      { label: 'Safety', value: '2' },
      { label: 'Blocked kick', value: '2' },
      { label: 'Defensive TD / Special teams TD', value: '6 / 6' },
      { label: 'ST forced fumble / fumble recovery', value: '1 / 1' },
    ],
  },
];

const POINTS_ALLOWED_ROWS = [
  { range: '0', pts: '10' },
  { range: '1–6', pts: '7' },
  { range: '7–13', pts: '4' },
  { range: '14–20', pts: '1' },
  { range: '21–27', pts: '0' },
  { range: '28–34', pts: '-1' },
  { range: '35+', pts: '-4' },
];

const ARTICLE_6: ArticleClause[] = [
  {
    num: '6.1',
    text: 'Format: head-to-head matchups, with the regular season running on the NFL schedule per the Sleeper schedule.',
  },
  {
    num: '6.2',
    text: 'Standings are decided by win-loss record. The tiebreaker is points for (PF) across the regular season.',
  },
  {
    num: '6.3',
    text: 'Playoffs: the top 6 teams qualify. The top 2 seeds receive a first-round bye. After the first round, the bracket is re-seeded so the highest remaining seed faces the lowest remaining seed.',
  },
  {
    num: '6.4',
    text: 'Playoff weeks: Weeks 15, 16 and 17 of the NFL season — first round (seeds 3–6) in Week 15, semifinals in Week 16, championship in Week 17.',
  },
  {
    num: '6.5',
    text: 'The playoff winner is crowned Champion of the Professional Gridiron Association.',
  },
  {
    num: '6.6',
    text: "Managers must set their own lineups. Sleeper's auto-sub feature may be used, but the League is not responsible for its outcomes.",
  },
  {
    num: '6.7',
    text: 'Tiebreakers: ties in the standings are broken by points for (PF). If PF is also level, head-to-head record between the tied teams decides, then a random draw run by the Commissioner and posted in the League chat. A tied playoff matchup is won by the higher seed.',
  },
  {
    num: '6.8',
    text: 'Good-faith lineups: every Manager must set the best lineup they reasonably can every week, including after being eliminated and when the result no longer matters to them. Starting empty slots, bye-week or injured players, or deliberately losing to improve draft position is prohibited and is punished under 9.7.',
  },
];

const ARTICLE_7_WAIVERS: ArticleClause[] = [
  {
    num: '7.1',
    text: 'Waivers use FAAB (Free Agent Acquisition Budget). Every Manager receives $100 per season. Unused FAAB does not carry over. FAAB is tradable (see 7.9).',
  },
  {
    num: '7.2',
    text: 'The waiver run time and the minimum bid follow the Sleeper settings and may be changed by the Commissioner with notice to the League.',
  },
  {
    num: '7.3',
    text: "Ties in FAAB bids are broken by Sleeper's default process.",
  },
];

const ARTICLE_7_TRADES: ArticleClause[] = [
  {
    num: '7.4',
    text: 'Trades are allowed between any two teams and may include players and draft picks.',
  },
  {
    num: '7.5',
    text: 'Trade deadline: Week 11 of the NFL season. No trades are processed after the deadline until the Week 17 championship is complete, when the offseason trade window opens.',
  },
  {
    num: '7.6',
    text: "Trades are final the moment they are accepted in Sleeper. There is no review period and no veto. A trade can be overturned only if it is league-breaking: collusion, a trade made by someone other than the franchise's Manager, a trade that breaks a roster or deadline rule, or a trade by a departing Manager under 9.5. Disliking a trade's value, or a lopsided deal, is never grounds. A challenge must be raised within 48 hours of the trade processing, and the trade is overturned only if a majority of the eight uninvolved Managers (5 of 8) vote that it is league-breaking. The Commissioner cannot overturn a trade alone.",
  },
  {
    num: '7.7',
    text: "Picks may be traded for the next 3 rookie drafts (currently 2027, 2028 and 2029). A new year's picks become tradable once the current rookie draft has concluded.",
  },
  {
    num: '7.8',
    text: 'Collusion (for example, deliberately losing value to help a friend, or side deals that change outcomes) is prohibited. Penalties may include voided trades, loss of picks, loss of FAAB, or removal from the League, decided under Article X.',
  },
  {
    num: '7.9',
    text: "FAAB trades: only the current season's FAAB can be traded, in whole dollars, and neither team may end up below $0. FAAB cannot be traded after the trade deadline, and FAAB left at the end of the season is lost.",
  },
];

const ARTICLE_8: ArticleClause[] = [
  {
    num: '8.1',
    text: "The rookie draft is 3 rounds and is held in May, shortly after the NFL Draft. The Commissioner sets the exact date with at least two weeks' notice.",
  },
  {
    num: '8.2',
    text: "Draft order is set by the previous season's final record: the team with the worst record picks first, working up through the other teams to the best record. The one exception is the Champion, who always picks 10th (last) regardless of record. Ties in record are broken by points for (PF).",
  },
  {
    num: '8.3',
    text: 'Draft picks are tradable assets and move with the trade. A Manager who owns a pick on draft day makes that selection.',
  },
  {
    num: '8.4',
    text: "A Manager who is absent may use Sleeper's autopick or a queue. The League will not wait unreasonably or undo a pick made by autopick.",
  },
  {
    num: '8.5',
    text: 'Picks can be traded up until the pick is on the clock. A pick on the clock belongs to the team that owns it at that moment.',
  },
  {
    num: '8.6',
    text: "Rookies are the players in Sleeper's rookie pool for that year's draft. Any rookie not drafted becomes a free agent.",
  },
];

const ARTICLE_9: ArticleClause[] = [
  {
    num: '9.1',
    text: 'Managers are expected to be active, respectful and honest.',
  },
  {
    num: '9.2',
    text: 'Inactive Managers: a Manager is inactive if, for 3 consecutive weeks of the NFL season, their starting lineup includes empty slots or players on bye or ruled Out that they could have replaced from the bench, or if they go 3 weeks without responding to the League. The Commissioner warns after 2 weeks, and an inactive Manager is removed and replaced after the third.',
  },
  {
    num: '9.3',
    text: 'Tanking by dropping valuable players for no reason, or manipulating the waiver wire to harm the League, is not permitted.',
  },
  {
    num: '9.4',
    text: 'Trash talk is encouraged. Harassment is not.',
  },
  {
    num: '9.5',
    text: 'Departing and removed Managers: from the moment a Manager gives notice that they are leaving, or is warned of removal, they may not trade or drop players. Any trade they made in the previous 3 weeks can be challenged under 7.6.',
  },
  {
    num: '9.6',
    text: 'No dumping: dropping valuable players for no football reason, or trading assets away to help a friend or harm the League, counts as collusion.',
  },
  {
    num: '9.7',
    text: 'Penalties: the Commissioner posts the evidence to the League and the accused Manager may respond. Penalties for collusion, dumping, tanking or any other serious breach are set by a majority vote of the Managers not involved. Options include voiding a transaction, loss of a draft pick (up to a first-round pick), loss of FAAB, or removal.',
  },
];

const ARTICLE_10: ArticleClause[] = [
  {
    num: '10.1',
    text: 'Disputes go to the Commissioner first. A Manager may appeal a ruling to a League vote within 48 hours.',
  },
  {
    num: '10.2',
    text: 'Rule changes are made only at the Owners Meeting, held after the playoffs conclude (around January). Any Manager may propose a change, and proposals are posted to the League at least 7 days before the meeting. A change passes only with a majority of votes cast (at least 6 Managers must vote, and a tie fails), with voting open for 72 hours after the meeting. One vote per franchise.',
  },
  {
    num: '10.3',
    text: 'Amendments take effect at the start of the following season. Rookie-draft changes must pass at the Owners Meeting, well before the May draft. No rule may be changed retroactively to affect a result, trade or pick that has already happened.',
  },
  {
    num: '10.4',
    text: 'Emergency rulings: the Commissioner may rule on anything this Constitution does not cover (for example, a Sleeper outage or a stat error). An emergency ruling cannot override a clear rule, lasts until the next Owners Meeting, and must be put to the League there to be added to the Constitution or dropped.',
  },
];

const ARTICLE_11: ArticleClause[] = [
  {
    num: '11.1',
    text: 'This Constitution takes effect once approved by a majority of Managers.',
  },
  {
    num: '11.2',
    text: "Each Manager's continued participation in the League signals agreement to abide by it.",
  },
];

function ClauseList({ items }: { items: ArticleClause[] }) {
  return (
    <div className="divide-y divide-white/[0.07]">
      {items.map((clause) => (
        <div
          key={clause.num}
          className="px-5 sm:px-6 py-4 flex items-baseline gap-4"
        >
          <span className="font-mono text-xs font-semibold text-[#E8C15A] tabular-nums shrink-0 w-9">
            {clause.num}
          </span>
          <p className="text-sm text-[#D6E4DC] leading-relaxed">{clause.text}</p>
        </div>
      ))}
    </div>
  );
}

export function RulesView({
  section,
  onChangeSection,
  leagueId,
  authUser,
  isCommissioner,
  onSignIn,
  onSignOut,
  onViewHistory,
  onViewStandings,
  onViewZcn,
}: RulesViewProps) {
  const activeLeagueId = leagueId || DEFAULT_SLEEPER_LEAGUE_ID;

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header & Section Switcher */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#D4A843]/25">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <img
              src={PGA_LOGO_IMAGE}
              alt="The PGA logo"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-lg object-contain bg-[#05091E] border border-[#D4A843]/35 p-0.5 shrink-0"
            />
            <p className="text-xs font-medium text-[#E8C15A] tracking-wide">
              Official Governing Document
              <span className="mx-2 text-[#6E927E]" aria-hidden="true">·</span>
              10-Team Dynasty on Sleeper
            </p>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#FAF8F2] leading-none">
            {section === 'offseason'
              ? 'Offseason Proposals & Ballot'
              : 'PGA League Constitution'}
          </h1>
          <p className="text-sm sm:text-base text-[#B7CEC0] max-w-2xl leading-relaxed">
            {section === 'offseason'
              ? 'One shared league board to recommend rule changes for the January Owners Meeting and vote on open offseason ballot items.'
              : 'Official rules of the Professional Gridiron Association — covering membership, rosters, full-PPR scoring, playoffs, FAAB, trading, rookie drafts, conduct, and amendments.'}
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
          <div
            role="tablist"
            aria-label="Rules and offseason sections"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0E2F21] border border-white/[0.08]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'constitution'}
              onClick={() => onChangeSection('constitution')}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                section === 'constitution'
                  ? 'bg-[#17402E] text-[#FAF8F2] shadow-sm'
                  : 'text-[#9CB8A8] hover:text-white'
              }`}
            >
              Constitution
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'offseason'}
              onClick={() => onChangeSection('offseason')}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                section === 'offseason'
                  ? 'bg-[#17402E] text-[#FAF8F2] shadow-sm'
                  : 'text-[#9CB8A8] hover:text-white'
              }`}
            >
              Proposals &amp; Votes
            </button>
          </div>

          {section === 'constitution' && (
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={CONSTITUTION_PDF_URL}
                download="Professional_Gridiron_Association_Constitution.pdf"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#062015] bg-[#E8C15A] hover:bg-[#F4D67E] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download PDF
              </a>
              <button
                type="button"
                onClick={onViewStandings}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#FAF8F2] bg-[#0E2F21] hover:bg-[#14402D] border border-white/[0.10] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                2026 Standings
              </button>
            </div>
          )}
        </div>
      </section>

      {section === 'offseason' ? (
        <OffseasonProposalsView
          authUser={authUser}
          isCommissioner={isCommissioner}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
        />
      ) : (
        <>

      {/* At-a-Glance Snapshot Strip */}
      <section
        aria-label="Key constitution specs"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-y border-[#D4A843]/20 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]"
      >
        {[
          { label: 'Teams', value: '10', sub: 'Dynasty H2H' },
          { label: 'Buy-In', value: '$0', sub: 'No mandatory fee' },
          { label: 'Active Roster', value: '25', sub: '10 Start · 15 Bench' },
          { label: 'Taxi / IR', value: '3 / 3', sub: 'Rookie taxi only' },
          { label: 'FAAB Budget', value: '$100', sub: 'Trade Deadline Wk 11' },
          { label: 'Rookie Draft', value: '3 Rds', sub: 'Every May' },
        ].map((item) => (
          <div key={item.label} className="py-4 px-3 text-center">
            <p className="text-[11px] font-medium text-[#9CB8A8]">{item.label}</p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] font-mono tabular-nums mt-0.5 leading-none">
              {item.value}
            </p>
            <p className="text-[11px] text-[#E8C15A] mt-1">{item.sub}</p>
          </div>
        ))}
      </section>

      {/* Quick Jump Navigation */}
      <nav
        aria-label="Constitution articles"
        className="rounded-xl bg-[#0B2318] border border-white/[0.08] p-3 sm:p-4"
      >
        <p className="text-[11px] font-medium text-[#9CB8A8] mb-2.5 px-1">
          Jump to Article
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-2 px-1">
          {TOC_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => jumpTo(item.id)}
              className="text-xs font-medium text-[#C8DBD0] hover:text-[#F3D37A] transition-colors whitespace-nowrap cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Article I */}
      <section id="art-1" className="scroll-mt-24 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
              Article I · Name, Purpose and Platform
            </h2>
          </div>
          {activeLeagueId && (
            <span className="hidden sm:inline text-xs font-mono text-[#9CB8A8] tabular-nums">
              Sleeper ID: {activeLeagueId}
            </span>
          )}
        </div>
        <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
          <ClauseList items={ARTICLE_1} />
        </div>
      </section>

      {/* Article II */}
      <section id="art-2" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <Wallet className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
            Article II · Membership and Money
          </h2>
        </div>
        <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
          <ClauseList items={ARTICLE_2} />
        </div>
      </section>

      {/* Article III */}
      <section id="art-3" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <Gavel className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
            Article III · Governance
          </h2>
        </div>
        <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
          <ClauseList items={ARTICLE_3} />
        </div>
      </section>

      {/* Article IV: Rosters */}
      <section id="art-4" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
            Article IV · Rosters
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5 rounded-2xl bg-[#0E2F21] border border-[#D4A843]/25 overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0A2519] border-b border-white/[0.08] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#FAF8F2]">
                Starting Lineup (10 Spots)
              </h3>
              <span className="text-xs font-mono text-[#E8C15A] tabular-nums">
                Superflex
              </span>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {STARTING_LINEUP.map((row) => (
                <div
                  key={row.slot}
                  className="px-5 py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#F3D37A] w-20 shrink-0">
                      {row.slot}
                    </span>
                    <span className="text-[#C8DBD0] text-xs sm:text-sm">
                      {row.note}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[#FAF8F2] tabular-nums">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 bg-[#0A2519] border-t border-white/[0.08] flex flex-wrap justify-between gap-2 text-xs text-[#9CB8A8]">
              <span>Bench: 15 · Active: 25</span>
              <span>Taxi: 3 · IR: 3</span>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
            <ClauseList
              items={[
                {
                  num: '4.1',
                  text: 'Roster size is 25 active spots (not counting taxi and IR).',
                },
                {
                  num: '4.3',
                  text: 'Bench: 15 spots. There is no kicker position.',
                },
                {
                  num: '4.4',
                  text: 'Taxi squad: 3 spots, reserved for rookies only. A player is taxi-eligible only in the season he was drafted or signed as a rookie, as recognised by Sleeper.',
                },
                {
                  num: '4.5',
                  text: "Injured Reserve (IR): 3 spots, used for players who qualify under Sleeper's IR rules.",
                },
                {
                  num: '4.6',
                  text: "Managers must keep a legal roster at all times. A roster that is illegal under Sleeper's rules cannot set a lineup until corrected.",
                },
                {
                  num: '4.7',
                  text: 'IR spots are for injured players only, as Sleeper marks them (Out, IR or PUP). A player who is healthy must be taken off IR before the next game week, and a Manager may not use IR to stash healthy players.',
                },
                {
                  num: '4.8',
                  text: 'A player promoted from the taxi squad to the active roster may not be moved back to taxi.',
                },
              ]}
            />
          </div>
        </div>
      </section>

      {/* Article V: Scoring */}
      <section id="art-5" className="scroll-mt-24 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
              Article V · Scoring
            </h2>
          </div>
          <p className="text-xs text-[#E8C15A]">
            Full-PPR · Milestone Bonuses · *as calculated by Sleeper
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SCORING_GROUPS.map((group) => (
            <div
              key={group.title}
              className="rounded-xl bg-[#0E2F21] border border-white/[0.08] overflow-hidden flex flex-col"
            >
              <div className="px-4 py-2.5 bg-[#0A2519] border-b border-white/[0.08]">
                <h3 className="text-xs sm:text-sm font-semibold text-[#F3D37A]">
                  {group.title}
                </h3>
              </div>
              <div className="divide-y divide-white/[0.05] flex-1">
                {group.rows.map((row) => (
                  <div
                    key={row.label}
                    className="px-4 py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-[#C8DBD0]">{row.label}</span>
                    <span className="font-mono font-semibold text-[#FAF8F2] tabular-nums whitespace-nowrap">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Team Defense Points Allowed Table */}
        <div className="rounded-xl bg-[#0E2F21] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-3 bg-[#0A2519] border-b border-white/[0.08]">
            <h3 className="text-sm font-semibold text-[#F3D37A]">
              Points Allowed (Team Defense)
            </h3>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
            {POINTS_ALLOWED_ROWS.map((row) => (
              <div key={row.range} className="py-3 px-2 text-center">
                <p className="text-[11px] font-mono text-[#9CB8A8] tabular-nums">
                  {row.range} pts
                </p>
                <p
                  className={`font-mono text-base font-bold tabular-nums mt-0.5 ${
                    row.pts.startsWith('-')
                      ? 'text-[#FCA5A5]'
                      : row.pts === '0'
                        ? 'text-[#C8DBD0]'
                        : 'text-[#4ADE80]'
                  }`}
                >
                  {row.pts}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
          <ClauseList
            items={[
              {
                num: '5.1',
                text: 'The League uses full-PPR scoring with milestone bonuses, set in Sleeper as listed above. If this Article and Sleeper ever disagree, the Commissioner must correct Sleeper to match this Article (or call a vote to amend it).',
              },
              {
                num: '5.2',
                text: 'All stats and scoring are final as provided by Sleeper. Stat corrections made by Sleeper within the week following a game stand, including those that change a result.',
              },
              {
                num: '5.3',
                text: 'Scoring and roster settings cannot be changed during a season, except to correct a mismatch with this Constitution.',
              },
              {
                num: '5.4',
                text: "Every bonus a player or team qualifies for is awarded, exactly as Sleeper calculates it. Sleeper's final score decides the result.",
              },
            ]}
          />
        </div>
      </section>

      {/* Article VI: The Season and Playoffs */}
      <section id="art-6" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
            Article VI · The Season and Playoffs
          </h2>
        </div>
        <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
          <ClauseList items={ARTICLE_6} />
        </div>
      </section>

      {/* Article VII: Transactions */}
      <section id="art-7" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <ArrowLeftRight className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
            Article VII · Transactions
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 rounded-2xl bg-[#0E2F21] border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-3 bg-[#0A2519] border-b border-white/[0.08]">
              <h3 className="text-sm font-semibold text-[#F3D37A]">
                Waivers &amp; Free Agency (FAAB)
              </h3>
            </div>
            <ClauseList items={ARTICLE_7_WAIVERS} />
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#0E2F21] border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-3 bg-[#0A2519] border-b border-white/[0.08]">
              <h3 className="text-sm font-semibold text-[#F3D37A]">
                Trades &amp; Trade Integrity
              </h3>
            </div>
            <ClauseList items={ARTICLE_7_TRADES} />
          </div>
        </div>
      </section>

      {/* Article VIII: The Rookie Draft */}
      <section id="art-8" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
            Article VIII · The Rookie Draft
          </h2>
        </div>
        <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
          <ClauseList items={ARTICLE_8} />
        </div>
      </section>

      {/* Article IX: Conduct and Inactivity */}
      <section id="art-9" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <Scale className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
            Article IX · Conduct and Inactivity
          </h2>
        </div>
        <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
          <ClauseList items={ARTICLE_9} />
        </div>
      </section>

      {/* Articles X & XI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section id="art-10" className="lg:col-span-8 scroll-mt-24 space-y-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#E8C15A]" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
              Article X · Disputes and Amendments
            </h2>
          </div>
          <div className="rounded-2xl bg-[#0E2F21] border border-white/[0.08]">
            <ClauseList items={ARTICLE_10} />
          </div>
        </section>

        <section id="art-11" className="lg:col-span-4 scroll-mt-24 space-y-3">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2]">
            Article XI · Ratification
          </h2>
          <div className="rounded-2xl bg-[#0E2F21] border border-[#D4A843]/25">
            <ClauseList items={ARTICLE_11} />
          </div>
        </section>
      </div>

      {/* Companion League Traditions & Heritage */}
      <section className="pt-6 border-t border-[#D4A843]/25 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#E8C15A] tracking-wide">
              League Heritage · Outside the Constitution Text
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F2] mt-0.5">
              Trophies &amp; Traditions
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs sm:text-sm">
            <button
              type="button"
              onClick={onViewHistory}
              className="text-[#F3D37A] hover:text-[#FAF8F2] transition-colors cursor-pointer"
            >
              Trophy Room →
            </button>
            <button
              type="button"
              onClick={onViewZcn}
              className="text-[#9CB8A8] hover:text-[#FAF8F2] transition-colors cursor-pointer"
            >
              ZCN Press Box →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-[#0E2F21] border border-[#D4A843]/25 p-5 flex items-start gap-4">
            <img
              src={PRESIDENTS_CUP_IMAGE}
              alt="The Presidents Cup trophy"
              referrerPolicy="no-referrer"
              className="w-14 h-16 object-contain shrink-0"
            />
            <div>
              <h3 className="font-display text-xl font-bold text-[#FAF8F2]">
                The Presidents Cup
              </h3>
              <p className="text-xs sm:text-sm text-[#C8DBD0] mt-1 leading-relaxed">
                Awarded annually to the Green Jacket Classic champion. The 2017 season was paused in loving memory of founding OG member Jonathan &ldquo;JJ Knotts&rdquo; Knotts; 2023 is recorded as a voided season.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0E2F21] border border-[#F472B6]/25 p-5 flex items-start gap-4">
            <div className="w-14 h-16 rounded-lg bg-[#FFE2FB] p-1 flex items-center justify-center shrink-0">
              <img
                src={NICOLETTA_MEMORIAL_IMAGE}
                alt="The Nicoletta Memorial trophy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-[#FAF8F2]">
                The Nicoletta Memorial
              </h3>
              <p className="text-xs sm:text-sm text-[#C8DBD0] mt-1 leading-relaxed">
                Not a sad memorial — a bright pink league meme born in 2019 after Primanti Bros. draft newcomers Corey &amp; Dianna Nicoletta both finished 3–12, spent the year accusing the commish of editing ESPN scores, and quit right before their head-to-head Spicy Chip Challenge toilet bowl. Awarded to last place to honor terrible play and being a good sport about the punishment.
              </p>
            </div>
          </div>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
