export const CHAD_BLITZ_PORTRAIT =
  '/src/assets/images/chad_blitz_portrait_1798570811779.jpg';

export const CHAD_BLITZ_TITLES = [
  'Senior PGA Beat Writer',
  'Chief Fantasy Football Analyst',
  'Head of Championship Coverage',
  'Self-Proclaimed Sports Journalism GOAT',
];

export const CHAD_BLITZ_BIO = [
  'Chad Blitz is the senior beat writer for ZCN (Zero Coverage Network) and, according to Chad Blitz, the greatest sports journalist to ever cover fantasy football.',
  'Known for his fearless opinions, questionable humility and willingness to publicly embarrass league members, Chad has made a career out of telling the PGA what it needs to hear.',
  'He has never been wrong. At least, that’s what he claims. (The Receipts section below tells a slightly more nuanced story.)',
];

export const CHAD_BLITZ_QUOTES = [
  '“The numbers don’t lie. Neither does Chad Blitz.”',
  '“Somewhere, the commissioner is polishing his five trophies again.”',
  '“But what do I know? I’m only the greatest beat writer this league has ever seen.”',
  '“That’s not dynasty management. That’s a cry for help.”',
  '“Hang the damn banner.”',
  '“Welcome to another edition of the most respected column in fantasy football.”',
  '“You can’t make this stuff up. Trust me, I’ve tried.”',
  '“Chad Blitz has seen enough.”',
];

export interface BlitzPrediction {
  id: string;
  weekLabel: string;
  pick: string;
  result: 'hit' | 'miss' | 'pending';
  note: string;
}

export const CHAD_PREDICTION_RECORD = {
  wins: 9,
  losses: 5,
  pending: 1,
  note: 'Tracked accurately through Week 16 of 2026. Excuses available upon request.',
};

export const CHAD_RECENT_RECEIPTS: BlitzPrediction[] = [
  {
    id: 'lock-wk17-2026',
    weekLabel: 'Green Jacket Classic XIII',
    pick: 'Sierra (Idontwannabehere) over Nathan (Riot)',
    result: 'pending',
    note: 'Betting on championship poise and a third Presidents Cup banner. Check back after Sunday.',
  },
  {
    id: 'lock-wk16-2026',
    weekLabel: 'Week 16 · Semifinals',
    pick: 'Nathan (Riot) advances to defend his crown',
    result: 'hit',
    note: 'Two seasons in, two title-game appearances. Chad Blitz told you so.',
  },
  {
    id: 'lock-wk15-2026',
    weekLabel: 'Week 15 · Quarterfinals',
    pick: 'Brian Glover rides 219-pt heat into the semis',
    result: 'miss',
    note: 'We are moving past this prediction for editorial reasons. Focus on the win total.',
  },
  {
    id: 'lock-wk14-2026',
    weekLabel: 'Week 14 · Regular Season Finale',
    pick: 'Sierra locks #1 seed entering December',
    result: 'hit',
    note: 'Finished 13–2. The film doesn’t lie.',
  },
];

export const CHAD_SEGMENTS = [
  { name: 'The Blitz Report', desc: 'Main weekly league recap and drama roundup.' },
  { name: 'Chad’s Power Rankings', desc: 'All 10 teams ranked with unfiltered analysis.' },
  { name: 'The Blitz Bomb', desc: 'Biggest upset, blowout, or shocking result.' },
  { name: 'The Dumpster Fire', desc: 'Worst performance of the week, memorialized forever.' },
  { name: 'Chad’s Player of the Week', desc: 'The single best individual fantasy outing.' },
  { name: 'The Trade Tribunal', desc: 'Final binding judgment on questionable deals.' },
  { name: 'The Commissioner’s Corner', desc: 'Loving, relentless critique of Tyler’s latest moves.' },
  { name: 'The Receipts', desc: 'Past predictions stacked straight against reality.' },
  { name: 'The Blitz Lock', desc: 'Chad’s weekly pick — actual record always tracked.' },
  { name: 'Around the PGA', desc: 'News, roster churn, controversies, and wire buzz.' },
  { name: 'The Final Word', desc: 'One closing opinion nobody asked for.' },
];

export const CHAD_LEAGUE_BEATS = [
  {
    manager: 'Tyler (Taylor Made)',
    role: 'Commissioner · 5× Champion',
    note: 'Tyler would like to remind everyone that he has five championships. Fortunately, Chad Blitz has access to the league history page and can confirm this for the 47th time.',
  },
  {
    manager: 'Sierra (Idontwannabehere)',
    role: '2× Champion · 2019 & 2020',
    note: 'Sierra has made more championship appearances than most of this league has made good decisions. Respect earned — roasts still available.',
  },
  {
    manager: 'Nathan (Riot)',
    role: '2025 Champion · Back-to-Back Finalist',
    note: 'Nathan has been in this league for two years and already has more championship appearances than some of you will have in your entire lives.',
  },
  {
    manager: 'Herbie',
    role: '2022 Champion · Certified Tank Specialist',
    note: 'Still living down the Jeremiah Smith tank that missed its mark. Reminder: you actually have to make the playoffs to participate.',
  },
  {
    manager: 'Matt & Jake',
    role: 'Philadelphia Rivalry · 2026 Nicoletta Memorial',
    note: 'Two Philly friends turned the bottom of the table into Broad Street theater — Matt Codd took home the bright pink trophy in 2026 after falling to Jake Baelz 125.28–125.82 in the Toilet Bowl.',
  },
];
