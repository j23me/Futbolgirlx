import { createExpansionMarketClubs, type ExpansionMarketClub } from './expansionMarketFactory';

const clubs: ExpansionMarketClub[] = [
  { id: 'SUWO', valuationUsd: 80000000, finalRank: 1, currentRank: 1, played: 28, wins: 20, draws: 2, losses: 6, goalsFor: 61, goalsAgainst: 24, points: 62 },
  { id: 'HWKS', valuationUsd: 70000000, finalRank: 2, currentRank: 2, played: 28, wins: 15, draws: 10, losses: 3, goalsFor: 39, goalsAgainst: 14, points: 55 },
  { id: 'GYKH', valuationUsd: 75000000, finalRank: 3, currentRank: 3, played: 28, wins: 11, draws: 7, losses: 10, goalsFor: 43, goalsAgainst: 33, points: 40 },
  { id: 'SANM', valuationUsd: 55000000, finalRank: 4, currentRank: 4, played: 28, wins: 12, draws: 3, losses: 13, goalsFor: 30, goalsAgainst: 34, points: 39 },
  { id: 'SEOUL', valuationUsd: 55000000, finalRank: 5, currentRank: 5, played: 28, wins: 11, draws: 4, losses: 13, goalsFor: 25, goalsAgainst: 38, points: 37 },
  { id: 'SEJO', valuationUsd: 50000000, finalRank: 6, currentRank: 6, played: 28, wins: 10, draws: 6, losses: 12, goalsFor: 27, goalsAgainst: 34, points: 36 },
  { id: 'INHY', valuationUsd: 75000000, finalRank: 7, currentRank: 7, played: 28, wins: 7, draws: 6, losses: 15, goalsFor: 23, goalsAgainst: 42, points: 27 },
  { id: 'GANG', valuationUsd: 40000000, finalRank: 8, currentRank: 8, played: 28, wins: 4, draws: 6, losses: 18, goalsFor: 23, goalsAgainst: 52, points: 18 },
];

export const WK_LEAGUE_CLUBS = createExpansionMarketClubs(
  'wk-league',
  '2026',
  '2026',
  'KWFF WK League ranking',
  clubs,
);
