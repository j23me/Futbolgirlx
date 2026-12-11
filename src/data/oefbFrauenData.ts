import { createExpansionMarketClubs, type ExpansionMarketClub } from './expansionMarketFactory';

const clubs: ExpansionMarketClub[] = [
  { id: 'SALZ', valuationUsd: 90000000, finalRank: 4, currentRank: 4, played: 13, wins: 6, draws: 1, losses: 6, goalsFor: 16, goalsAgainst: 17, points: 19 },
  { id: 'AUWI', valuationUsd: 85000000, finalRank: 1, currentRank: 2, played: 13, wins: 10, draws: 2, losses: 1, goalsFor: 37, goalsAgainst: 3, points: 32 },
  { id: 'STPL', valuationUsd: 80000000, finalRank: 2, currentRank: 1, played: 14, wins: 12, draws: 1, losses: 1, goalsFor: 41, goalsAgainst: 7, points: 37 },
  { id: 'STUR', valuationUsd: 75000000, finalRank: 3, currentRank: 3, played: 14, wins: 10, draws: 2, losses: 2, goalsFor: 35, goalsAgainst: 11, points: 32 },
  { id: 'VIEN', valuationUsd: 60000000, finalRank: 6, currentRank: 6, played: 14, wins: 3, draws: 6, losses: 5, goalsFor: 21, goalsAgainst: 28, points: 15 },
  { id: 'RAPI', valuationUsd: 58000000, finalRank: null, currentRank: 7, played: 14, wins: 3, draws: 5, losses: 6, goalsFor: 16, goalsAgainst: 27, points: 14 },
  { id: 'LASK', valuationUsd: 55000000, finalRank: 7, currentRank: 8, played: 14, wins: 4, draws: 2, losses: 8, goalsFor: 13, goalsAgainst: 25, points: 14 },
  { id: 'ALTA', valuationUsd: 50000000, finalRank: 5, currentRank: 5, played: 14, wins: 5, draws: 3, losses: 6, goalsFor: 22, goalsAgainst: 27, points: 18 },
  { id: 'KLEI', valuationUsd: 45000000, finalRank: 9, currentRank: 9, played: 14, wins: 2, draws: 1, losses: 11, goalsFor: 11, goalsAgainst: 40, points: 7 },
  { id: 'SUED', valuationUsd: 40000000, finalRank: null, currentRank: 10, played: 14, wins: 1, draws: 3, losses: 10, goalsFor: 8, goalsAgainst: 35, points: 6 },
];

export const OEFB_FRAUEN_CLUBS = createExpansionMarketClubs(
  'oefb-frauen-bundesliga',
  '2025-26',
  '2026-27',
  'Owner-supplied tables; source note cites Wikipedia',
  clubs,
);
