import type { Club, PricePoint } from '../types';

export type LeagueIndexTimeframe = '7D' | '1M' | '1Y';

const INDEX_BASE = 1_000;
const DAY_MS = 24 * 60 * 60 * 1_000;
const TIMEFRAME_MS: Record<LeagueIndexTimeframe, number> = {
  '7D': 7 * DAY_MS,
  '1M': 30 * DAY_MS,
  '1Y': 365 * DAY_MS,
};

export function formatLeagueIndex(value: number | null): string {
  return value === null
    ? 'n/a'
    : value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatLeagueIndexChange(value: number | null): string {
  if (value === null) return 'n/a';
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

type IndexClub = Pick<Club, 'initialPrice' | 'currentPrice' | 'priceHistory'>;

function indexForPrices(clubs: IndexClub[], getPrice: (club: IndexClub) => number | null): number | null {
  if (clubs.length === 0) return null;

  let total = 0;
  for (const club of clubs) {
    const price = getPrice(club);
    if (price === null || !Number.isFinite(price) || price <= 0 ||
      !Number.isFinite(club.initialPrice) || club.initialPrice <= 0) return null;
    total += price / club.initialPrice;
  }
  return total / clubs.length * INDEX_BASE;
}

function historicalPriceAt(club: IndexClub, timestamp: number): number | null {
  let latest: PricePoint | null = null;
  for (const point of club.priceHistory) {
    if (point.t <= timestamp && Number.isFinite(point.p) && point.p > 0 &&
      (!latest || point.t > latest.t)) latest = point;
  }
  return latest?.p ?? null;
}

export function calculateLeagueIndex(clubs: IndexClub[]): number | null {
  return indexForPrices(clubs, (club) => club.currentPrice ?? null);
}

export function calculateLeagueIndexAt(clubs: IndexClub[], timestamp: number): number | null {
  return indexForPrices(clubs, (club) => historicalPriceAt(club, timestamp));
}

export function calculateLeagueIndexHistory(clubs: IndexClub[]): PricePoint[] {
  const timestamps = [...new Set(clubs.flatMap((club) =>
    club.priceHistory.map((point) => point.t).filter(Number.isFinite),
  ))].sort((a, b) => a - b);

  return timestamps.flatMap((timestamp) => {
    const value = calculateLeagueIndexAt(clubs, timestamp);
    return value === null ? [] : [{ t: timestamp, p: value }];
  });
}

function nearestPoint(points: PricePoint[], timestamp: number): PricePoint | null {
  let nearest: PricePoint | null = null;
  for (const point of points) {
    if (!nearest || Math.abs(point.t - timestamp) < Math.abs(nearest.t - timestamp)) nearest = point;
  }
  return nearest;
}

function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export function calculateLeagueIndexChange(
  clubs: IndexClub[],
  periodMs: number,
  now: number,
): number | null {
  const current = calculateLeagueIndex(clubs);
  const previous = nearestPoint(calculateLeagueIndexHistory(clubs), now - periodMs);
  if (current === null || !previous || Math.abs(previous.t - (now - periodMs)) > DAY_MS) return null;
  return percentChange(current, previous.p);
}

export function getLeagueIndexTimeframe(
  clubs: IndexClub[],
  timeframe: LeagueIndexTimeframe,
  now: number,
): { points: PricePoint[]; change: number | null } {
  const history = calculateLeagueIndexHistory(clubs);
  const start = now - TIMEFRAME_MS[timeframe];
  const baseline = nearestPoint(history, start);
  const current = calculateLeagueIndex(clubs);

  if (current === null || !baseline || Math.abs(baseline.t - start) > DAY_MS) {
    return { points: [], change: null };
  }

  const points = [
    baseline,
    ...history.filter((point) => point.t > baseline.t && point.t < now),
    { t: now, p: current },
  ];
  return { points, change: percentChange(current, baseline.p) };
}
