import { ChevronRight, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../components/ui';
import { Flag } from '../components/Flag';
import { dataService } from '../data';
import { useApp } from '../state/AppContext';
import type { League } from '../types';
import { ScreenHeader, Shell } from '../components/Shell';
import { isLeagueMarketLive } from '../lib/leagueStatus';

export function AllLeaguesScreen() {
  const { navigate } = useApp();
  const [leagues, setLeagues] = useState<League[]>([]);

  useEffect(() => {
    void dataService.listLeagues().then(setLeagues);
  }, []);

  return (
    <Shell>
      <ScreenHeader
        title="All leagues"
        subtitle="Browse every available league"
        onBack={() => navigate('landing')}
      />
      <div className="space-y-3 px-4 pt-4 pb-24">
        {leagues.map((league) => {
          const canBrowse = league.active || league.browseable;
          return (
            <button
              key={league.id}
              type="button"
              disabled={!canBrowse}
              aria-label={canBrowse ? `Browse ${league.shortName}` : `${league.shortName}, coming soon`}
              onClick={() => canBrowse && navigate('league-home', { leagueId: league.id })}
              className={`tap tap-scale card flex w-full items-center gap-3 p-3 text-left ${canBrowse ? 'hover:border-primary-300 dark:hover:border-primary-700' : 'cursor-not-allowed opacity-60'}`}
            >
              <Flag code={league.countryCode} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{league.shortName}</span>
                <span className="block truncate text-xs text-ink-400">{league.country}</span>
              </span>
              <Badge tone={canBrowse ? 'success' : 'neutral'}>
                {league.active
                  ? isLeagueMarketLive(league) ? 'Live' : 'Open'
                  : league.browseable ? 'Roster' : 'Soon'}
              </Badge>
              {canBrowse
                ? <ChevronRight size={18} className="shrink-0 text-ink-300" />
                : <Lock size={16} className="shrink-0 text-ink-300" />}
            </button>
          );
        })}
      </div>
    </Shell>
  );
}
