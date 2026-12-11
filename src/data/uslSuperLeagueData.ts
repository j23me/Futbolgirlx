import { createExpansionMarketClubs, type ExpansionMarketClub } from './expansionMarketFactory';

const clubs: ExpansionMarketClub[] = [
  { id: 'CARS', valuationUsd: 90000000, finalRank: null, currentRank: 1, played: 14, wins: 9, draws: 3, losses: 2, goalsFor: 23, goalsAgainst: 9, points: 30 },
  { id: 'DCPO', valuationUsd: 85000000, finalRank: null, currentRank: 2, played: 14, wins: 8, draws: 3, losses: 3, goalsFor: 23, goalsAgainst: 12, points: 27 },
  { id: 'JAX', valuationUsd: 80000000, finalRank: null, currentRank: 3, played: 14, wins: 6, draws: 6, losses: 2, goalsFor: 28, goalsAgainst: 20, points: 24 },
  { id: 'LEX', valuationUsd: 70000000, finalRank: null, currentRank: 4, played: 14, wins: 7, draws: 2, losses: 5, goalsFor: 24, goalsAgainst: 13, points: 23 },
  { id: 'DALL', valuationUsd: 75000000, finalRank: null, currentRank: 5, played: 14, wins: 5, draws: 3, losses: 6, goalsFor: 15, goalsAgainst: 19, points: 18 },
  { id: 'TBSU', valuationUsd: 60000000, finalRank: null, currentRank: 6, played: 14, wins: 3, draws: 4, losses: 7, goalsFor: 13, goalsAgainst: 19, points: 13 },
  { id: 'BKLY', valuationUsd: 75000000, finalRank: null, currentRank: 7, played: 14, wins: 3, draws: 3, losses: 8, goalsFor: 13, goalsAgainst: 29, points: 12 },
  { id: 'FTLU', valuationUsd: 55000000, finalRank: null, currentRank: 8, played: 14, wins: 2, draws: 2, losses: 10, goalsFor: 7, goalsAgainst: 25, points: 8 },
];

export const USL_SUPER_LEAGUE_CLUBS = createExpansionMarketClubs(
  'usl-super-league',
  '2025-26',
  '2026-27',
  'Owner-supplied current table; prior final table not available in retained inputs',
  clubs,
);
