import { MOCK_CLUBS, MOCK_CLUBS_BY_ID } from './mockData';
import { getSupabaseClient } from '../lib/supabase';
import type { FeatureInterestKey } from './featureStore';
import type { Club, Holding, Portfolio, PriceOrderRecord, PriceOrderType, PricePoint, TradeRecord } from '../types';

export type PriceHistoryRange = '1D' | '1W' | '1M' | '3M' | 'ALL';
export type PortfolioHistoryRange = '1W' | '1M' | '3M' | 'ALL';
export type TradeSideFilter = 'buy' | 'sell';

export async function recordFeatureInterest(featureKey: FeatureInterestKey): Promise<void> {
  try {
    const { error } = await getSupabaseClient().rpc('record_feature_interest', {
      p_feature_key: featureKey,
    });
    if (error) throw error;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to record your interest.'));
  }
}

export interface PortfolioSnapshotPoint {
  taken_at: string;
  cash: number;
  holdings_value: number;
  net_worth: number;
}

export interface PaginatedTrades {
  rows: TradeRecord[];
  count: number;
  page: number;
  pageSize: 20;
}

export async function fetchMyPriceOrders(): Promise<PriceOrderRecord[]> {
  try {
    const orders: PriceOrderRecord[] = [];
    let offset = 0;
    const pageSize = 1000;
    while (true) {
      const { data, error } = await getSupabaseClient()
        .from('price_orders')
        .select('id,user_id,club_id,order_type,quantity,trigger_price,status,filled_price,executed_trade_id,failure_reason,created_at,updated_at,filled_at')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) throw error;
      const rows = (data ?? []) as Array<{
        id: number | string;
        user_id: string;
        club_id: string;
        order_type: PriceOrderRecord['order_type'];
        quantity: number | string;
        trigger_price: number | string;
        status: PriceOrderRecord['status'];
        filled_price: number | string | null;
        executed_trade_id: number | string | null;
        failure_reason: string | null;
        created_at: string;
        updated_at: string;
        filled_at: string | null;
      }>;
      orders.push(...rows.map((row) => ({
        id: Number(row.id),
        user_id: row.user_id,
        club_id: row.club_id,
        order_type: row.order_type,
        quantity: Number(row.quantity),
        trigger_price: Number(row.trigger_price),
        status: row.status,
        filled_price: row.filled_price == null ? null : Number(row.filled_price),
        executed_trade_id: row.executed_trade_id == null ? null : Number(row.executed_trade_id),
        failure_reason: row.failure_reason,
        created_at: row.created_at,
        updated_at: row.updated_at,
        filled_at: row.filled_at,
      })));
      if (rows.length < pageSize) return orders;
      offset += pageSize;
    }
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load your price orders.'));
  }
}

export async function createPriceOrder({
  clubId,
  orderType,
  quantity,
  triggerPrice,
}: {
  clubId: string;
  orderType: PriceOrderType;
  quantity: number;
  triggerPrice: number;
}): Promise<number> {
  try {
    const { data, error } = await getSupabaseClient().rpc('create_price_order', {
      p_club: clubId,
      p_order_type: orderType,
      p_quantity: quantity,
      p_trigger_price: triggerPrice,
    });
    if (error) throw error;
    const orderId = Number(data);
    if (!Number.isSafeInteger(orderId) || orderId < 1) throw new Error('The server returned an invalid price order id.');
    return orderId;
  } catch (error) {
    throw new Error(mapSupabaseError(error, error instanceof Error ? error.message : 'Unable to place this price order.'));
  }
}

export async function cancelPriceOrder(orderId: number): Promise<void> {
  try {
    const { error } = await getSupabaseClient().rpc('cancel_price_order', { p_order_id: orderId });
    if (error) throw error;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to cancel this price order.'));
  }
}

export interface ProfileRow {
  display_name: string;
  created_at: string;
}

export interface MarketConfig {
  spread: number;
  supplyDepthValue: number;
  impactCap: number;
}

