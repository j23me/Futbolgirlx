import { useEffect, useMemo, useState } from 'react';
import { USE_SUPABASE } from '../config';
import { fetchPriceHistory } from '../data/supabase';
import {
  calculateLeagueIndex,
  calculateLeagueIndexChange,
  formatLeagueIndex,
  formatLeagueIndexChange,
} from '../lib/leagueIndex';
import type { Club, PricePoint } from '../types';

const DAY_MS = 24 * 60 * 60 * 1_000;

type PriceHistories = Record<string, PricePoint[]>;

export function LeagueMarketSummary({ clubs, leagueName }: { clubs: Club[]; leagueName: string }) {
  const clubIdsKey = clubs.map((club) => club.id).sort().join(',');
  const [historyState, setHistoryState] = useState<{ key: string; histories: PriceHistories } | null>(null);
  const [historyErrorState, setHistoryErrorState] = useState<{ key: string; message: string } | null>(null);
  const histories = historyState?.key === clubIdsKey ? historyState.histories : null;
  const historyError = historyErrorState?.key === clubIdsKey ? historyErrorState.message : null;

  useEffect(() => {
    if (!USE_SUPABASE || !clubIdsKey) return undefined;
    let active = true;
    setHistoryErrorState(null);
    void Promise.all(clubIdsKey.split(',').map(async (clubId) => [
      clubId,
      await fetchPriceHistory(clubId, '1D'),
    ] as const))
      .then((entries) => {
        if (active) setHistoryState({ key: clubIdsKey, histories: Object.fromEntries(entries) });
      })
      .catch((error: unknown) => {
        if (active) {
          setHistoryErrorState({
            key: clubIdsKey,
            message: error instanceof Error ? error.message : 'Unable to load 24-hour market history.',
          });
        }
      });
    return () => { active = false; };
  }, [clubIdsKey]);

  const historyClubs = useMemo(() => USE_SUPABASE
    ? clubs.map((club) => ({ ...club, priceHistory: histories?.[club.id] ?? [] }))
    : clubs, [clubs, histories]);
  const index = calculateLeagueIndex(clubs);
  const change = USE_SUPABASE && histories === null
    ? null
    : calculateLeagueIndexChange(historyClubs, DAY_MS, Date.now());
  const loadingHistory = USE_SUPABASE && histories === null && historyError === null;

  return (
    <section
      role="region"
      aria-label={`${leagueName} league market`}
      className="card mb-3 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">{leagueName}</p>
          <h2 className="font-display text-sm font-bold">League market index</h2>
        </div>
        <div className="text-right">
          <p className="tabular text-lg font-extrabold">{formatLeagueIndex(index)} pts</p>
          <p className={`tabular text-xs font-semibold ${change === null ? 'text-ink-400' : change >= 0 ? 'text-success-700 dark:text-success-400' : 'text-error-700 dark:text-error-400'}`}>
            24h {loadingHistory ? 'Loading…' : formatLeagueIndexChange(change)}
          </p>
        </div>
      </div>
      {historyError && (
        <p role="alert" className="mt-2 text-xs text-error-700 dark:text-error-400">
          24-hour index change is unavailable: {historyError}
        </p>
      )}
    </section>
  );
}
