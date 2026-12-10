import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.hoisted(() => vi.fn());

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => ({ rpc }),
}));

import {
  adjustWalletBalance,
  fetchAdminDashboard,
  setMarketPause,
} from './adminDashboard';

const dashboardResponse = {
  period: '7d',
  generated_at: '2026-12-10T12:00:00Z',
  market_movement: [{ bucket_at: '2026-12-10T06:00:00Z', average_change_pct: 1.25 }],
  trades: { total: 3, buys: 2, sells: 1, buy_volume_fxd: 50, sell_volume_fxd: 20, shares_traded: 7 },
  top_clubs: [{ ticker: 'KC', trade_count: 3, volume_fxd: 70 }],
  price_orders: [{ status: 'open', count: 1 }],
  feature_interest: [{ feature_key: 'whale_tracker', click_count: 4, updated_at: '2026-12-10T11:00:00Z' }],
  accounts: { total: 10, email_verified: 8 },
  economy: {
    liquid_fxd: 1000,
    invested_fxd: 500,
    total_fxd: 1500,
    turnover_fxd: 100,
    turnover_pct_of_supply: 6.6667,
    spread_sink_estimate_fxd: 0.1,
    median_net_worth_fxd: 100,
    top_1pct_net_worth_fxd: 1000,
  },
  clubs: [{
    ticker: 'KC',
    display_name: 'Kansas City',
    league_code: 'NWSL',
    initial_valuation_usd: 325000000,
    current_price: 32.5,
    market_cap_fxd: 325000000,
    shares_held: 5,
    change_24h_pct: null,
    change_7d_pct: 1.1,
    trade_count: 3,
    volume_fxd: 70,
  }],
  liquidity_by_league: [{
    league_code: 'NWSL',
    trade_count: 3,
    volume_fxd: 70,
    active_clubs: 1,
    inactive_clubs: 15,
  }],
  risk: {
    spread_pct: 0.2,
    spread_wider_than_configured_baseline: false,
    impact_cap_pct: 5,
    impact_cap_trades_24h: [{ ticker: 'KC', trade_count: 1 }],
    same_day_reversal_pairs: 1,
  },
  growth: {
    active_traders_24h: 2,
    active_traders_30d: 4,
    repeat_traders_7d: 1,
    signup_funnel: { signups: 3, watchlist_added: 2, first_buy: 1, first_sale: 0 },
    average_clubs_held_per_holder: 2,
    watchlist_to_buy_pct: 50,
  },
  controls: {
    active_pauses: [{
      scope: 'KC',
      club_id: 'KC',
      reason: 'reviewing pricing',
      paused_at: '2026-12-10T11:00:00Z',
    }],
    recent_actions: [{
      action: 'club_pause',
      target_user_id: null,
      club_id: 'KC',
      amount: null,
      reason: 'reviewing pricing',
      created_at: '2026-12-10T11:00:00Z',
    }],
  },
};

describe('admin dashboard data', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fetches and maps aggregate market, economy, growth, risk, and control data', async () => {
    rpc.mockResolvedValue({ data: dashboardResponse, error: null });

    await expect(fetchAdminDashboard('7d')).resolves.toMatchObject({
      period: '7d',
      marketMovement: [{ bucketAt: '2026-12-10T06:00:00Z', averageChangePct: 1.25 }],
      trades: { total: 3, buyVolumeFxd: 50 },
      topClubs: [{ ticker: 'KC', volumeFxd: 70 }],
      accounts: { total: 10, emailVerified: 8 },
      economy: { liquidFxd: 1000, turnoverPctOfSupply: 6.6667 },
      clubs: [{ ticker: 'KC', change24hPct: null, marketCapFxd: 325000000 }],
      risk: { spreadPct: 0.2, impactCapTrades24h: [{ ticker: 'KC', tradeCount: 1 }] },
      growth: { activeTraders24h: 2, signupFunnel: { signups: 3 } },
      controls: { activePauses: [{ scope: 'KC' }] },
    });
    expect(rpc).toHaveBeenCalledWith('admin_dashboard', { p_period: '7d' });
  });

  it('rejects malformed or unavailable numeric values instead of displaying them as zero', async () => {
    rpc.mockResolvedValue({
      data: {
        ...dashboardResponse,
        trades: { total: null, buys: 0, sells: 0, buy_volume_fxd: 0, sell_volume_fxd: 0, shares_traded: 0 },
      },
      error: null,
    });

    await expect(fetchAdminDashboard('7d')).rejects.toThrow('invalid trade count');
  });

  it('sends audited pause and wallet correction requests through server RPCs', async () => {
    rpc.mockResolvedValue({ data: { ok: true }, error: null });

    await setMarketPause('KC', true, 'pricing review');
    await adjustWalletBalance('user-id', -2.5, 'duplicate grant correction');

    expect(rpc).toHaveBeenNthCalledWith(1, 'admin_set_market_pause', {
      p_club: 'KC',
      p_paused: true,
      p_reason: 'pricing review',
    });
    expect(rpc).toHaveBeenNthCalledWith(2, 'admin_adjust_wallet', {
      p_user_id: 'user-id',
      p_amount: -2.5,
      p_reason: 'duplicate grant correction',
    });
  });
});
