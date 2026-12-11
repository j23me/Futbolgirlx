import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_CLUBS_BY_ID } from '../data/mockData';
import { AppProvider, useApp } from './AppContext';
import { AuthProvider, useAuth } from './AuthContext';
import { TradeSheet } from '../screens/TradeSheet';
import { CompareScreen } from '../screens/CompareScreen';
import { AuthScreen } from '../screens/AuthScreen';
import { ChooseLeagueScreen } from '../screens/ChooseLeagueScreen';
import { LandingScreen } from '../screens/LandingScreen';
import type { TradeResult } from '../types';

const supabaseMock = vi.hoisted(() => {
  const rows: Record<string, unknown[]> = {
    clubs: [{
      id: 'LA',
      league_id: 'NWSL',
      display_name: 'Los Angeles',
      city: 'Los Angeles CA',
      capacity: 22000,
      founded: 2020,
      first_season: 2022,
      valuation_usd: 340000000,
      valuation_source: 'Forbes 2026',
      float_shares: 10000000,
      shares_held: 2500,
      base_anchor_price: 34.952,
      initial_price: 34,
      anchor_price: 34.952,
      final_rank: 5,
      data: {},
    }, {
      id: 'CHEL',
      league_id: 'WSL',
      display_name: 'London (Fulham)',
      city: 'London (Fulham)',
      stadium: 'Stamford Bridge',
      capacity: 40044,
      founded: null,
      first_season: null,
      valuation_usd: 500000000,
      valuation_source: 'Futfex valuation',
      float_shares: 10000000,
      shares_held: 0,
      base_anchor_price: 53,
      initial_price: 50,
      anchor_price: 53,
      final_rank: 1,
      data: {
        played: 11,
        points: 27,
        wins: 8,
        draws: 3,
        losses: 0,
        goalDifference: 24,
        stadiumStatus: 'owned',
        stadiumOwner: 'Chelsea Pitch Owners / BlueCo',
      },
    }, {
      id: 'TORI',
      league_id: 'SERIEA',
      display_name: 'n/a',
      city: 'n/a',
      stadium: null,
      capacity: null,
      founded: null,
      first_season: null,
      valuation_usd: 110000000,
      valuation_source: 'Futfex valuation',
      float_shares: 10000000,
      shares_held: 0,
      base_anchor_price: 11,
      initial_price: 11,
      anchor_price: 11,
      final_rank: null,
      data: {},
    }, {
      id: 'MUNI',
      league_id: 'BUND',
      display_name: 'n/a',
      city: 'n/a',
      stadium: null,
      capacity: null,
      founded: null,
      first_season: null,
      valuation_usd: 220000000,
      valuation_source: 'Futfex valuation',
      float_shares: 10000000,
      shares_held: 0,
      base_anchor_price: 22,
      initial_price: 22,
      anchor_price: 22,
      final_rank: null,
      data: {},
    }],
    latest_prices: [
      { club_id: 'LA', price: 34, created_at: '2026-11-29T08:00:00Z' },
      { club_id: 'CHEL', price: 53, created_at: '2026-11-29T08:00:00Z' },
      { club_id: 'TORI', price: 11, created_at: '2026-11-29T08:00:00Z' },
      { club_id: 'MUNI', price: 22, created_at: '2026-11-29T08:00:00Z' },
    ],
    market_config: [
      { key: 'spread', value: 0.002 },
      { key: 'supply_depth_value', value: 100000 },
      { key: 'impact_cap', value: 0.05 },
    ],
    wallets: [{ cash: 10000 }],
    holdings: [],
    trades: [],
    profiles: [{ display_name: 'Test Trader' }],
  };
  const tableErrors: Record<string, { message: string } | null> = {};
  let rpcResult: { data: unknown; error: { message: string } | null } = { data: null, error: null };
  let realtimeHandler: ((payload: { new: { club_id: string; price: number; created_at: string } }) => void) | null = null;
  const selectedFields: string[] = [];
  const rpc = vi.fn(async () => rpcResult);
  const signInWithOAuth = vi.fn(async () => ({ data: { provider: 'github', url: null }, error: null }));
  const signUp = vi.fn(async () => ({ data: { session: null }, error: null }));
  const resend = vi.fn(async () => ({ data: {}, error: null }));
  const resetPasswordForEmail = vi.fn(async () => ({ data: {}, error: null }));
  const updateUser = vi.fn(async () => ({ data: { user: null }, error: null }));
  let authSession: { user: { id: string; email: string } } | null = null;
  let authStateChangeHandler: ((event: AuthChangeEvent, session: Session | null) => void) | null = null;

  function query(table: string) {
    const data = rows[table] ?? [];
    const error = tableErrors[table] ?? null;
    const result = { data, error };
    const queryBuilder = {
      select: (columns: string) => {
        selectedFields.push(columns);
        return queryBuilder;
      },
      insert: () => queryBuilder,
      delete: () => queryBuilder,
      eq: () => queryBuilder,
      order: () => queryBuilder,
      limit: () => queryBuilder,
      range: () => queryBuilder,
      maybeSingle: async () => ({ data: data[0] ?? null, error }),
      single: async () => ({ data: data[0] ?? null, error }),
      then: (resolve: (value: typeof result) => unknown, reject?: (reason: unknown) => unknown) => Promise.resolve(result).then(resolve, reject),
    };
    return queryBuilder;
  }

  const channel = {
    on: (_event: string, _filter: unknown, handler: typeof realtimeHandler) => {
      realtimeHandler = handler;
      return channel;
    },
    subscribe: (callback?: (status: string) => void) => {
      callback?.('SUBSCRIBED');
      return channel;
    },
  };

  return {
    selectedFields,
    signInWithOAuth,
    signUp,
    resend,
    resetPasswordForEmail,
    updateUser,
    client: {
      from: (table: string) => query(table),
      rpc,
      channel: () => channel,
      removeChannel: async () => 'ok',
      auth: {
        signUp,
        resend,
        signInWithOAuth,
        resetPasswordForEmail,
        updateUser,
        onAuthStateChange: (callback: (event: AuthChangeEvent, session: Session | null) => void) => {
          authStateChangeHandler = callback;
          return { data: { subscription: { unsubscribe: () => { authStateChangeHandler = null; } } } };
        },
        getSession: async () => ({ data: { session: authSession }, error: null }),
      },
    },
    setRpcResult: (data: unknown, error: { message: string } | null = null) => { rpcResult = { data, error }; },
    setTableError: (table: string, error: { message: string } | null) => { tableErrors[table] = error; },
    setAuthSession: (session: typeof authSession) => { authSession = session; },
    emitAuthEvent: (event: AuthChangeEvent, session: Session | null) => authStateChangeHandler?.(event, session),
    emitTick: (tick: { club_id: string; price: number; created_at: string }) => realtimeHandler?.({ new: tick }),
    reset: () => {
      rpcResult = { data: null, error: null };
      realtimeHandler = null;
      authSession = null;
      authStateChangeHandler = null;
      Object.keys(tableErrors).forEach((table) => delete tableErrors[table]);
      selectedFields.length = 0;
      rpc.mockClear();
      signInWithOAuth.mockClear();
      signUp.mockClear();
      resend.mockClear();
      resetPasswordForEmail.mockClear();
      updateUser.mockClear();
    },
  };
});

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => supabaseMock.client,
}));

