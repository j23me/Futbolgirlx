import { describe, expect, it } from 'vitest';
import {
  calculateLeagueIndex,
  calculateLeagueIndexChange,
  getLeagueIndexTimeframe,
} from './leagueIndex';

describe('league indices', () => {
  it('averages club price ratios equally and compares against the 24-hour index', () => {
    const now = Date.now();
    const clubs = [
      {
        initialPrice: 10,
        currentPrice: 20,
        priceHistory: [{ t: now - 24 * 60 * 60 * 1_000, p: 10 }],
      },
      {
        initialPrice: 20,
        currentPrice: 30,
        priceHistory: [{ t: now - 24 * 60 * 60 * 1_000, p: 20 }],
      },
    ];

    expect(calculateLeagueIndex(clubs)).toBe(1_750);
    expect(calculateLeagueIndexChange(clubs, 24 * 60 * 60 * 1_000, now)).toBe(75);
  });

  it('does not report a timeframe change when history does not cover its start', () => {
    const now = Date.now();
    const clubs = [{
      initialPrice: 10,
      currentPrice: 11,
      priceHistory: [{ t: now - 7 * 24 * 60 * 60 * 1_000, p: 10 }],
    }];

    expect(getLeagueIndexTimeframe(clubs, '1Y', now)).toEqual({ points: [], change: null });
  });
});
