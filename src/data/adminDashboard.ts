import { getSupabaseClient } from '../lib/supabase';
import { mapSupabaseError } from './supabase';

export type AdminDashboardPeriod = '24h' | '7d' | '30d';

export interface AdminClubMetric {
  ticker: string;
  displayName: string;
  leagueCode: string;
  initialValuationUsd: number;
  currentPrice: number | null;
  marketCapFxd: number | null;
  sharesHeld: number;
  change24hPct: number | null;
  change7dPct: number | null;
  tradeCount: number;
  volumeFxd: number;
}

export interface AdminDashboardData {
  period: AdminDashboardPeriod;
  generatedAt: string;
  marketMovement: Array<{ bucketAt: string; averageChangePct: number }>;
  trades: {
    total: number;
    buys: number;
    sells: number;
    buyVolumeFxd: number;
    sellVolumeFxd: number;
    sharesTraded: number;
  };
  topClubs: Array<{ ticker: string; tradeCount: number; volumeFxd: number }>;
  priceOrders: Array<{ status: string; count: number }>;
  featureInterest: Array<{ featureKey: string; clickCount: number; updatedAt: string }>;
  accounts: { total: number; emailVerified: number };
  economy: {
    liquidFxd: number;
    investedFxd: number;
    totalFxd: number;
    turnoverFxd: number;
    turnoverPctOfSupply: number | null;
    spreadSinkEstimateFxd: number;
    medianNetWorthFxd: number | null;
    top1PctNetWorthFxd: number | null;
  };
  clubs: AdminClubMetric[];
  liquidityByLeague: Array<{
    leagueCode: string;
    tradeCount: number;
    volumeFxd: number;
    activeClubs: number;
    inactiveClubs: number;
  }>;
  risk: {
    spreadPct: number;
    spreadWiderThanConfiguredBaseline: boolean;
    impactCapPct: number;
    impactCapTrades24h: Array<{ ticker: string; tradeCount: number }>;
    sameDayReversalPairs: number;
  };
  growth: {
    activeTraders24h: number;
    activeTraders30d: number;
    repeatTraders7d: number;
    signupFunnel: {
      signups: number;
      watchlistAdded: number;
      firstBuy: number;
      firstSale: number;
    };
    averageClubsHeldPerHolder: number | null;
    watchlistToBuyPct: number | null;
  };
  controls: {
    activePauses: Array<{ scope: string; clubId: string | null; reason: string; pausedAt: string }>;
    recentActions: Array<{
      action: string;
      targetUserId: string | null;
      clubId: string | null;
      amount: number | null;
      reason: string;
      createdAt: string;
    }>;
  };
}

function objectValue(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`The server returned invalid ${label} data.`);
  }
  return value as Record<string, unknown>;
}

function arrayValue(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`The server returned invalid ${label} data.`);
  return value;
}