function renderApp(children?: ReactNode) {
  let app!: ReturnType<typeof useApp>;
  let authUser: ReturnType<typeof useAuth>['user'];
  function Capture() {
    app = useApp();
    authUser = useAuth().user;
    return null;
  }
  const view = render(<AuthProvider><AppProvider><Capture />{children}</AppProvider></AuthProvider>);
  return { app: () => app, authUser: () => authUser, ...view };
}

describe('Supabase integration', () => {
  afterEach(cleanup);

  beforeEach(() => {
    supabaseMock.reset();
    localStorage.clear();
  });

  it('maps hosted Serie A and Bundesliga league IDs to app league IDs', async () => {
    const { app } = renderApp();

    await waitFor(() => {
      expect(app().getClub('TORI')?.leagueId).toBe('serie-a-fem');
      expect(app().getClub('MUNI')?.leagueId).toBe('bundesliga-frauen');
    });

    expect(app().getClub('TORI')?.id).toBe('TORI');
    expect(app().getClub('MUNI')?.id).toBe('MUNI');
  });

  it('shows Serie A and Bundesliga in league selection after Supabase clubs load', async () => {
    renderApp(<ChooseLeagueScreen />);

    expect(await screen.findByText('SERIE A F')).toBeTruthy();
    expect(await screen.findByText('BUNDESLIGA F')).toBeTruthy();
  });

  it('shows market data errors to guest users on the landing screen', async () => {
    supabaseMock.setTableError('clubs', { message: 'Public club query failed.' });
    renderApp(<LandingScreen />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('clubs: Public club query failed.');
  });

  it('executes a successful buy through the server and uses its returned values', async () => {
    supabaseMock.setRpcResult({
      trade_id: 42,
      price: 34.017,
      total: 68.034,
      cash: 9931.966,
      new_market_price: 34.1,
    });

    const { app } = renderApp();
    await waitFor(() => {
      expect(app().marketSpread).toBe(0.002);
      expect(app().marketSupplyDepthValue).toBe(100000);
      expect(app().marketImpactCap).toBe(0.05);
    });

    let result!: TradeResult;
    await act(async () => {
      result = await app().executeSupabaseTrade('buy', 'LA', 2);
    });

    expect(supabaseMock.client.rpc).toHaveBeenCalledWith('execute_trade', {
      p_club: 'LA',
      p_side: 'buy',
      p_qty: 2,
    });
    expect(result).toMatchObject({ ok: true, price: 34.017, total: 68.034, newCash: 9931.966, newPrice: 34.1 });
    expect(app().portfolio.cash).toBe(9931.966);
    expect(app().portfolio.holdings).toContainEqual({ kind: 'club', refId: 'LA', shares: 2, avgBuyPrice: 34.017 });
  });

  it('confirms when a club is successfully added to the watchlist', async () => {
    supabaseMock.setAuthSession({
      user: { id: 'test-user', email: 'trader@example.test' },
    });
    const rendered = renderApp();
    await waitFor(() => expect(rendered.authUser()?.id).toBe('test-user'));

    await act(async () => {
      await rendered.app().toggleWatchlist('LA');
    });

    expect(rendered.app().watchlistIds).toContain('LA');
    expect(rendered.app().toasts).toContainEqual(expect.objectContaining({
      title: 'Added to watchlist',
      body: 'LA',
      tone: 'success',
    }));
  });

  it('executes a trade request for a club in another league', async () => {
    supabaseMock.setRpcResult({
      trade_id: 43,
      price: 53.0265,
      total: 53.0265,
      cash: 9946.9735,
      new_market_price: 53.1,
    });
    const { app } = renderApp();
    await waitFor(() => expect(app().getClub('CHEL')).toBeTruthy());

    await act(async () => {
      await app().executeSupabaseTrade('buy', 'CHEL', 1);
    });

    expect(supabaseMock.client.rpc).toHaveBeenCalledWith('execute_trade', {
      p_club: 'CHEL',
      p_side: 'buy',
      p_qty: 1,
    });
  });

  it('replaces the sign-up form with email verification instructions', async () => {
    renderApp(<AuthScreen />);
    fireEvent.click(await screen.findByRole('button', { name: 'New here? Create an account' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new-trader@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('new-trader@example.test');
    expect(screen.getByRole('status').textContent).not.toContain('We sent');
    expect(screen.queryByLabelText('Email')).toBeNull();
    expect(screen.queryByLabelText('Password')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Resend verification email' }));
    await waitFor(() => {
      expect(supabaseMock.resend).toHaveBeenCalledWith({
        type: 'signup',
        email: 'new-trader@example.test',
      });
    });
    expect(await screen.findByText(/A new verification email was requested/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Return to sign in' })).toBeTruthy();
    expect(supabaseMock.signUp).toHaveBeenCalledWith({
      email: 'new-trader@example.test',
      password: 'secure-password',
    });
  });

  it('requests a password reset email from the sign-in screen', async () => {
    renderApp(<AuthScreen />);
    fireEvent.click(await screen.findByRole('button', { name: 'Forgot password?' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'trader@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect((await screen.findByRole('status')).textContent).toContain('If an account exists');
    expect(supabaseMock.resetPasswordForEmail).toHaveBeenCalledWith('trader@example.test', {
      redirectTo: window.location.origin,
    });
  });

  it('updates the password after a recovery link opens the app', async () => {
    const { app } = renderApp(<AuthScreen />);
    await screen.findByRole('button', { name: 'Forgot password?' });
    const recoverySession: Session = {
      access_token: 'recovery-access-token',
      token_type: 'bearer',
      expires_in: 3600,
      refresh_token: 'recovery-refresh-token',
      user: {
        id: 'recovery-user',
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: {},
        aud: 'authenticated',
        created_at: '2026-12-11T00:00:00.000Z',
        email: 'trader@example.test',
      },
    };
    act(() => supabaseMock.emitAuthEvent('PASSWORD_RECOVERY', recoverySession));

    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeTruthy();
    await waitFor(() => expect(app().screen).toBe('auth'));
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'strong-new-password' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'different-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Passwords do not match.');
    expect(supabaseMock.updateUser).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: 'strong-new-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));
    expect(await screen.findByRole('heading', { name: 'Password updated' })).toBeTruthy();
    expect(supabaseMock.updateUser).toHaveBeenCalledWith({ password: 'strong-new-password' });
  });

  it('maps every expected database trade error to a clear message', async () => {
    const { app } = renderApp();
    const cases = [
      ['insufficient cash', 'Not enough cash for this order.'],
      ['insufficient available cash', 'Some virtual currency is reserved for your open price orders. Cancel an order or reduce its size and try again.'],
      ['shares are reserved for open price orders', 'Shares are reserved by your open price orders. Cancel an order or reduce its size and try again.'],
      ['you do not own that many shares', 'You do not own that many shares.'],
      ['order exceeds the maximum size', 'Order exceeds the maximum size.'],
      ['not authenticated', 'Please sign in to trade.'],
      ['email not verified', 'Confirm your email address before trading.'],
    ];

    for (const [databaseError, message] of cases) {
      supabaseMock.setRpcResult(null, { message: databaseError });
      let result!: TradeResult;
      await act(async () => {
        result = await app().executeSupabaseTrade('sell', 'LA', 1);
      });
      expect(result).toMatchObject({ ok: false, message });
    }
  });

  it('rejects fractional quantities without calling the trading function', async () => {
    const { app } = renderApp();
    let result!: TradeResult;
    await act(async () => {
      result = await app().executeSupabaseTrade('buy', 'LA', 1.5);
    });
    expect(result).toMatchObject({ ok: false, message: 'Enter a whole number of shares greater than zero.' });
    expect(supabaseMock.client.rpc).not.toHaveBeenCalled();
  });

  it('blocks logged-out users from trading in the trade sheet', async () => {
    const { app } = renderApp(
      <TradeSheet open side="buy" entity={MOCK_CLUBS_BY_ID.LA} onClose={() => {}} />,
    );
    await waitFor(() => expect(app().marketSpread).toBe(0.002));
    fireEvent.click(screen.getByRole('button', { name: 'Sign in to trade' }));
    expect(supabaseMock.client.rpc).not.toHaveBeenCalled();
  });

  it('offers clubs from other leagues in the comparison picker', async () => {
    renderApp(<CompareScreen />);
    fireEvent.click(screen.getByRole('button', { name: /^Choose club B:/ }));
    fireEvent.click(screen.getByRole('button', { name: 'CHEL badge CHEL' }));
    expect(screen.getByRole('button', { name: 'Choose club B: CHEL' })).toBeTruthy();
  });

  it('starts GitHub OAuth from the account screen', async () => {
    renderApp(<AuthScreen />);
    fireEvent.click(await screen.findByRole('button', { name: 'Continue with GitHub' }));
    await waitFor(() => {
      expect(supabaseMock.signInWithOAuth).toHaveBeenCalledWith({
        provider: 'github',
        options: { redirectTo: window.location.origin },
      });
    });
  });

  it('applies Realtime price ticks and never selects or renders the club name', async () => {
    const { app, container } = renderApp();
    await waitFor(() => expect(supabaseMock.selectedFields).toContain(
      'id,league_id,display_name,city,stadium,capacity,founded,first_season,valuation_usd,valuation_source,float_shares,shares_held,base_anchor_price,initial_price,anchor_price,final_rank',
    ));
    expect(app().getClub('LA')?.currentPrice).toBe(34);
    expect(app().getClub('LA')?.sharesHeld).toBe(2500);
    expect(app().getClub('LA')?.totalShares).toBe(10_000_000);
    expect(app().getClub('LA')?.sharesAvailable).toBe(9_997_500);
    expect(app().getClub('LA')?.valuationSource).toBe('Forbes 2026');
    expect(supabaseMock.selectedFields.some((columns) => /(?:^|,)\s*name\s*(?:,|$)/.test(columns))).toBe(false);
    expect(supabaseMock.selectedFields.some((columns) => /(?:^|,)\s*data\s*(?:,|$)/.test(columns))).toBe(false);
    expect(container.textContent).not.toContain('Angel City FC');
    expect(app().getClub('CHEL')).toMatchObject({
      leagueId: 'wsl',
      displayName: 'London (Fulham)',
      stadium: 'Stamford Bridge',
      points: 27,
      wins: 8,
      draws: 3,
      played: 11,
      totalShares: 10_000_000,
      sharesAvailable: 10_000_000,
      valuationUsd: 500000000,
      initialPrice: 50,
      currentPrice: 53,
    });

    await act(async () => {
      supabaseMock.emitTick({
        club_id: 'LA',
        price: 35.25,
        created_at: '2026-11-29T08:30:00Z',
      });
    });
    expect(app().getClub('LA')?.currentPrice).toBe(35.25);

    await act(async () => {
      supabaseMock.emitTick({
        club_id: 'LA',
        price: 34.01,
        created_at: '2026-11-29T08:29:00Z',
      });
    });
    expect(app().getClub('LA')?.currentPrice).toBe(35.25);
  });
});
