import type { Club, LeagueId } from '../types';

export interface ExpansionMarketClub {
  id: string;
  valuationUsd: number;
  finalRank: number | null;
  currentRank: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

const SHARE_COUNT = 10_000_000;

function round6(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function positionAdjustment(rank: number | null, clubCount: number): number {
  if (rank === null) return 0;
  const adjustmentRank = Math.min(rank, clubCount);
  return Math.round(
    (0.06 * (clubCount - 1 - (adjustmentRank - 1) * 2)) / (clubCount - 1) * 100_000,
  ) / 100_000;
}

export function createExpansionMarketClubs(
  leagueId: LeagueId,
  rankingSeason: string,
  currentSeason: string,
  standingsSource: string,
  sourceClubs: readonly ExpansionMarketClub[],
): Club[] {
  const topPoints = Math.max(...sourceClubs.map((club) => club.points));

  return sourceClubs.map((club) => {
    const basePrice = round6(club.valuationUsd / SHARE_COUNT);
    const adjustment = positionAdjustment(club.finalRank, sourceClubs.length);

    return {
      kind: 'club',
      id: club.id,
      name: club.id,
      displayName: 'n/a',
      shortName: club.id,
      abbr: club.id,
      leagueId,
      city: 'n/a',
      stadium: null,
      stadiumCapacity: null,
      stadiumAddress: null,
      sponsor: 'n/a',
      foundedYear: null,
      avgAttendance: null,
      statusNote: null,
      brandColor: '#64748B',
      brandColor2: '#FFFFFF',
      basePrice,
      initialPrice: basePrice,
      anchorPrice: round6(basePrice * (1 + adjustment)),
      currentPrice: basePrice,
      totalShares: SHARE_COUNT,
      sharesAvailable: SHARE_COUNT,
      sharesHeld: 0,
      performanceScore: topPoints > 0 ? club.points / topPoints : 0,
      priceHistory: [],
      buzz: 0,
      played: club.played,
      wins: club.wins,
      draws: club.draws,
      losses: club.losses,
      goalsFor: club.goalsFor,
      goalsAgainst: club.goalsAgainst,
      points: club.points,
      fixtures: [],
      keyPlayers: [],
      valuationUsd: club.valuationUsd,
      valuationSource: 'Futfex valuation',
      firstSeason: null,
      finalRank: club.finalRank,
      data: {
        currentRank: club.currentRank,
        currentSeason,
        season: rankingSeason,
        asOfDate: '2026-12-11',
        standingsSource,
        source: 'Futfex valuation',
      },
    };
  });
}