let marketConfigPromise: Promise<MarketConfig> | undefined;

export async function fetchProfile(): Promise<ProfileRow | null> {
  try {
    const userId = await requireUserId();
    const { data, error } = await getSupabaseClient()
      .from('profiles')
      .select('display_name,created_at')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data as ProfileRow | null;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load your profile.'));
  }
}

export async function fetchStartingCash(): Promise<number> {
  try {
    const { data, error } = await getSupabaseClient()
      .from('market_config')
      .select('value')
      .eq('key', 'starting_cash')
      .single();
    if (error) throw error;
    const value = Number(data?.value);
    if (!Number.isFinite(value)) throw new Error('Starting cash is invalid.');
    return value;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load starting cash.'));
  }
}

export function validateDisplayName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < 3 || trimmed.length > 20) return 'Display name must be 3 to 20 characters.';
  if (!/^[A-Za-z0-9 _-]+$/.test(trimmed)) return 'Use only letters, numbers, spaces, underscores and hyphens.';
  return null;
}

export function mapSupabaseError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/invalid login credentials|invalid_credentials/i.test(message)) return 'Email or password is incorrect.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email before signing in.';
  if (/email not verified/i.test(message)) return 'Confirm your email address before creating price orders or trading.';
  if (/weak password|password should/i.test(message)) return 'Choose a stronger password.';
  if (/not authenticated|jwt|unauthenticated/i.test(message)) return 'Please sign in to continue.';
  if (/rate limit|too many requests/i.test(message)) return 'Please wait a moment and try again.';
  if (/network|fetch failed/i.test(message)) return 'Connection issue. Check your network and try again.';
  if (/unsupported price history range/i.test(message)) return 'That history range is not supported.';
  return fallback;
}

export async function fetchPriceHistory(
  club: string,
  range: PriceHistoryRange,
): Promise<PricePoint[]> {
  try {
    const { data, error } = await getSupabaseClient()
      .rpc('price_history', { p_club: club, p_range: range });
    if (error) throw error;
    return ((data ?? []) as Array<{ ts: string; price: number }>).map((row) => ({
      t: Date.parse(row.ts),
      p: Number(row.price),
    })).filter((point) => Number.isFinite(point.t) && Number.isFinite(point.p));
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load price history.'));
  }
}

export async function fetchMyTrades({
  side,
  club,
  page,
}: {
  side?: 'All' | TradeSideFilter;
  club?: string;
  page: number;
}): Promise<PaginatedTrades> {
  try {
    const supabase = getSupabaseClient();
    const pageSize = 20;
    const safePage = Math.max(1, Math.floor(page));
    let query = supabase
      .from('trades')
      .select('id,club_id,side,qty,price,total,created_at', { count: 'exact' });
    if (side === 'buy' || side === 'sell') query = query.eq('side', side);
    if (club) query = query.eq('club_id', club);
    const from = (safePage - 1) * pageSize;
    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    const rows = (data ?? []).map((row: {
      id: number;
      club_id: string;
      side: TradeSideFilter;
      qty: number;
      price: number;
      total: number;
      created_at: string;
    }) => ({
      ...row,
      id: Number(row.id),
      qty: Number(row.qty),
      price: Number(row.price),
      total: Number(row.total),
    }));
    return { rows, count: count ?? 0, page: safePage, pageSize };
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load your trades.'));
  }
}

