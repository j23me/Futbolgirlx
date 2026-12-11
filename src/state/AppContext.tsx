// Global app state: navigation, portfolio (cash + holdings), live markets for
// clubs AND players, dark mode, toasts, and kind-aware trade execution.
//
// Holdings are generalized (Prompt 10): a Holding carries `kind` + `refId` so
// the same portfolio list and trade execution path serve clubs and players.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TRADING, PERSIST_STATE, MARKET, USE_SUPABASE } from '../config';
import type {
  Club, Holding, Player, Portfolio, Screen, Toast, Tradable,
  TradeRecord, TradeResult, TradeSide, TradableKind, UiMode,
} from '../types';
import { computePrice, costForShares, round2, sharesForAmount } from '../lib/pricing';
import { applyTradeImpact, askPrice, bidPrice, roundPrice, tickMarket } from '../lib/market';
import {
  MOCK_CLUBS, MOCK_CLUBS_BY_ID,
} from '../data/mockData';
import { addToWatchlist, fetchClubsWithLatestPrices, fetchLatestPrices, fetchMarketConfig, fetchUserPortfolio, listWatchlist, removeFromWatchlist } from '../data/supabase';
import { getSupabaseClient } from '../lib/supabase';
import { useAuth } from './AuthContext';

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return fallback;
}

interface AppState {
  // navigation
  screen: Screen;
  selectedLeagueId: string;
  selectedClubId: string | null;
  selectedPlayerId: string | null;
  navigate: (screen: Screen, opts?: { clubId?: string; leagueId?: string; playerId?: string }) => void;

  // onboarding
  onboarded: boolean;
  completeOnboarding: () => void;

  // theme
  dark: boolean;
  toggleDark: () => void;
  uiMode: UiMode;
  setUiMode: (mode: UiMode) => void;

  // markets — working copies so trades mutate available shares & price
  clubs: Club[];
  players: Player[];
  marketError: string | null;
  marketSpread: number | null;
  marketSupplyDepthValue: number | null;
  marketImpactCap: number | null;
  getClub: (id: string) => Club | undefined;
  getPlayer: (id: string) => Player | undefined;
  getTradable: (kind: TradableKind, id: string) => Tradable | undefined;

  // portfolio
  portfolio: Portfolio;
  cash: number;
  trades: TradeRecord[];
  portfolioLoading: boolean;
  portfolioError: string | null;
  refreshPortfolio: () => Promise<void>;

  // watchlist
  watchlistIds: string[];
  watchlistLoading: boolean;
  toggleWatchlist: (clubId: string) => Promise<boolean>;

  // trading (kind-aware)
  executeTrade: (side: TradeSide, kind: TradableKind, refId: string, amountDollars: number) => TradeResult;
  executeTradeByShares: (side: TradeSide, kind: TradableKind, refId: string, shares: number) => TradeResult;
  executeSupabaseTrade: (side: TradeSide, clubId: string, shares: number) => Promise<TradeResult>;

  // toasts
  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
}

const Ctx = createContext<AppState | null>(null);

const START_PORTFOLIO: Portfolio = { cash: TRADING.STARTING_CASH, holdings: [] };

const CLUB_TICKER_RENAMES: Record<string, string> = {
  AC: 'LA',
  GTH: 'NYNJ',
  AIK: 'SOL',
  BKH: 'HIS',
  BPK: 'BRO',
  DIF: 'DJU',
  FCR: 'ROS',
  HIF: 'HAM',
  IFE: 'BRS',
  IFKG: 'GOT',
  IFKN: 'NOR',
  KDF: 'KRI',
  MFF: 'MAL',
  PIF: 'PIT',
  CHE: 'CHEL',
  MCI: 'MANB',
  LCL: 'LCL',
  MUN: 'MANR',
  TOT: 'TOT',
  ARS: 'ARS',
  BHA: 'BRTN',
  AVL: 'AST',
  WHU: 'WHM',
  LIV: 'LIV',
  EVE: 'EVE',
  BIR: 'BIRM',
  CRY: 'CRYS',
  FUL: 'CHEL',
  HOL: 'ARS',
  BRD: 'MANB',
  LEI: 'MANR',
  LEY: 'TOT',
  SHL: 'LIV',
  WAL: 'EVE',
  DAG: 'WHM',
  CRW: 'BRTN',
  BOR: 'BIRM',
  SUT: 'CRYS',
  BRM: 'LCL',
  CHA: 'CHAR',
};

