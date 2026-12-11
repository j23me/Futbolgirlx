import { createExpansionMarketClubs, type ExpansionMarketClub } from './expansionMarketFactory';

const clubs: ExpansionMarketClub[] = [
  { id: 'MTLR', valuationUsd: 85000000, finalRank: 1, currentRank: 1, played: 25, wins: 12, draws: 9, losses: 4, goalsFor: 43, goalsAgainst: 27, points: 45 },
  { id: 'OTTA', valuationUsd: 70000000, finalRank: 2, currentRank: 2, played: 25, wins: 12, draws: 4, losses: 9, goalsFor: 49, goalsAgainst: 44, points: 40 },
  { id: 'TORO', valuationUsd: 90000000, finalRank: 3, currentRank: 3, played: 25, wins: 10, draws: 9, losses: 6, goalsFor: 38, goalsAgainst: 24, points: 39 },
  { id: 'VANC', valuationUsd: 80000000, finalRank: 4, currentRank: 4, played: 25, wins: 9, draws: 12, losses: 4, goalsFor: 47, goalsAgainst: 55, points: 31 },
  { id: 'HALI', valuationUsd: 55000000, finalRank: 5, currentRank: 5, played: 25, wins: 7, draws: 8, losses: 10, goalsFor: 24, goalsAgainst: 24, points: 29 },
  { id: 'CALG', valuationUsd: 60000000, finalRank: 6, currentRank: 6, played: 25, wins: 5, draws: 6, losses: 14, goalsFor: 28, goalsAgainst: 55, points: 21 },
];

export const NSL_CLUBS = createExpansionMarketClubs(
  'nsl',
  '2026',
  '2026',
  'Northern Super League table',
  clubs,
);
