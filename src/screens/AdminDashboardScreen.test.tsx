import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminDashboardScreen } from './AdminDashboardScreen';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  fetchAdminDashboard: vi.fn(),
  setMarketPause: vi.fn(),
  adjustWalletBalance: vi.fn(),
  useAuth: vi.fn(),
}));

vi.mock('../state/AppContext', () => ({ useApp: () => ({ navigate: mocks.navigate }) }));
vi.mock('../state/AuthContext', () => ({ useAuth: mocks.useAuth }));
vi.mock('../data/adminDashboard', () => ({
  fetchAdminDashboard: mocks.fetchAdminDashboard,
  setMarketPause: mocks.setMarketPause,
  adjustWalletBalance: mocks.adjustWalletBalance,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('admin dashboard screen', () => {
  it('does not request dashboard data for a non-admin account', () => {
    mocks.useAuth.mockReturnValue({
      user: { app_metadata: {} },
      loading: false,
    });

    render(<AdminDashboardScreen />);

    expect(screen.getByText('Admin access required')).toBeTruthy();
    expect(mocks.fetchAdminDashboard).not.toHaveBeenCalled();
  });

  it('shows aggregate metrics and loads the selected period for admins', async () => {
    mocks.useAuth.mockReturnValue({
      user: { app_metadata: { role: 'admin' } },
      loading: false,
    });
    mocks.fetchAdminDashboard.mockResolvedValue({
      period: '7d',
      generatedAt: '2026-12-10T12:00:00Z',
      marketMovement: [
        { bucketAt: '2026-12-09T00:00:00Z', averageChangePct: -1.5 },
        { bucketAt: '2026-12-09T06:00:00Z', averageChangePct: 2.25 },
      ],
      trades: { total: 14, buys: 9, sells: 5, buyVolumeFxd: 1200, sellVolumeFxd: 850, sharesTraded: 130 },
      topClubs: [{ ticker: 'KC', tradeCount: 6, volumeFxd: 700 }],
      priceOrders: [{ status: 'open', count: 2 }],
      featureInterest: [{ featureKey: 'whale_tracker', clickCount: 4, updatedAt: '2026-12-10T12:00:00Z' }],
      accounts: { total: 25, emailVerified: 20 },
      economy: {
        liquidFxd: 10000,
        investedFxd: 5000,
        totalFxd: 15000,
        turnoverFxd: 2050,
        turnoverPctOfSupply: 13.67,
        spreadSinkEstimateFxd: 2.05,
        medianNetWorthFxd: 10000,
        top1PctNetWorthFxd: 20000,
      },
      clubs: [{
        ticker: 'KC',
        displayName: 'Kansas City',
        leagueCode: 'NWSL',
        initialValuationUsd: 325000000,
        currentPrice: 32.5,
        marketCapFxd: 325000000,
        sharesHeld: 100,
        change24hPct: 1.2,
        change7dPct: -2.4,
        tradeCount: 6,
        volumeFxd: 700,
      }],
      liquidityByLeague: [{
        leagueCode: 'NWSL',
        tradeCount: 6,
        volumeFxd: 700,
        activeClubs: 1,
        inactiveClubs: 15,
      }],
      risk: {
        spreadPct: 0.2,
        spreadWiderThanConfiguredBaseline: false,
        impactCapPct: 5,
        impactCapTrades24h: [],
        sameDayReversalPairs: 0,
      },
      growth: {
        activeTraders24h: 2,
        activeTraders30d: 10,
        repeatTraders7d: 1,
        signupFunnel: { signups: 3, watchlistAdded: 2, firstBuy: 1, firstSale: 0 },
        averageClubsHeldPerHolder: 1.5,
        watchlistToBuyPct: 50,
      },
      controls: { activePauses: [], recentActions: [] },
    });

    render(<AdminDashboardScreen />);

    expect(await screen.findByText('14')).toBeTruthy();
    expect(screen.getAllByText('KC').length).toBeGreaterThan(0);
    expect(screen.getByText('whale tracker')).toBeTruthy();
    expect(screen.getByText('Virtual economy')).toBeTruthy();
    expect(screen.getByText(/device\/IP signals: n\/a/)).toBeTruthy();
    expect(screen.getByRole('img', { name: /average market percentage movement/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: '24h' }));
    expect(mocks.fetchAdminDashboard).toHaveBeenLastCalledWith('24h');
  });
});
