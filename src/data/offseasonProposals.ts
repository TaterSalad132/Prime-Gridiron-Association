import type { RuleProposal } from '../types';

export const RULE_TRACKER_PDF_URL =
  '/assets/aistudio/PGA_Rule_Changes_38504a05.pdf';

export const TRACKER_PROPOSALS: RuleProposal[] = [
  {
    id: 'PGA-001',
    season: 2027,
    kind: 'proposal',
    status: 'proposed',
    article: 'Article VIII · Rookie Draft',
    title: 'Change tiebreaker to MAX PF',
    summary:
      'Current rule uses PF; MAX PF would include every player on your roster so benched players still matter for end-of-season tiebreakers and anti-tanking.',
    rationale:
      'Anti-tanking. Forces a team to decide to be IN or OUT — if you want to finish low, you have to give up good players and accept being bad.',
    submittedByName: 'Tyler Summerfield',
    createdBy: 'tracker-pdf',
    createdAt: '2026-11-08T12:00:00.000Z',
    updatedAt: '2026-11-08T12:00:00.000Z',
    votes: [],
  },
  {
    id: 'PGA-002',
    season: 2027,
    kind: 'proposal',
    status: 'proposed',
    article: 'Article VII · Transactions & FAAB',
    title: 'Move Trade Deadline to Week 12',
    summary:
      'Current deadline is Week 11. Move the trade deadline back to Week 12 (with no trades allowed during Weeks 13–17).',
    rationale:
      'Helps teams stay IN or OUT longer before locking rosters for the stretch run.',
    submittedByName: 'Tyler Summerfield',
    createdBy: 'tracker-pdf',
    createdAt: '2026-11-08T12:00:00.000Z',
    updatedAt: '2026-11-08T12:00:00.000Z',
    votes: [],
  },
  {
    id: 'PGA-003',
    season: 2027,
    kind: 'proposal',
    status: 'proposed',
    article: 'Article IV · Rosters',
    title: 'Taxi Squad Time',
    summary:
      'Current rule allows only rookies on the Taxi Squad. Expand eligibility to allow 2- or 3-year players (likely rookie year plus 1).',
    rationale:
      'Gives managers more time to decide if a developing player fits their team. Drawback: could hold up potential roster moves with other teams.',
    submittedByName: 'Tyler Summerfield',
    createdBy: 'tracker-pdf',
    createdAt: '2026-11-08T12:00:00.000Z',
    updatedAt: '2026-11-08T12:00:00.000Z',
    votes: [],
  },
  {
    id: 'PGA-004',
    season: 2027,
    kind: 'proposal',
    status: 'proposed',
    article: 'Article V · Scoring',
    title: 'Change sacks to -0.5',
    summary:
      'Current rule deducts -1 point per QB sacked. Change the penalty for sacks taken to -0.5 points.',
    rationale: 'Softens negative scoring on QBs (fewer minus points).',
    submittedByName: 'Tyler Summerfield',
    createdBy: 'tracker-pdf',
    createdAt: '2026-11-08T12:00:00.000Z',
    updatedAt: '2026-11-08T12:00:00.000Z',
    votes: [],
  },
  {
    id: 'PGA-005',
    season: 2027,
    kind: 'proposal',
    status: 'proposed',
    article: 'Article V · Scoring',
    title: 'Add Yards Allowed to D/ST Scoring',
    summary:
      'Team defense scoring currently has no tiers for yards allowed. Add Yards Allowed bonuses/penalties to D/ST scoring.',
    rationale: 'Allows overall defensive yardage to help or hurt a D/ST score.',
    submittedByName: 'Tyler Summerfield',
    createdBy: 'tracker-pdf',
    createdAt: '2026-11-08T12:00:00.000Z',
    updatedAt: '2026-11-08T12:00:00.000Z',
    votes: [],
  },
  {
    id: 'PGA-006',
    season: 2027,
    kind: 'proposal',
    status: 'proposed',
    article: 'New Rule / Other Topic',
    title: 'Establish A Permanent Trophy',
    summary:
      'Establish an official physical league trophy — either a passing trophy that travels champion to champion, or a passing trophy paired with a yearly award you keep.',
    rationale:
      "Doesn't need to be expensive — just something real for the league to pass around each season.",
    submittedByName: 'Tyler Summerfield',
    createdBy: 'tracker-pdf',
    createdAt: '2026-11-08T12:00:00.000Z',
    updatedAt: '2026-11-08T12:00:00.000Z',
    votes: [],
  },
  {
    id: 'PGA-007',
    season: 2027,
    kind: 'proposal',
    status: 'proposed',
    article: 'Article II · Membership & Money',
    title: 'Establish League Fees',
    summary:
      'Introduce annual league fees (requires Constitution amendment setting amount, due date, payout structure, and treasurer under Article II & X).',
    rationale: 'If the league wants a permanent trophy and yearly awards, we need fees to fund it.',
    submittedByName: 'Tyler Summerfield',
    createdBy: 'tracker-pdf',
    createdAt: '2026-11-08T12:00:00.000Z',
    updatedAt: '2026-11-08T12:00:00.000Z',
    votes: [],
  },
  {
    id: 'PGA-008',
    season: 2027,
    kind: 'proposal',
    status: 'proposed',
    article: 'Article VI · Season & Playoffs',
    title: 'Change standings tiebreaker to H2H first',
    summary:
      'Current rule uses PF as the first standings tiebreaker. Change the first tiebreaker to Head-to-Head (H2H), then PF if needed.',
    rationale: 'Prioritizes direct head-to-head matchups before total points scored.',
    submittedByName: 'Tyler Summerfield',
    createdBy: 'tracker-pdf',
    createdAt: '2026-11-08T12:00:00.000Z',
    updatedAt: '2026-11-08T12:00:00.000Z',
    votes: [],
  },
];
