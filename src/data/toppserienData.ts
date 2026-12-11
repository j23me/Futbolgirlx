import { createExpansionMarketClubs, type ExpansionMarketClub } from './expansionMarketFactory';

const clubs: ExpansionMarketClub[] = [
  { id: 'BRAN', valuationUsd: 75000000, finalRank: 1, currentRank: 1, played: 22, wins: 18, draws: 3, losses: 1, goalsFor: 62, goalsAgainst: 8, points: 57 },
  { id: 'AAFK', valuationUsd: 55000000, finalRank: 2, currentRank: 2, played: 22, wins: 16, draws: 2, losses: 4, goalsFor: 48, goalsAgainst: 21, points: 50 },
  { id: 'ROSB', valuationUsd: 65000000, finalRank: 3, currentRank: 3, played: 22, wins: 14, draws: 6, losses: 2, goalsFor: 44, goalsAgainst: 21, points: 48 },
  { id: 'VLER', valuationUsd: 60000000, finalRank: 4, currentRank: 4, played: 22, wins: 14, draws: 2, losses: 6, goalsFor: 55, goalsAgainst: 26, points: 44 },
  { id: 'LYN', valuationUsd: 50000000, finalRank: 5, currentRank: 5, played: 22, wins: 10, draws: 5, losses: 7, goalsFor: 43, goalsAgainst: 32, points: 35 },
  { id: 'STAB', valuationUsd: 48000000, finalRank: 6, currentRank: 6, played: 22, wins: 9, draws: 3, losses: 10, goalsFor: 39, goalsAgainst: 26, points: 30 },
  { id: 'HAUG', valuationUsd: 46000000, finalRank: 7, currentRank: 7, played: 22, wins: 8, draws: 3, losses: 11, goalsFor: 30, goalsAgainst: 46, points: 27 },
  { id: 'HONE', valuationUsd: 43000000, finalRank: 8, currentRank: 8, played: 22, wins: 6, draws: 5, losses: 11, goalsFor: 19, goalsAgainst: 33, points: 23 },
  { id: 'MOLD', valuationUsd: 42000000, finalRank: 9, currentRank: 9, played: 22, wins: 6, draws: 3, losses: 13, goalsFor: 27, goalsAgainst: 43, points: 21 },
  { id: 'ROA', valuationUsd: 40000000, finalRank: 10, currentRank: 10, played: 22, wins: 4, draws: 5, losses: 13, goalsFor: 20, goalsAgainst: 46, points: 17 },
  { id: 'LSK', valuationUsd: 41000000, finalRank: 11, currentRank: 11, played: 22, wins: 4, draws: 4, losses: 14, goalsFor: 26, goalsAgainst: 46, points: 16 },
  { id: 'BODO', valuationUsd: 40000000, finalRank: 12, currentRank: 12, played: 22, wins: 1, draws: 3, losses: 18, goalsFor: 14, goalsAgainst: 79, points: 6 },
];

export const TOPPSERIEN_CLUBS = createExpansionMarketClubs(
  'toppserien',
  '2026',
  '2026',
  'Toppserien table',
  clubs,
);
