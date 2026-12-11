// League Home — NWSL standings table + scrollable club cards list.

import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { dataService } from '../data';
import type { Club, League } from '../types';
import { Shell, ScreenHeader } from '../components/Shell';
import { ClubCard } from '../components/ClubCard';
import { ClubLogo } from '../components/ClubLogo';
import { ChangePill, Badge } from '../components/ui';
import { computePrice, change24h, formatPrice } from '../lib/pricing';
import { FooterNav } from '../components/BottomNav';
import { Flag } from '../components/Flag';
import { HIDE_OFFICIAL_CLUB_NAMES } from '../config';
import { MOCK_CLUBS_BY_ID } from '../data';
import { LeagueMarketSummary } from '../components/LeagueMarketSummary';
import { CLUB_SEARCH_ALIASES } from '../data/clubSearchAliases';
import { isLeagueMarketLive } from '../lib/leagueStatus';

export function LeagueHomeScreen() {
  const { clubs, navigate, selectedLeagueId, marketError } = useApp();
  const [league, setLeague] = useState<League | null>(null);
  const [tab, setTab] = useState<'standings' | 'market'>('standings');
  const [query, setQuery] = useState('');
  const [leagueOpen, setLeagueOpen] = useState(false);
  const clubLeagueIds = [...new Set(clubs.map((club) => club.leagueId))].sort().join(',');

  useEffect(() => {
    const availableLeagueIds = clubLeagueIds.split(',').filter(Boolean);
    void dataService.listLeagues(availableLeagueIds)
      .then((ls) => setLeague(ls.find((l) => l.id === selectedLeagueId) ?? ls[0] ?? null));
  }, [clubLeagueIds, selectedLeagueId]);

  const sorted = useMemo(() => {
    const list = clubs.filter((c) => c.leagueId === selectedLeagueId);
    return [...list].sort((a, b) => {
      if (typeof a.finalRank === 'number' && typeof b.finalRank === 'number') return a.finalRank - b.finalRank;
      if (typeof a.finalRank === 'number') return -1;
      if (typeof b.finalRank === 'number') return 1;
      return a.abbr.localeCompare(b.abbr);
    });
  }, [clubs, selectedLeagueId]);

  const filtered = useMemo(() => {
    if (!query.trim()) return sorted;
    return sorted.filter((club) => matchesClubSearch(club, query));
  }, [sorted, query]);
  const searchSuggestions = useMemo(() => {
    if (!query.trim()) return [];
    return clubs
      .filter((club) => matchesClubSearch(club, query))
      .sort((a, b) => a.abbr.localeCompare(b.abbr));
  }, [clubs, query]);

  const openSearchedClub = (club: Club) => {
    setQuery('');
    navigate('club-detail', { clubId: club.id, leagueId: club.leagueId });
  };

  return (
    <Shell>
      <ScreenHeader
        title={
          <span className="inline-flex items-center gap-2">
            {league && <Flag code={league.countryCode} size={20} />}
            <span>{league?.shortName ?? 'NWSL'}</span>
          </span>
        }
        subtitle={league?.name}
        right={
          <button onClick={() => setLeagueOpen((v) => !v)} className="tap tap-scale p-1.5 rounded-lg text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Change league">
            <ChevronDown size={20} className={`transition-transform ${leagueOpen ? 'rotate-180' : ''}`} />
          </button>
        }
      />

      {leagueOpen && <LeagueSwitcher onClose={() => setLeagueOpen(false)} clubLeagueIds={clubLeagueIds} />}
      {marketError && <p role="alert" className="mx-4 mt-3 rounded-xl bg-error-100 dark:bg-error-500/10 px-3 py-2 text-xs text-error-700 dark:text-error-400">{marketError}</p>}

      <div className="sticky top-14 z-20 bg-white/90 dark:bg-ink-950/90 backdrop-blur-lg px-4 pt-3 pb-2">
        <div className="flex gap-1 p-1 bg-ink-100 dark:bg-ink-800 rounded-xl">
          {(['standings', 'market'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`tap tap-scale flex-1 h-9 rounded-lg text-sm font-semibold transition-colors ${tab === t ? 'bg-white dark:bg-ink-900 text-primary-600 dark:text-primary-400 shadow-card' : 'text-ink-500'}`}
            >
              {t === 'standings' ? 'Standings' : 'Market'}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pt-3 pb-24">
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search all clubs"
            autoComplete="off"
            placeholder="Search all clubs by name or ticker…"
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-ink-100 dark:bg-ink-800 text-sm placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-primary-400"
          />
        </div>

        {tab === 'market' && league && (
          <LeagueMarketSummary clubs={sorted} leagueName={league.shortName} />
        )}

        {searchSuggestions.length > 0 && (
          <div className="card mb-3 p-2" aria-label="Matching clubs across leagues">
            <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink-400">Matching clubs</p>
            <div className="max-h-64 overflow-y-auto">
              {searchSuggestions.map((club) => (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => openSearchedClub(club)}
                  aria-label={`Open ${club.abbr}, ${club.city}`}
                  className="tap w-full rounded-lg px-2 py-2 flex items-center justify-between gap-3 text-left hover:bg-ink-100 dark:hover:bg-ink-800"
                >
                  <span className="font-semibold text-sm">{club.abbr}</span>
                  <span className="truncate text-xs text-ink-400">{club.city}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'standings' ? (
          <StandingsTable clubs={filtered} onPick={(id) => navigate('club-detail', { clubId: id })} />
        ) : (
          <div className="space-y-2.5">
            {filtered.map((c, i) => <ClubCard key={c.id} club={c} index={i} />)}
            {filtered.length === 0 && <EmptyState hasSuggestions={searchSuggestions.length > 0} />}
          </div>
        )}

        <FooterNav />
      </div>
    </Shell>
  );
}

function StandingsTable({ clubs, onPick }: { clubs: Club[]; onPick: (id: string) => void }) {
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-ink-400 border-b border-ink-100 dark:border-ink-800">
            <th className="text-left font-semibold px-3 py-2.5">#</th>
            <th className="text-left font-semibold px-1 py-2.5">Club</th>
            <th className="text-center font-semibold px-1 py-2.5">P</th>
            <th className="text-center font-semibold px-1 py-2.5 hidden xs:table-cell">GD</th>
            <th className="text-center font-semibold px-1 py-2.5">Pts</th>
            <th className="text-right font-semibold px-2 py-2.5">Price</th>
            <th className="text-right font-semibold px-3 py-2.5">24h</th>
          </tr>
        </thead>
        <tbody>
          {clubs.map((c) => {
            const price = computePrice(c);
            const ch = change24h(c.priceHistory);
            return (
              <tr
                key={c.id}
                onClick={() => onPick(c.id)}
                className="tap tap-scale border-b border-ink-50 dark:border-ink-800/60 last:border-0 hover:bg-ink-50 dark:hover:bg-ink-800/40 cursor-pointer"
              >
                <td className="px-3 py-2.5 tabular text-ink-400 font-bold">{typeof c.data?.currentRank === 'number' ? c.data.currentRank : (c.finalRank ?? 'n/a')}</td>
                <td className="px-1 py-2">
                  <div className="flex items-center gap-2">
                    <ClubLogo abbr={c.abbr} color={c.brandColor} color2={c.brandColor2} size={26} />
                    <div className="min-w-0">
                      <p className="font-display font-extrabold text-[13px] truncate leading-tight">{c.abbr}</p>
                      {!HIDE_OFFICIAL_CLUB_NAMES && <p className="text-[10px] text-ink-400 truncate">{c.displayName}</p>}
                    </div>
                  </div>
                </td>
                <td className="text-center tabular text-ink-600 dark:text-ink-300">{c.finalRank == null ? 'n/a' : c.played}</td>
                <td className="text-center tabular text-ink-600 dark:text-ink-300 hidden xs:table-cell">{c.finalRank == null ? 'n/a' : `${c.goalsFor - c.goalsAgainst > 0 ? '+' : ''}${c.goalsFor - c.goalsAgainst}`}</td>
                <td className="text-center tabular font-bold">{c.finalRank == null ? 'n/a' : c.points}</td>
                <td className="text-right tabular font-semibold">${formatPrice(price)}</td>
                <td className="pr-3 text-right"><ChangePill value={ch} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {clubs.length === 0 && <div className="p-6 text-center text-sm text-ink-400">No clubs match your search.</div>}
    </div>
  );
}

function LeagueSwitcher({ onClose, clubLeagueIds }: { onClose: () => void; clubLeagueIds: string }) {
  const { navigate, selectedLeagueId } = useApp();
  const [leagues, setLeagues] = useState<League[]>([]);
  useEffect(() => {
    const availableLeagueIds = clubLeagueIds.split(',').filter(Boolean);
    void dataService.listLeagues(availableLeagueIds).then(setLeagues);
  }, [clubLeagueIds]);
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div
        role="region"
        aria-label="League options"
        className="fixed top-14 right-3 z-50 w-64 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain card p-2 animate-scale-in shadow-card-lg"
      >
        {leagues.map((l) => (
          <button
            key={l.id}
            disabled={!l.active && !l.browseable}
            onClick={() => { if (l.active || l.browseable) { navigate('league-home', { leagueId: l.id }); onClose(); } }}
            className={`tap tap-scale w-full flex items-center gap-3 p-2.5 rounded-xl text-left ${l.active || l.browseable ? 'hover:bg-ink-100 dark:hover:bg-ink-800' : 'opacity-50 cursor-not-allowed'} ${selectedLeagueId === l.id ? 'bg-ink-100 dark:bg-ink-800' : ''}`}
          >
            <Flag code={l.countryCode} size={28} />
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold truncate">{l.shortName}</span>
              <span className="block text-[10px] text-ink-400 truncate">{l.country}</span>
            </span>
            {l.active
              ? <Badge tone="success">{isLeagueMarketLive(l) ? 'Live' : '2027 market'}</Badge>
              : l.browseable ? <Badge tone="neutral">2027</Badge> : <Badge tone="neutral">Soon</Badge>}
          </button>
        ))}
      </div>
    </>
  );
}

function normalizeSearch(value: string): string {
  return value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(^|\s)(?:f\.?c\.?|a\.?c\.?)(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesClubSearch(club: Club, query: string): boolean {
  const normalizedQuery = normalizeSearch(query.trim());
  if (!normalizedQuery) return true;
  const source = MOCK_CLUBS_BY_ID[club.id];
  return [
    club.id,
    club.abbr,
    club.shortName,
    club.city,
    club.displayName,
    source?.displayName,
    ...(CLUB_SEARCH_ALIASES[club.id] ?? []),
  ].some((value) => typeof value === 'string' && normalizeSearch(value).includes(normalizedQuery));
}

function EmptyState({ hasSuggestions }: { hasSuggestions: boolean }) {
  return (
    <div className="card p-8 text-center">
      <p className="text-sm text-ink-400">
        {hasSuggestions ? 'No clubs match in this league. Choose a suggestion above.' : 'No clubs match your search.'}
      </p>
    </div>
  );
}