export async function fetchPortfolioHistory(range: PortfolioHistoryRange): Promise<PortfolioSnapshotPoint[]> {
  try {
    const supabase = getSupabaseClient();
    const now = new Date();
    const from = new Date(now);
    if (range === '1W') from.setUTCDate(from.getUTCDate() - 7);
    if (range === '1M') from.setUTCDate(from.getUTCDate() - 30);
    if (range === '3M') from.setUTCDate(from.getUTCDate() - 90);

    const all: PortfolioSnapshotPoint[] = [];
    const pageSize = 1000;
    let offset = 0;
    while (true) {
      let query = supabase
        .from('portfolio_snapshots')
        .select('taken_at,cash,holdings_value,net_worth')
        .order('taken_at', { ascending: true });
      if (range !== 'ALL') query = query.gte('taken_at', from.toISOString());
      const { data, error } = await query.range(offset, offset + pageSize - 1);
      if (error) throw error;
      const rows = (data ?? []) as PortfolioSnapshotPoint[];
      all.push(...rows);
      if (rows.length < pageSize) break;
      offset += pageSize;
    }
    return all.map((row) => ({
      taken_at: row.taken_at,
      cash: Number(row.cash),
      holdings_value: Number(row.holdings_value),
      net_worth: Number(row.net_worth),
    }));
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load portfolio history.'));
  }
}

async function requireUserId(): Promise<string> {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw error;
  const userId = data.session?.user.id;
  if (!userId) throw new Error('Please sign in to continue.');
  return userId;
}

export async function addToWatchlist(clubId: string): Promise<void> {
  try {
    const userId = await requireUserId();
    const { error } = await getSupabaseClient()
      .from('watchlists')
      .insert({ user_id: userId, club_id: clubId });
    if (error) throw error;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to add this club to your watchlist.'));
  }
}

export async function removeFromWatchlist(clubId: string): Promise<void> {
  try {
    const userId = await requireUserId();
    const { error } = await getSupabaseClient()
      .from('watchlists')
      .delete()
      .eq('user_id', userId)
      .eq('club_id', clubId);
    if (error) throw error;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to remove this club from your watchlist.'));
  }
}

export async function listWatchlist(): Promise<string[]> {
  try {
    const supabase = getSupabaseClient();
    const userId = await requireUserId();
    const ids: string[] = [];
    let offset = 0;
    const pageSize = 1000;
    while (true) {
      const { data, error } = await supabase
        .from('watchlists')
        .select('club_id')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) throw error;
      const rows = (data ?? []) as Array<{ club_id: string }>;
      ids.push(...rows.map((row) => row.club_id));
      if (rows.length < pageSize) break;
      offset += pageSize;
    }
    return ids;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load your watchlist.'));
  }
}

export async function updateDisplayName(value: string): Promise<string> {
  const trimmed = value.trim();
  const validationError = validateDisplayName(trimmed);
  if (validationError) throw new Error(validationError);
  try {
    const userId = await requireUserId();
    const { data, error } = await getSupabaseClient()
      .from('profiles')
      .update({ display_name: trimmed })
      .eq('id', userId)
      .select('display_name')
      .single();
    if (error) throw error;
    return String(data?.display_name ?? trimmed);
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to update your display name.'));
  }
}

export async function changePassword(password: string): Promise<void> {
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');
  try {
    const { error } = await getSupabaseClient().auth.updateUser({ password });
    if (error) throw error;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to change your password.'));
  }
}

