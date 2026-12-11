import type { League } from '../types';

const LIVE_MARKET_LEAGUE_IDS = new Set(['damallsvenskan', 'nsl', 'toppserien', 'wk-league']);

export function isLeagueMarketLive(league: Pick<League, 'id' | 'seasonStatus'>): boolean {
  return league.seasonStatus === 'live' || LIVE_MARKET_LEAGUE_IDS.has(league.id);
}
