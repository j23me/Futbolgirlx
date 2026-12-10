import { useEffect, useMemo, useRef, useState } from 'react';
import { Newspaper, Play, Tv } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { Shell, ScreenHeader } from '../components/Shell';
import { Badge } from '../components/ui';
import { LEAGUES } from '../data/mockData';
import { USE_SUPABASE } from '../config';
import { fetchPriceHistory, type PriceHistoryRange } from '../data/supabase';
import { LeagueIndexChart } from '../components/LeagueIndexChart';
import type { PricePoint } from '../types';
import {
  calculateLeagueIndex,
  calculateLeagueIndexChange,
  getLeagueIndexTimeframe,
  type LeagueIndexTimeframe,
} from '../lib/leagueIndex';

const TIMEFRAMES: LeagueIndexTimeframe[] = ['7D', '1M', '1Y'];
const HISTORY_RANGE: Record<LeagueIndexTimeframe, PriceHistoryRange> = {
  '7D': '1W',
  '1M': '1M',
  '1Y': 'ALL',
};

type PriceHistories = Record<string, PricePoint[]>;

function formatIndex(value: number | null): string {
  return value === null
    ? 'n/a'
    : value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatChange(value: number | null): string {
  if (value === null) return 'n/a';
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

export function StreamScreen() {
  const { clubs, navigate } = useApp();
  const [expandedLeagueId, setExpandedLeagueId] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<LeagueIndexTimeframe>('7D');
  const [recentHistoryState, setRecentHistoryState] = useState<{
    key: string;
    histories: PriceHistories;
  } | null>(null);
  const [recentHistoryError, setRecentHistoryError] = useState<{ key: string; message: string } | null>(null);
  const [chartHistoryState, setChartHistoryState] = useState<{
    key: string;
    histories: PriceHistories;
  } | null>(null);
  const [chartHistoryError, setChartHistoryError] = useState<{ key: string; message: string } | null>(null);
  const [loadingChartKey, setLoadingChartKey] = useState<string | null>(null);
  const chartHistoryCache = useRef(new Map<string, PriceHistories>());
  const tickerRef = useRef<HTMLElement>(null);
  const clubIdsKey = clubs.map((club) => club.id).sort().join(',');
  const recentHistories = recentHistoryState?.key === clubIdsKey ? recentHistoryState.histories : null;
  const recentError = recentHistoryError?.key === clubIdsKey ? recentHistoryError.message : null;

  useEffect(() => {
    if (!USE_SUPABASE || !clubIdsKey) return undefined;
    let active = true;
    setRecentHistoryError(null);
    void Promise.all(clubIdsKey.split(',').map(async (clubId) => [
      clubId,
      await fetchPriceHistory(clubId, '1D'),
    ] as const))
      .then((entries) => {
        if (active) setRecentHistoryState({ key: clubIdsKey, histories: Object.fromEntries(entries) });
      })
      .catch((error: unknown) => {
        if (active) {
          setRecentHistoryError({
            key: clubIdsKey,
            message: error instanceof Error ? error.message : 'Unable to load 24-hour index history.',
          });
        }
      });
    return () => { active = false; };
  }, [clubIdsKey]);

  const leagueIndices = useMemo(() => {
    const clubsByLeague = new Map<string, typeof clubs>();
    clubs.forEach((club) => {
      const leagueClubs = clubsByLeague.get(club.leagueId) ?? [];
      leagueClubs.push(club);
      clubsByLeague.set(club.leagueId, leagueClubs);
    });
    const now = Date.now();

    return LEAGUES.flatMap((league) => {
      const leagueClubs = clubsByLeague.get(league.id) ?? [];
      if (leagueClubs.length === 0) return [];
      const historyClubs = USE_SUPABASE
        ? leagueClubs.map((club) => ({ ...club, priceHistory: recentHistories?.[club.id] ?? [] }))
        : leagueClubs;
      return [{
        id: league.id,
        label: league.shortName.replace(/\s+/g, ''),
        clubs: leagueClubs,
        index: calculateLeagueIndex(leagueClubs),
        change24h: USE_SUPABASE && recentHistories === null
          ? null
          : calculateLeagueIndexChange(historyClubs, 24 * 60 * 60 * 1_000, now),
      }];
    });
  }, [clubs, recentHistories]);

  const expandedLeague = leagueIndices.find((league) => league.id === expandedLeagueId);
  const expandedClubIdsKey = expandedLeague?.clubs.map((club) => club.id).sort().join(',') ?? '';
  const chartKey = expandedLeagueId && expandedClubIdsKey
    ? `${expandedLeagueId}|${timeframe}|${expandedClubIdsKey}`
    : null;
  const chartHistories = chartHistoryState?.key === chartKey ? chartHistoryState.histories : null;
  const chartError = chartHistoryError?.key === chartKey ? chartHistoryError.message : null;
  const isLoadingChart = chartKey !== null && loadingChartKey === chartKey;

  useEffect(() => {
    if (!USE_SUPABASE || !chartKey) return undefined;
    const cached = chartHistoryCache.current.get(chartKey);
    if (cached) {
      setChartHistoryState({ key: chartKey, histories: cached });
      setChartHistoryError(null);
      setLoadingChartKey(null);
      return undefined;
    }

    let active = true;
    const [, , clubIds] = chartKey.split('|');
    setLoadingChartKey(chartKey);
    setChartHistoryError(null);
    void Promise.all(clubIds.split(',').map(async (clubId) => [
      clubId,
      await fetchPriceHistory(clubId, HISTORY_RANGE[timeframe]),
    ] as const))
      .then((entries) => {
        if (!active) return;
        const histories = Object.fromEntries(entries);
        chartHistoryCache.current.set(chartKey, histories);
        setChartHistoryState({ key: chartKey, histories });
        setLoadingChartKey(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setChartHistoryError({
          key: chartKey,
          message: error instanceof Error ? error.message : 'Unable to load league index history.',
        });
        setLoadingChartKey(null);
      });
    return () => { active = false; };
  }, [chartKey, timeframe]);

  const expandedChartClubs = expandedLeague
    ? USE_SUPABASE
      ? expandedLeague.clubs.map((club) => ({
        ...club,
        priceHistory: chartHistories?.[club.id] ?? [],
      }))
      : expandedLeague.clubs
    : [];
  const expandedHistory = expandedLeague
    ? getLeagueIndexTimeframe(expandedChartClubs, timeframe, Date.now())
    : null;

  useEffect(() => {
    if (!expandedLeagueId) return undefined;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (tickerRef.current && !tickerRef.current.contains(event.target as Node)) {
        setExpandedLeagueId(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpandedLeagueId(null);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [expandedLeagueId]);

  return (
    <Shell>
      <ScreenHeader title="Stream" subtitle="Video, market tickers & news" />
      <div className="space-y-5 px-4 pt-4 pb-24">
        <section
          aria-label="Video stream"
          className="relative flex aspect-video flex-col items-center justify-center overflow-hidden rounded-3xl border border-ink-800 bg-gradient-to-br from-ink-900 via-ink-950 to-primary-950 px-6 text-center text-white shadow-card-lg"
        >
          <div className="absolute -left-12 -top-16 h-40 w-40 rounded-full bg-primary-500/20 blur-3xl" />
          <div className="absolute -bottom-20 -right-10 h-48 w-48 rounded-full bg-secondary-500/20 blur-3xl" />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10">
            <Play size={24} fill="currentColor" className="ml-1 text-white/90" aria-hidden="true" />
          </div>
          <p className="relative mt-3 font-display text-lg font-bold">Futfex Stream</p>
          <p className="relative mt-1 text-xs text-white/65">Video coverage is not available yet</p>
          <Badge className="absolute left-3 top-3 bg-black/30 text-white">Coming Soon</Badge>
        </section>

        <section ref={tickerRef} aria-label="Market tickers">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold">League market indices</h2>
            <button
              type="button"
              onClick={() => navigate('league-home')}
              className="tap text-xs font-semibold text-primary-600 dark:text-primary-400"
            >
              All clubs
            </button>
          </div>
          {leagueIndices.length > 0 ? (
            <>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
                {leagueIndices.map((league) => {
                  const isExpanded = expandedLeagueId === league.id;
                  return (
                    <button
                      key={league.id}
                      type="button"
                      onClick={() => setExpandedLeagueId(isExpanded ? null : league.id)}
                      aria-label={`${league.label}, ${formatIndex(league.index)} points, ${formatChange(league.change24h)} in 24 hours`}
                      aria-expanded={isExpanded}
                      aria-controls="league-index-panel"
                      className={`tap tap-scale card flex min-w-[148px] flex-col gap-1 p-3 text-left transition-colors hover:border-primary-300 dark:hover:border-primary-700 ${isExpanded ? 'border-primary-400 dark:border-primary-600' : ''}`}
                    >
                      <span className="font-display text-xs font-extrabold">{league.label}</span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="tabular text-sm font-bold">{formatIndex(league.index)}</span>
                        <span className={`tabular text-xs font-semibold ${league.change24h === null ? 'text-ink-400' : league.change24h >= 0 ? 'text-success-700 dark:text-success-400' : 'text-error-700 dark:text-error-400'}`}>
                          {formatChange(league.change24h)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {recentError && (
                <p role="alert" className="mt-2 text-xs text-error-700 dark:text-error-400">
                  24-hour index changes are unavailable: {recentError}
                </p>
              )}
              <div
                id="league-index-panel"
                role="region"
                aria-label={expandedLeague ? `${expandedLeague.label} index history` : 'League index history'}
                aria-hidden={!expandedLeague}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${expandedLeague ? 'mt-2 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
              >
                <div className="overflow-hidden">
                  {expandedLeague && expandedHistory && (
                    <div className="card p-4">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                          <h3 className="font-display text-sm font-bold">{expandedLeague.label} index</h3>
                          <p className={`mt-1 tabular text-sm font-bold ${expandedHistory.change === null ? 'text-ink-400' : expandedHistory.change >= 0 ? 'text-success-700 dark:text-success-400' : 'text-error-700 dark:text-error-400'}`}>
                            {formatChange(expandedHistory.change)} <span className="font-normal text-ink-400">{timeframe}</span>
                          </p>
                        </div>
                        <div className="flex rounded-xl bg-ink-100 p-1 dark:bg-ink-800" role="tablist" aria-label="Index chart timeframe">
                          {TIMEFRAMES.map((range) => (
                            <button
                              key={range}
                              type="button"
                              role="tab"
                              aria-selected={timeframe === range}
                              onClick={() => setTimeframe(range)}
                              tabIndex={expandedLeague ? 0 : -1}
                              className={`tap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${timeframe === range ? 'bg-white text-ink-900 shadow-sm dark:bg-ink-700 dark:text-white' : 'text-ink-500 hover:text-ink-800 dark:text-ink-400 dark:hover:text-ink-100'}`}
                            >
                              {range}
                            </button>
                          ))}
                        </div>
                      </div>
                      {USE_SUPABASE && isLoadingChart ? (
                        <p role="status" className="py-6 text-center text-sm text-ink-400">Loading index history…</p>
                      ) : chartError ? (
                        <p role="alert" className="py-6 text-center text-sm text-error-700 dark:text-error-400">
                          Index history is unavailable: {chartError}
                        </p>
                      ) : (
                        <LeagueIndexChart points={expandedHistory.points} change={expandedHistory.change} />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="card p-4 text-sm text-ink-500 dark:text-ink-400">
              League indices will appear when club data is available.
            </p>
          )}
        </section>

        <section aria-label="News">
          <h2 className="mb-2 flex items-center gap-2 font-display text-sm font-bold">
            <Newspaper size={16} className="text-ink-400" aria-hidden="true" />
            News
          </h2>
          <div className="card flex items-start gap-3 p-4">
            <Tv size={18} className="mt-0.5 shrink-0 text-ink-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">No stories to show yet</p>
              <p className="mt-1 text-xs text-ink-400">
                News updates will appear here when available.
              </p>
            </div>
          </div>
        </section>
      </div>
    </Shell>
  );
}