function numberValue(value: unknown, label: string): number {
  if (
    typeof value !== 'number'
    && (typeof value !== 'string' || value.trim() === '')
  ) {
    throw new Error(`The server returned an invalid ${label}.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`The server returned an invalid ${label}.`);
  return parsed;
}

function nullableNumberValue(value: unknown, label: string): number | null {
  return value === null ? null : numberValue(value, label);
}

function stringValue(value: unknown, label: string): string {
  if (typeof value !== 'string') throw new Error(`The server returned an invalid ${label}.`);
  return value;
}

function nullableStringValue(value: unknown, label: string): string | null {
  return value === null ? null : stringValue(value, label);
}

function booleanValue(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`The server returned an invalid ${label}.`);
  return value;
}

export async function fetchAdminDashboard(period: AdminDashboardPeriod): Promise<AdminDashboardData> {
  let data: unknown;
  try {
    const result = await getSupabaseClient().rpc('admin_dashboard', { p_period: period });
    const { error } = result;
    if (error) throw error;
    data = result.data;
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to load the admin dashboard.'));
  }

  const result = objectValue(data, 'dashboard');
  const responsePeriod = stringValue(result.period, 'period');
  if (responsePeriod !== '24h' && responsePeriod !== '7d' && responsePeriod !== '30d') {
    throw new Error('The server returned an unsupported dashboard period.');
  }
  const tradeData = objectValue(result.trades, 'trade summary');
  const accountData = objectValue(result.accounts, 'account summary');
  const economyData = objectValue(result.economy, 'economy summary');
  const riskData = objectValue(result.risk, 'risk summary');
  const growthData = objectValue(result.growth, 'growth summary');
  const signupFunnelData = objectValue(growthData.signup_funnel, 'signup funnel');
  const controlsData = objectValue(result.controls, 'controls summary');

  return {
    period: responsePeriod,
    generatedAt: stringValue(result.generated_at, 'generation time'),
    marketMovement: arrayValue(result.market_movement, 'market movement').map((item) => {
      const row = objectValue(item, 'market movement point');
      return {
        bucketAt: stringValue(row.bucket_at, 'market movement time'),
        averageChangePct: numberValue(row.average_change_pct, 'market movement value'),
      };
    }),
    trades: {
      total: numberValue(tradeData.total, 'trade count'),
      buys: numberValue(tradeData.buys, 'buy count'),
      sells: numberValue(tradeData.sells, 'sell count'),
      buyVolumeFxd: numberValue(tradeData.buy_volume_fxd, 'buy volume'),
      sellVolumeFxd: numberValue(tradeData.sell_volume_fxd, 'sell volume'),
      sharesTraded: numberValue(tradeData.shares_traded, 'shares traded'),
    },
    topClubs: arrayValue(result.top_clubs, 'top clubs').map((item) => {
      const row = objectValue(item, 'club activity');
      return {
        ticker: stringValue(row.ticker, 'club ticker'),
        tradeCount: numberValue(row.trade_count, 'club trade count'),
        volumeFxd: numberValue(row.volume_fxd, 'club trading volume'),
      };
    }),
    priceOrders: arrayValue(result.price_orders, 'price orders').map((item) => {
      const row = objectValue(item, 'price order');
      return {
        status: stringValue(row.status, 'price order status'),
        count: numberValue(row.count, 'price order count'),
      };
    }),
    featureInterest: arrayValue(result.feature_interest, 'feature interest').map((item) => {
      const row = objectValue(item, 'feature interest');
      return {
        featureKey: stringValue(row.feature_key, 'feature key'),
        clickCount: numberValue(row.click_count, 'feature interest count'),
        updatedAt: stringValue(row.updated_at, 'feature interest update time'),
      };
    }),
    accounts: {
      total: numberValue(accountData.total, 'account count'),
      emailVerified: numberValue(accountData.email_verified, 'verified account count'),
    },
    economy: {
      liquidFxd: numberValue(economyData.liquid_fxd, 'liquid FXD'),
      investedFxd: numberValue(economyData.invested_fxd, 'invested FXD'),
      totalFxd: numberValue(economyData.total_fxd, 'total FXD'),
      turnoverFxd: numberValue(economyData.turnover_fxd, 'FXD turnover'),
      turnoverPctOfSupply: nullableNumberValue(economyData.turnover_pct_of_supply, 'turnover percentage'),
      spreadSinkEstimateFxd: numberValue(economyData.spread_sink_estimate_fxd, 'spread sink estimate'),
      medianNetWorthFxd: nullableNumberValue(economyData.median_net_worth_fxd, 'median net worth'),
      top1PctNetWorthFxd: nullableNumberValue(economyData.top_1pct_net_worth_fxd, 'top 1% net worth'),
    },
    clubs: arrayValue(result.clubs, 'club market data').map((item) => {
      const row = objectValue(item, 'club market data');
      return {
        ticker: stringValue(row.ticker, 'club ticker'),
        displayName: stringValue(row.display_name, 'club place label'),
        leagueCode: stringValue(row.league_code, 'league code'),
        initialValuationUsd: numberValue(row.initial_valuation_usd, 'initial valuation'),
        currentPrice: nullableNumberValue(row.current_price, 'current price'),
        marketCapFxd: nullableNumberValue(row.market_cap_fxd, 'market capitalization'),
        sharesHeld: numberValue(row.shares_held, 'shares held'),
        change24hPct: nullableNumberValue(row.change_24h_pct, '24-hour price change'),
        change7dPct: nullableNumberValue(row.change_7d_pct, '7-day price change'),
        tradeCount: numberValue(row.trade_count, 'club trade count'),
        volumeFxd: numberValue(row.volume_fxd, 'club trading volume'),
      };
    }),
    liquidityByLeague: arrayValue(result.liquidity_by_league, 'league liquidity').map((item) => {
      const row = objectValue(item, 'league liquidity');
      return {
        leagueCode: stringValue(row.league_code, 'league code'),
        tradeCount: numberValue(row.trade_count, 'league trade count'),
        volumeFxd: numberValue(row.volume_fxd, 'league volume'),
        activeClubs: numberValue(row.active_clubs, 'active club count'),
        inactiveClubs: numberValue(row.inactive_clubs, 'inactive club count'),
      };
    }),
    risk: {
      spreadPct: numberValue(riskData.spread_pct, 'current spread'),
      spreadWiderThanConfiguredBaseline: booleanValue(
        riskData.spread_wider_than_configured_baseline,
        'spread alert status',
      ),
      impactCapPct: numberValue(riskData.impact_cap_pct, 'price impact cap'),
      impactCapTrades24h: arrayValue(riskData.impact_cap_trades_24h, 'impact cap alerts').map((item) => {
        const row = objectValue(item, 'impact cap alert');
        return {
          ticker: stringValue(row.ticker, 'alert ticker'),
          tradeCount: numberValue(row.trade_count, 'impact cap trade count'),
        };
      }),
      sameDayReversalPairs: numberValue(riskData.same_day_reversal_pairs, 'same-day reversal pairs'),
    },
    growth: {
      activeTraders24h: numberValue(growthData.active_traders_24h, 'active traders in 24 hours'),
      activeTraders30d: numberValue(growthData.active_traders_30d, 'active traders in 30 days'),
      repeatTraders7d: numberValue(growthData.repeat_traders_7d, 'repeat traders in 7 days'),
      signupFunnel: {
        signups: numberValue(signupFunnelData.signups, 'signup count'),
        watchlistAdded: numberValue(signupFunnelData.watchlist_added, 'watchlist count'),
        firstBuy: numberValue(signupFunnelData.first_buy, 'first purchase count'),
        firstSale: numberValue(signupFunnelData.first_sale, 'first sale count'),
      },
      averageClubsHeldPerHolder: nullableNumberValue(
        growthData.average_clubs_held_per_holder,
        'average clubs held',
      ),
      watchlistToBuyPct: nullableNumberValue(growthData.watchlist_to_buy_pct, 'watchlist conversion'),
    },
    controls: {
      activePauses: arrayValue(controlsData.active_pauses, 'active pauses').map((item) => {
        const row = objectValue(item, 'active pause');
        return {
          scope: stringValue(row.scope, 'pause scope'),
          clubId: nullableStringValue(row.club_id, 'paused ticker'),
          reason: stringValue(row.reason, 'pause reason'),
          pausedAt: stringValue(row.paused_at, 'pause time'),
        };
      }),
      recentActions: arrayValue(controlsData.recent_actions, 'recent admin actions').map((item) => {
        const row = objectValue(item, 'admin action');
        return {
          action: stringValue(row.action, 'admin action type'),
          targetUserId: nullableStringValue(row.target_user_id, 'target account id'),
          clubId: nullableStringValue(row.club_id, 'action ticker'),
          amount: nullableNumberValue(row.amount, 'action amount'),
          reason: stringValue(row.reason, 'action reason'),
          createdAt: stringValue(row.created_at, 'action time'),
        };
      }),
    },
  };
}

async function callAdminAction(
  name: string,
  args: Record<string, string | number | boolean | null>,
): Promise<void> {
  try {
    const { data, error } = await getSupabaseClient().rpc(name, args);
    if (error) throw error;
    objectValue(data, 'admin action');
  } catch (error) {
    throw new Error(mapSupabaseError(error, 'Unable to complete the admin action.'));
  }
}

export function setMarketPause(clubId: string | null, paused: boolean, reason: string): Promise<void> {
  return callAdminAction('admin_set_market_pause', {
    p_club: clubId,
    p_paused: paused,
    p_reason: reason,
  });
}

export function adjustWalletBalance(userId: string, amount: number, reason: string): Promise<void> {
  return callAdminAction('admin_adjust_wallet', {
    p_user_id: userId,
    p_amount: amount,
    p_reason: reason,
  });
}
