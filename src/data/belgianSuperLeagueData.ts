import { createExpansionMarketClubs, type ExpansionMarketClub } from './expansionMarketFactory';

const clubs: ExpansionMarketClub[] = [
  { id: 'ANDR', valuationUsd: 85000000, finalRank: null, currentRank: 1, played: 9, wins: 8, draws: 0, losses: 1, goalsFor: 23, goalsAgainst: 5, points: 24 },
  { id: 'BRUG', valuationUsd: 80000000, finalRank: null, currentRank: 2, played: 9, wins: 6, draws: 3, losses: 0, goalsFor: 20, goalsAgainst: 7, points: 21 },
  { id: 'GENK', valuationUsd: 60000000, finalRank: null, currentRank: 3, played: 10, wins: 5, draws: 2, losses: 3, goalsFor: 12, goalsAgainst: 10, points: 17 },
  { id: 'RAAL', valuationUsd: 50000000, finalRank: null, currentRank: 4, played: 10, wins: 4, draws: 4, losses: 2, goalsFor: 14, goalsAgainst: 9, points: 16 },
  { id: 'LEUV', valuationUsd: 75000000, finalRank: null, currentRank: 5, played: 10, wins: 3, draws: 5, losses: 2, goalsFor: 20, goalsAgainst: 9, points: 14 },
  { id: 'STAN', valuationUsd: 55000000, finalRank: null, currentRank: 6, played: 10, wins: 4, draws: 0, losses: 6, goalsFor: 11, goalsAgainst: 24, points: 12 },
  { id: 'ZULT', valuationUsd: 40000000, finalRank: null, currentRank: 7, played: 10, wins: 1, draws: 0, losses: 9, goalsFor: 9, goalsAgainst: 21, points: 3 },
  { id: 'GENT', valuationUsd: 45000000, finalRank: null, currentRank: 8, played: 10, wins: 1, draws: 0, losses: 9, goalsFor: 6, goalsAgainst: 30, points: 3 },
];

export const BELGIAN_SUPER_LEAGUE_CLUBS = createExpansionMarketClubs(
  'belgian-wsl',
  '2025-26',
  '2026-27',
  'Owner-supplied table; prior-season positions are championship playoff positions',
  clubs,
);
