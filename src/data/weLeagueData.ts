import { createExpansionMarketClubs, type ExpansionMarketClub } from './expansionMarketFactory';

const clubs: ExpansionMarketClub[] = [
  { id: 'URAW', valuationUsd: 100000000, finalRank: 2, currentRank: 1, played: 11, wins: 8, draws: 1, losses: 2, goalsFor: 21, goalsAgainst: 7, points: 25 },
  { id: 'TVER', valuationUsd: 95000000, finalRank: 3, currentRank: 2, played: 11, wins: 8, draws: 0, losses: 3, goalsFor: 28, goalsAgainst: 15, points: 24 },
  { id: 'CERZ', valuationUsd: 90000000, finalRank: 10, currentRank: 3, played: 11, wins: 5, draws: 5, losses: 1, goalsFor: 22, goalsAgainst: 13, points: 20 },
  { id: 'INAC', valuationUsd: 85000000, finalRank: 1, currentRank: 7, played: 11, wins: 4, draws: 2, losses: 5, goalsFor: 16, goalsAgainst: 25, points: 14 },
  { id: 'SANF', valuationUsd: 75000000, finalRank: 4, currentRank: 4, played: 11, wins: 6, draws: 0, losses: 5, goalsFor: 15, goalsAgainst: 13, points: 18 },
  { id: 'OMIY', valuationUsd: 70000000, finalRank: 7, currentRank: 8, played: 11, wins: 4, draws: 1, losses: 6, goalsFor: 12, goalsAgainst: 13, points: 13 },
  { id: 'JEF', valuationUsd: 65000000, finalRank: 9, currentRank: 5, played: 11, wins: 5, draws: 1, losses: 5, goalsFor: 11, goalsAgainst: 12, points: 16 },
  { id: 'VEGA', valuationUsd: 60000000, finalRank: 5, currentRank: 9, played: 11, wins: 4, draws: 1, losses: 6, goalsFor: 15, goalsAgainst: 19, points: 13 },
  { id: 'NOJI', valuationUsd: 55000000, finalRank: 8, currentRank: 6, played: 11, wins: 4, draws: 4, losses: 3, goalsFor: 10, goalsAgainst: 13, points: 16 },
  { id: 'ALBN', valuationUsd: 50000000, finalRank: 6, currentRank: 12, played: 11, wins: 2, draws: 2, losses: 7, goalsFor: 7, goalsAgainst: 13, points: 8 },
  { id: 'CHIF', valuationUsd: 45000000, finalRank: 11, currentRank: 11, played: 11, wins: 3, draws: 1, losses: 7, goalsFor: 9, goalsAgainst: 17, points: 10 },
  { id: 'NAGN', valuationUsd: 40000000, finalRank: 12, currentRank: 10, played: 11, wins: 2, draws: 4, losses: 5, goalsFor: 8, goalsAgainst: 14, points: 10 },
];

export const WE_LEAGUE_CLUBS = createExpansionMarketClubs(
  'we-league',
  '2025-26',
  '2026-27',
  'WE League standings',
  clubs,
);