export async function exportMyTradesCsv(): Promise<string> {
  const supabase = getSupabaseClient();
  const all: TradeRecord[] = [];
  let offset = 0;
  const pageSize = 1000;
  try {
    while (true) {
      const { data, error } = await supabase
        .from('trades')
        .select('id,club_id,side,qty,price,total,created_at')
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) throw error;
      const rows = (data ?? []) as TradeRecord[];
      all.push(...rows);
      if (rows.length < pageSize) break;
      offset += pageSize;
    }
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to export your trades.'));
  }

  const escape = (value: unknown) => {
    const text = String(value ?? '');
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = ['id', 'club_id', 'side', 'qty', 'price', 'total', 'created_at'];
  const csv = [
    header.join(','),
    ...all.map((row) => [
      row.id, row.club_id, row.side, row.qty, row.price, row.total, row.created_at,
    ].map(escape).join(',')),
  ].join('\r\n');

  if (typeof document !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'my-trades.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }
  return csv;
}

const CLUB_COLUMNS = 'id,league_id,display_name,city,stadium,capacity,founded,first_season,valuation_usd,valuation_source,float_shares,shares_held,base_anchor_price,initial_price,anchor_price,final_rank';

interface SupabaseClubRow {
  id: string;
  league_id: string;
  display_name: string;
  city: string | null;
  stadium: string | null;
  capacity: number | null;
  founded: number | null;
  first_season: number | null;
  valuation_usd: number;
  valuation_source: 'Forbes 2026' | 'Futfex valuation';
  float_shares: number;
  shares_held: number;
  base_anchor_price: number;
  initial_price: number;
  anchor_price: number;
  final_rank: number | null;
}

interface LatestPriceRow {
  club_id: string;
  price: number;
  created_at: string;
}

export async function fetchClubsWithLatestPrices(): Promise<Club[]> {
  const supabase = getSupabaseClient();
  const [{ data: clubRows, error: clubsError }, { data: priceRows, error: pricesError }] = await Promise.all([
    supabase.from('clubs').select(CLUB_COLUMNS),
    supabase.from('latest_prices').select('club_id,price,created_at'),
  ]);
  if (clubsError) throw new Error(`clubs: ${clubsError.message}`);
  if (pricesError) throw new Error(`latest_prices: ${pricesError.message}`);

  const prices = new Map(
    ((priceRows ?? []) as LatestPriceRow[]).map((row) => [row.club_id, row]),
  );
  const loadedClubs = ((clubRows ?? []) as SupabaseClubRow[]).map((row): Club => {
    const base = MOCK_CLUBS_BY_ID[row.id];
    const latest = prices.get(row.id);
    const price = Number(latest?.price ?? row.initial_price);
    const history: PricePoint[] = base?.priceHistory.slice(-29) ?? [];
    history.push({ t: latest ? Date.parse(latest.created_at) : Date.now(), p: price });
    return {
      ...base,
      kind: 'club',
      id: row.id,
      name: row.id,
      displayName: row.display_name,
      shortName: row.id,
      abbr: row.id,
      leagueId: row.league_id === 'PREMIERE'
        ? 'premiere-ligue'
        : row.league_id === 'LIGAF'
          ? 'liga-f'
          : row.league_id === 'LIGAMX'
            ? 'liga-mx-femenil'
            : row.league_id === 'BRASIL'
              ? 'brasil'
              : row.league_id === 'AUSW'
                ? 'a-league-women'
                : row.league_id === 'SERIEA'
                  ? 'serie-a-fem'
                  : row.league_id === 'BUND'
                    ? 'bundesliga-frauen'
                    : row.league_id.toLowerCase() as Club['leagueId'],
      city: row.city ?? base?.city ?? 'n/a',
      stadium: row.stadium ?? base?.stadium ?? 'n/a',
      stadiumCapacity: row.capacity ?? base?.stadiumCapacity ?? null,
      stadiumCapacityLabel: base?.stadiumCapacityLabel,
      stadiumAddress: base?.stadiumAddress ?? row.city ?? 'n/a',
      alternateStadiums: base?.alternateStadiums,
      secondaryStadiums: base?.secondaryStadiums,
      sponsor: base?.sponsor ?? 'n/a',
      foundedYear: row.founded,
      avgAttendance: base?.avgAttendance ?? null,
      statusNote: base?.statusNote ?? null,
      basePrice: Number(row.initial_price),
      initialPrice: Number(row.initial_price),
      anchorPrice: Number(row.anchor_price),
      baseAnchorPrice: Number(row.base_anchor_price),
      currentPrice: price,
      sharesHeld: Number(row.shares_held),
      totalShares: Number(row.float_shares),
      sharesAvailable: Math.max(0, Number(row.float_shares) - Number(row.shares_held)),
      performanceScore: base?.performanceScore ?? 0.5,
      priceHistory: history,
      buzz: base?.buzz ?? 50,
      played: base?.played ?? 0,
      wins: base?.wins ?? 0,
      draws: base?.draws ?? 0,
      losses: base?.losses ?? 0,
      goalsFor: base?.goalsFor ?? 0,
      goalsAgainst: base?.goalsAgainst ?? 0,
      points: base?.points ?? 0,
      fixtures: base?.fixtures ?? [],
      keyPlayers: base?.keyPlayers ?? [],
      valuationUsd: Number(row.valuation_usd),
      valuationSource: row.valuation_source,
      firstSeason: row.first_season,
      finalRank: row.final_rank,
      data: base?.data ?? {},
    };
  });
  const loadedClubIds = new Set(loadedClubs.map((club) => club.id));
  return [
    ...loadedClubs,
    ...MOCK_CLUBS.filter((club) => !loadedClubIds.has(club.id)),
  ];
}

export async function fetchLatestPrices(): Promise<LatestPriceRow[]> {
  const { data, error } = await getSupabaseClient()
    .from('latest_prices')
    .select('club_id,price,created_at');
  if (error) throw new Error(`latest_prices refresh: ${error.message}`);
  return (data ?? []) as LatestPriceRow[];
}

export function fetchMarketConfig(): Promise<MarketConfig> {
  if (!marketConfigPromise) {
    marketConfigPromise = loadMarketConfig().catch((error: unknown) => {
      marketConfigPromise = undefined;
      throw error;
    });
  }
  return marketConfigPromise;
}

async function loadMarketConfig(): Promise<MarketConfig> {
  const { data, error } = await getSupabaseClient()
    .from('market_config')
    .select('key,value');
  if (error) throw error;
  const values = new Map(
    ((data ?? []) as Array<{ key: string; value: number | string }>).map((row) => [row.key, Number(row.value)]),
  );
  const spread = values.get('spread');
  const supplyDepthValue = values.get('supply_depth_value');
  const impactCap = values.get('impact_cap');
  if (spread === undefined || !Number.isFinite(spread) || spread < 0) {
    throw new Error('Market spread configuration is invalid.');
  }
  if (supplyDepthValue === undefined || !Number.isFinite(supplyDepthValue) || supplyDepthValue <= 0) {
    throw new Error('Market supply depth configuration is invalid.');
  }
  if (impactCap === undefined || !Number.isFinite(impactCap) || impactCap < 0) {
    throw new Error('Market impact cap configuration is invalid.');
  }
  return { spread, supplyDepthValue, impactCap };
}

export async function fetchUserPortfolio(): Promise<{ portfolio: Portfolio; trades: TradeRecord[] }> {
  const supabase = getSupabaseClient();
  const [walletResult, holdingsResult, tradesResult] = await Promise.all([
    supabase.from('wallets').select('cash').maybeSingle(),
    supabase.from('holdings').select('club_id,qty,avg_cost'),
    supabase.from('trades').select('id,club_id,side,qty,price,total,created_at').order('created_at', { ascending: false }).limit(20),
  ]);
  if (walletResult.error) throw walletResult.error;
  if (holdingsResult.error) throw holdingsResult.error;
  if (tradesResult.error) throw tradesResult.error;
  if (!walletResult.data) throw new Error('Your wallet could not be found.');

  const holdings: Holding[] = (holdingsResult.data ?? []).map((row: { club_id: string; qty: number; avg_cost: number }) => ({
    kind: 'club',
    refId: row.club_id,
    shares: Number(row.qty),
    avgBuyPrice: Number(row.avg_cost),
  }));
  const trades: TradeRecord[] = (tradesResult.data ?? []).map((row: {
    id: number;
    club_id: string;
    side: 'buy' | 'sell';
    qty: number;
    price: number;
    total: number;
    created_at: string;
  }) => ({
    ...row,
    id: Number(row.id),
    qty: Number(row.qty),
    price: Number(row.price),
    total: Number(row.total),
  }));

  return {
    portfolio: { cash: Number(walletResult.data.cash), holdings },
    trades,
  };
}