function renameClubReference(id: string): string {
  const ticker = CLUB_TICKER_RENAMES[id];
  if (ticker) return ticker;
  for (const [oldTicker, newTicker] of Object.entries(CLUB_TICKER_RENAMES)) {
    if (id.startsWith(`${oldTicker}-p`)) return `${newTicker}${id.slice(oldTicker.length)}`;
  }
  return id;
}

function loadPersistedClubs(): Club[] {
  const availableLeagueIds = new Set(MOCK_CLUBS.map((club) => club.leagueId));
  const cachedClubs = loadPersisted<Club[]>(STORAGE_KEYS.clubs, MOCK_CLUBS)
    .filter((club) => availableLeagueIds.has(club.leagueId))
    .map((club) => {
    const id = renameClubReference(club.id);
    const defaults = MOCK_CLUBS_BY_ID[id];
    const storedClub = defaults?.leagueId === 'damallsvenskan' ? defaults : club;
    return {
      ...storedClub,
      id,
      shortName: club.shortName === club.id ? renameClubReference(club.shortName) : club.shortName,
      abbr: club.abbr === club.id ? renameClubReference(club.abbr) : club.abbr,
      totalShares: defaults?.totalShares ?? club.totalShares,
      sharesAvailable: Math.max(0, (defaults?.totalShares ?? club.totalShares) - (club.sharesHeld ?? 0)),
      cityPopulation: club.cityPopulation ?? defaults?.cityPopulation,
      stadiumCityPopulation: club.stadiumCityPopulation ?? defaults?.stadiumCityPopulation,
      valuationUsd: defaults?.valuationUsd ?? club.valuationUsd,
      valuationSource: defaults?.valuationSource ?? club.valuationSource,
      keyPlayers: club.keyPlayers.map((player) => ({ ...player, id: renameClubReference(player.id) })),
    };
  });
  const cachedIds = new Set(cachedClubs.map((club) => club.id));
  return [...cachedClubs, ...MOCK_CLUBS.filter((club) => !cachedIds.has(club.id))];
}

function loadPersistedPlayers(): Player[] {
  return loadPersisted<Player[]>(STORAGE_KEYS.players, []).map((player) => ({
    ...player,
    id: renameClubReference(player.id),
    clubId: renameClubReference(player.clubId),
  }));
}

function loadPersisted<T>(key: string, fallback: T): T {
  if (!PERSIST_STATE) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}
function savePersisted<T>(key: string, val: T) {
  if (!PERSIST_STATE) return;
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* ignore */ }
}

const STORAGE_KEYS = {
  screen: 'fx2_screen',
  onboarded: 'fx2_onboarded',
  dark: 'fx2_dark',
  clubs: 'fx2_clubs',
  players: 'fx2_players',
  portfolio: 'fx2_portfolio',
} as const;

