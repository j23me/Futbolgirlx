import { createExpansionMarketClubs, type ExpansionMarketClub } from './expansionMarketFactory';

const clubs: ExpansionMarketClub[] = [
  { id: 'NASR', valuationUsd: 260000000, finalRank: 1, currentRank: 1, played: 8, wins: 7, draws: 0, losses: 1, goalsFor: 22, goalsAgainst: 9, points: 21 },
  { id: 'HILA', valuationUsd: 240000000, finalRank: 5, currentRank: 4, played: 7, wins: 4, draws: 1, losses: 2, goalsFor: 26, goalsAgainst: 8, points: 13 },
  { id: 'ITTI', valuationUsd: 220000000, finalRank: 3, currentRank: 3, played: 7, wins: 5, draws: 1, losses: 1, goalsFor: 22, goalsAgainst: 8, points: 16 },
  { id: 'AHLI', valuationUsd: 210000000, finalRank: 2, currentRank: 7, played: 7, wins: 1, draws: 1, losses: 5, goalsFor: 6, goalsAgainst: 33, points: 4 },
  { id: 'QADS', valuationUsd: 160000000, finalRank: 4, currentRank: 2, played: 7, wins: 5, draws: 1, losses: 1, goalsFor: 31, goalsAgainst: 4, points: 16 },
  { id: 'ULA', valuationUsd: 140000000, finalRank: 6, currentRank: 5, played: 7, wins: 3, draws: 0, losses: 4, goalsFor: 15, goalsAgainst: 13, points: 9 },
  { id: 'NEOM', valuationUsd: 130000000, finalRank: 7, currentRank: 6, played: 8, wins: 1, draws: 2, losses: 5, goalsFor: 9, goalsAgainst: 22, points: 5 },
  { id: 'TARA', valuationUsd: 75000000, finalRank: null, currentRank: 8, played: 7, wins: 0, draws: 0, losses: 7, goalsFor: 7, goalsAgainst: 41, points: 0 },
];

export const SAUDI_WPL_CLUBS = createExpansionMarketClubs(
  'saudi-wpl',
  '2025-26',
  '2026-27',
  'Owner-supplied tables; source notes cite Wikipedia and Soccerway',
  clubs,
);