function loadUiMode(): UiMode {
  try {
    return localStorage.getItem('fx2_ui_mode') === 'advanced' ? 'advanced' : 'simple';
  } catch {
    return 'simple';
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading, passwordRecovery } = useAuth();
  const [screen, setScreen] = useState<Screen>(() => loadPersisted<Screen>(STORAGE_KEYS.screen, 'splash'));
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>('nwsl');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [onboarded, setOnboarded] = useState<boolean>(() => loadPersisted<boolean>(STORAGE_KEYS.onboarded, false));
  const [dark, setDark] = useState<boolean>(() => loadPersisted<boolean>(STORAGE_KEYS.dark, false));
  const [uiMode, setUiModeState] = useState<UiMode>(loadUiMode);
  const [clubs, setClubs] = useState<Club[]>(loadPersistedClubs);
  const [players, setPlayers] = useState<Player[]>(loadPersistedPlayers);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [marketSpread, setMarketSpread] = useState<number | null>(USE_SUPABASE ? null : MARKET.SPREAD);
  const [marketSupplyDepthValue, setMarketSupplyDepthValue] = useState<number | null>(USE_SUPABASE ? null : MARKET.SUPPLY_DEPTH_VALUE);
  const [marketImpactCap, setMarketImpactCap] = useState<number | null>(USE_SUPABASE ? null : MARKET.IMPACT_CAP);
  const [portfolio, setPortfolio] = useState<Portfolio>(() => {
    if (USE_SUPABASE) return START_PORTFOLIO;
    const stored = loadPersisted<Portfolio>(STORAGE_KEYS.portfolio, START_PORTFOLIO);
    return {
      ...stored,
      holdings: stored.holdings
        .filter((holding) => holding.kind === 'club')
        .map((holding) => ({ ...holding, refId: renameClubReference(holding.refId) })),
    };
  });
  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [portfolioLoading, setPortfolioLoading] = useState(USE_SUPABASE);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);
  const [watchlistIds, setWatchlistIds] = useState<string[]>([]);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => savePersisted(STORAGE_KEYS.screen, screen), [screen]);
  useEffect(() => {
    if (passwordRecovery) setScreen('auth');
  }, [passwordRecovery]);
  useEffect(() => savePersisted(STORAGE_KEYS.onboarded, onboarded), [onboarded]);
  useEffect(() => savePersisted(STORAGE_KEYS.dark, dark), [dark]);
  useEffect(() => {
    try {
      localStorage.setItem('fx2_ui_mode', uiMode);
    } catch {
      // The selected mode still works for this session without storage.
    }
  }, [uiMode]);
  useEffect(() => savePersisted(STORAGE_KEYS.clubs, clubs), [clubs]);
  useEffect(() => savePersisted(STORAGE_KEYS.players, players), [players]);
  useEffect(() => {
    if (USE_SUPABASE) {
      localStorage.removeItem(STORAGE_KEYS.portfolio);
      return;
    }
    savePersisted(STORAGE_KEYS.portfolio, portfolio);
  }, [portfolio]);

  const userId = user?.id;
  const refreshPortfolio = useCallback(async () => {
    if (!USE_SUPABASE || !userId) return;
    setPortfolioLoading(true);
    setPortfolioError(null);
    try {
      const result = await fetchUserPortfolio();
      setPortfolio(result.portfolio);
      setTrades(result.trades);
    } catch (loadError) {
      setPortfolioError(loadError instanceof Error ? loadError.message : 'Unable to load your portfolio.');
    } finally {
      setPortfolioLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!USE_SUPABASE || authLoading) return;
    if (!userId) {
      setPortfolio(START_PORTFOLIO);
      setTrades([]);
      setPortfolioError(null);
      setPortfolioLoading(false);
      setWatchlistIds([]);
      setWatchlistLoading(false);
      return;
    }
    setPortfolio(START_PORTFOLIO);
    setTrades([]);
    void refreshPortfolio();
  }, [userId, authLoading, refreshPortfolio]);

  useEffect(() => {
    if (!USE_SUPABASE || !userId) return;
    setWatchlistLoading(true);
    void listWatchlist()
      .then(setWatchlistIds)
      .catch((watchlistError: unknown) => {
        pushToast({
          title: 'Watchlist unavailable',
          body: watchlistError instanceof Error ? watchlistError.message : 'Unable to load your watchlist.',
          tone: 'error',
        });
      })
      .finally(() => setWatchlistLoading(false));
  }, [userId]);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add('dark'); else root.classList.remove('dark');
  }, [dark]);

  useEffect(() => {
    if (USE_SUPABASE) return;
    const timer = window.setInterval(() => {
      setClubs((prev) => prev.map((club) => {
        const next = tickMarket(club);
        return { ...club, currentPrice: next.price, anchorPrice: next.anchor, priceHistory: pushTick(club.priceHistory, next.price) };
      }));
      setPlayers((prev) => prev.map((player) => {
        const next = tickMarket(player);
        return { ...player, currentPrice: next.price, anchorPrice: next.anchor, priceHistory: pushTick(player.priceHistory, next.price) };
      }));
    }, MARKET.NOISE_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!USE_SUPABASE) return;

    let active = true;
    let pollingTimer: number | undefined;
    let channelSubscribed = false;
    const latestPriceTimestamps = new Map<string, number>();

    const reportMarketError = (error: unknown) => {
      if (active) setMarketError(getErrorMessage(error, 'Unable to load current market data.'));
    };

    const applyPrice = (clubId: string, value: number, timestamp = Date.now()) => {
      if (!Number.isFinite(value) || value <= 0) return;
      const normalizedTimestamp = Number.isFinite(timestamp) ? timestamp : Date.now();
      const previousTimestamp = latestPriceTimestamps.get(clubId);
      if (previousTimestamp !== undefined && normalizedTimestamp < previousTimestamp) return;
      latestPriceTimestamps.set(clubId, normalizedTimestamp);
      setClubs((current) => current.map((club) => (
        club.id === clubId
          ? { ...club, currentPrice: value, priceHistory: pushTickAt(club.priceHistory, value, normalizedTimestamp) }
          : club
      )));
    };

    const refreshPrices = async () => {
      const prices = await fetchLatestPrices();
      if (!active) return;
      for (const row of prices) applyPrice(row.club_id, Number(row.price), Date.parse(row.created_at));
      setMarketError(null);
    };

    const startPolling = () => {
      if (!active || pollingTimer !== undefined) return;
      void refreshPrices().catch(reportMarketError);
      pollingTimer = window.setInterval(() => {
        void refreshPrices().catch(reportMarketError);
      }, 30_000);
    };

    let supabase: ReturnType<typeof getSupabaseClient>;
    try {
      supabase = getSupabaseClient();
    } catch (clientError) {
      reportMarketError(clientError);
      return () => { active = false; };
    }

    void fetchClubsWithLatestPrices()
      .then((loadedClubs) => {
        if (!active) return;
        setClubs((current) => loadedClubs.map((loaded) => {
          const realtimeTimestamp = latestPriceTimestamps.get(loaded.id);
          if (realtimeTimestamp !== undefined) {
            return current.find((club) => club.id === loaded.id) ?? loaded;
          }
          return loaded;
        }));
      })
      .catch(reportMarketError);

    const channel = supabase
      .channel('public-price-ticks')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'price_ticks' }, (payload) => {
        const tick = payload.new as { club_id?: string; price?: number | string; created_at?: string };
        if (tick.club_id && tick.price !== undefined) {
          applyPrice(tick.club_id, Number(tick.price), tick.created_at ? Date.parse(tick.created_at) : Date.now());
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          channelSubscribed = true;
          if (pollingTimer !== undefined) window.clearInterval(pollingTimer);
          pollingTimer = undefined;
        } else if (channelSubscribed || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          channelSubscribed = false;
          startPolling();
        }
      });

    return () => {
      active = false;
      if (pollingTimer !== undefined) window.clearInterval(pollingTimer);
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!USE_SUPABASE) return;
    void fetchMarketConfig()
      .then((config) => {
        setMarketSpread(config.spread);
        setMarketSupplyDepthValue(config.supplyDepthValue);
        setMarketImpactCap(config.impactCap);
      })
      .catch((configError: unknown) => {
        setMarketError(`market_config: ${getErrorMessage(configError, 'Unable to load market configuration.')}`);
      });
  }, []);

  const navigate = (next: Screen, opts?: { clubId?: string; leagueId?: string; playerId?: string }) => {
    if (opts?.clubId) setSelectedClubId(opts.clubId);
    if (opts?.leagueId) setSelectedLeagueId(opts.leagueId);
    if (opts?.playerId) setSelectedPlayerId(opts.playerId);
    setScreen(next);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  const completeOnboarding = () => setOnboarded(true);
  const toggleDark = () => setDark((d) => !d);
  const setUiMode = (mode: UiMode) => setUiModeState(mode);

  const getClub = (id: string) => clubs.find((c) => c.id === id) ?? MOCK_CLUBS_BY_ID[id];
  const getPlayer = (id: string) => players.find((p) => p.id === id);
  const getTradable = (kind: TradableKind, id: string): Tradable | undefined => {
    if (kind === 'club') { const c = getClub(id); return c ? { ...c } : undefined; }
    const p = getPlayer(id);
    return p ? { ...p } : undefined;
  };

  const pushToast = (t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3800);
  };
  const dismissToast = (id: number) => setToasts((prev) => prev.filter((x) => x.id !== id));

  // --- Trading core (kind-aware) -------------------------------------------
  function updateMarket(kind: TradableKind, refId: string, newAvail: number, newPrice: number, newAnchor: number, newSharesHeld: number) {
    if (kind === 'club') {
      setClubs((prev) => prev.map((e) =>
        e.id === refId ? { ...e, sharesAvailable: newAvail, sharesHeld: newSharesHeld, currentPrice: newPrice, anchorPrice: newAnchor, priceHistory: pushTick(e.priceHistory, newPrice) } : e,
      ));
    } else {
      setPlayers((prev) => prev.map((e) =>
        e.id === refId ? { ...e, sharesAvailable: newAvail, sharesHeld: newSharesHeld, currentPrice: newPrice, anchorPrice: newAnchor, priceHistory: pushTick(e.priceHistory, newPrice) } : e,
      ));
    }
  }

  function executeTradeByShares(side: TradeSide, kind: TradableKind, refId: string, shares: number): TradeResult {
    const entity = getTradable(kind, refId);
    if (!entity) return fail(side, kind, refId, 'Entity not found.');
    if (kind === 'player') return fail(side, kind, refId, 'Player trading is disabled for the NWSL.');
    if (entity.basePrice <= 0) return fail(side, kind, refId, 'No valuation is available for this club yet.');
    if (shares <= 0) return fail(side, kind, refId, 'Enter an amount greater than zero.');

    if (side === 'buy') {
      const price = askPrice(entity);
      const total = costForShares(shares, price);
      if (shares > entity.sharesAvailable) return fail(side, kind, refId, 'Not enough shares available on the market.');
      if (total > portfolio.cash) return fail(side, kind, refId, 'Not enough cash for this order.');

      const newAvail = entity.sharesAvailable - shares;
      const impact = applyTradeImpact(entity, shares, 'buy', marketSupplyDepthValue ?? MARKET.SUPPLY_DEPTH_VALUE);
      updateMarket(kind, refId, newAvail, impact.price, impact.anchor, (entity.sharesHeld ?? 0) + shares);

      setPortfolio((prev) => {
        const h = prev.holdings.find((x) => x.kind === kind && x.refId === refId);
        let holdings: Holding[];
        if (h) {
          const totalShares = h.shares + shares;
          const totalCost = h.shares * h.avgBuyPrice + price * shares;
          const avg = roundPrice(totalCost / totalShares);
          holdings = prev.holdings.map((x) => (x.kind === kind && x.refId === refId ? { ...x, shares: totalShares, avgBuyPrice: avg } : x));
        } else {
          holdings = [...prev.holdings, { kind, refId, shares, avgBuyPrice: price }];
        }
        return { cash: round2(prev.cash - total), holdings };
      });

      return ok(side, kind, refId, shares, price, total, portfolio.cash - total, newAvail, impact.price, 'Buy filled.');
    } else {
      const price = bidPrice(entity);
      const total = costForShares(shares, price);
      const h = portfolio.holdings.find((x) => x.kind === kind && x.refId === refId);
      if (!h || h.shares <= 0) return fail(side, kind, refId, 'You do not own any shares in this market.');
      if (shares > h.shares) return fail(side, kind, refId, 'You cannot sell more shares than you own.');

      const newAvail = Math.min(entity.totalShares, entity.sharesAvailable + shares);
      const impact = applyTradeImpact(entity, shares, 'sell', marketSupplyDepthValue ?? MARKET.SUPPLY_DEPTH_VALUE);
      updateMarket(kind, refId, newAvail, impact.price, impact.anchor, Math.max(0, (entity.sharesHeld ?? 0) - shares));

      setPortfolio((prev) => {
        const holding = prev.holdings.find((x) => x.kind === kind && x.refId === refId)!;
        const remaining = holding.shares - shares;
        const holdings = remaining > 0
          ? prev.holdings.map((x) => (x.kind === kind && x.refId === refId ? { ...x, shares: remaining } : x))
          : prev.holdings.filter((x) => !(x.kind === kind && x.refId === refId));
        return { cash: round2(prev.cash + total), holdings };
      });

      return ok(side, kind, refId, shares, price, total, portfolio.cash + total, newAvail, impact.price, 'Sell filled.');
    }
  }

  function executeTrade(side: TradeSide, kind: TradableKind, refId: string, amountDollars: number): TradeResult {
    const entity = getTradable(kind, refId);
    if (!entity) return fail(side, kind, refId, 'Entity not found.');
    const price = computePrice(entity);
    let shares = sharesForAmount(amountDollars, price);
    if (side === 'sell') {
      const h = portfolio.holdings.find((x) => x.kind === kind && x.refId === refId);
      if (h) shares = Math.min(shares, h.shares);
    }
    return executeTradeByShares(side, kind, refId, shares);
  }

  async function executeSupabaseTrade(side: TradeSide, clubId: string, shares: number): Promise<TradeResult> {
    if (!Number.isInteger(shares) || shares < 1) return fail(side, 'club', clubId, 'Enter a whole number of shares greater than zero.');

    try {
      const { data, error: tradeError } = await getSupabaseClient().rpc('execute_trade', {
        p_club: clubId,
        p_side: side,
        p_qty: shares,
      });
      if (tradeError) return fail(side, 'club', clubId, tradeErrorMessage(tradeError.message));

      const trade = data as {
        price?: number | string;
        total?: number | string;
        cash?: number | string;
        new_market_price?: number | string;
      } | null;
      const price = Number(trade?.price);
      const total = Number(trade?.total);
      const newCash = Number(trade?.cash);
      const newPrice = Number(trade?.new_market_price);
      if (![price, total, newCash, newPrice].every(Number.isFinite)) {
        throw new Error('Trade completed but returned invalid result data.');
      }

      const club = getClub(clubId);
      const result = ok(
        side, 'club', clubId, shares, price, total, newCash,
        club?.sharesAvailable ?? 0, newPrice, `${side === 'buy' ? 'Buy' : 'Sell'} filled.`,
      );
      setPortfolio((previous) => {
        const existing = previous.holdings.find((holding) => holding.kind === 'club' && holding.refId === clubId);
        let holdings: Holding[];
        if (side === 'buy') {
          if (existing) {
            const totalShares = existing.shares + shares;
            const avgBuyPrice = (existing.shares * existing.avgBuyPrice + shares * price) / totalShares;
            holdings = previous.holdings.map((holding) => (
              holding.kind === 'club' && holding.refId === clubId
                ? { ...holding, shares: totalShares, avgBuyPrice }
                : holding
            ));
          } else {
            holdings = [...previous.holdings, { kind: 'club', refId: clubId, shares, avgBuyPrice: price }];
          }
        } else {
          const remaining = Math.max(0, (existing?.shares ?? 0) - shares);
          holdings = remaining > 0
            ? previous.holdings.map((holding) => (
              holding.kind === 'club' && holding.refId === clubId ? { ...holding, shares: remaining } : holding
            ))
            : previous.holdings.filter((holding) => !(holding.kind === 'club' && holding.refId === clubId));
        }
        return { cash: newCash, holdings };
      });
      setTrades((previous) => [{
        id: Number((trade as { trade_id?: number }).trade_id ?? Date.now()),
        club_id: clubId,
        side,
        qty: shares,
        price,
        total,
        created_at: new Date().toISOString(),
      }, ...previous].slice(0, 20));
      setClubs((current) => current.map((entry) => (
        entry.id === clubId
          ? { ...entry, currentPrice: newPrice, priceHistory: pushTick(entry.priceHistory, newPrice) }
          : entry
      )));
      return result;
    } catch (tradeError) {
      return fail(side, 'club', clubId, tradeErrorMessage(tradeError instanceof Error ? tradeError.message : 'Unable to complete trade.'));
    }
  }

  const toggleWatchlist = async (clubId: string): Promise<boolean> => {
    if (!USE_SUPABASE) {
      pushToast({ title: 'Sign in required', body: 'Watchlists are saved for signed-in users.', tone: 'info' });
      return false;
    }
    if (!userId) {
      navigate('auth');
      pushToast({ title: 'Sign in required', body: 'Sign in to save clubs to your watchlist.', tone: 'info' });
      return false;
    }
    const removing = watchlistIds.includes(clubId);
    setWatchlistIds((current) => removing
      ? current.filter((id) => id !== clubId)
      : [...current, clubId]);
    try {
      if (removing) await removeFromWatchlist(clubId);
      else await addToWatchlist(clubId);
      pushToast({
        title: removing ? 'Removed from watchlist' : 'Added to watchlist',
        body: clubId,
        tone: 'success',
      });
      return !removing;
    } catch (watchlistError) {
      setWatchlistIds((current) => removing
        ? [...current, clubId]
        : current.filter((id) => id !== clubId));
      pushToast({
        title: 'Watchlist not changed',
        body: watchlistError instanceof Error ? watchlistError.message : 'Unable to update your watchlist.',
        tone: 'error',
      });
      return removing;
    }
  };

  const value = useMemo<AppState>(() => ({
    screen, selectedLeagueId, selectedClubId, selectedPlayerId, navigate,
    onboarded, completeOnboarding,
    dark, toggleDark, uiMode, setUiMode,
    clubs, players, marketError, marketSpread, marketSupplyDepthValue, marketImpactCap, getClub, getPlayer, getTradable,
    portfolio, cash: portfolio.cash, trades, portfolioLoading, portfolioError, refreshPortfolio,
    watchlistIds, watchlistLoading, toggleWatchlist,
    executeTrade, executeTradeByShares, executeSupabaseTrade,
    toasts, pushToast, dismissToast,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [screen, selectedLeagueId, selectedClubId, selectedPlayerId, onboarded, dark, uiMode, clubs, players, marketError, marketSpread, marketSupplyDepthValue, marketImpactCap, portfolio, trades, portfolioLoading, portfolioError, refreshPortfolio, watchlistIds, watchlistLoading, toasts]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function pushTick(history: { t: number; p: number }[], price: number) {
  return pushTickAt(history, price, Date.now());
}

function pushTickAt(history: { t: number; p: number }[], price: number, timestamp: number) {
  const next = history.slice(-29);
  next.push({ t: timestamp, p: roundPrice(price) });
  return next;
}

function ok(side: TradeSide, kind: TradableKind, refId: string, shares: number, price: number, total: number, newCash: number, newSharesAvailable: number, newPrice: number, message: string): TradeResult {
  return { ok: true, side, kind, refId, shares, price, total, newCash, newSharesAvailable, newPrice, message };
}
function fail(side: TradeSide, kind: TradableKind, refId: string, message: string): TradeResult {
  return { ok: false, side, kind, refId, shares: 0, price: 0, total: 0, newCash: 0, newSharesAvailable: 0, newPrice: 0, message };
}

function tradeErrorMessage(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('insufficient available cash')) return 'Some virtual currency is reserved for your open price orders. Cancel an order or reduce its size and try again.';
  if (normalized.includes('shares are reserved for open price orders')) return 'Shares are reserved by your open price orders. Cancel an order or reduce its size and try again.';
  if (normalized.includes('insufficient cash')) return 'Not enough cash for this order.';
  if (normalized.includes('you do not own that many shares')) return 'You do not own that many shares.';
  if (normalized.includes('order exceeds the maximum size')) return 'Order exceeds the maximum size.';
  if (normalized.includes('not authenticated')) return 'Please sign in to trade.';
  if (normalized.includes('email not verified')) return 'Confirm your email address before trading.';
  return message;
}

export function useApp(): AppState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
