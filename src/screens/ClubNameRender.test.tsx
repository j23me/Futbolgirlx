import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '../state/AppContext';
import { AuthProvider } from '../state/AuthContext';
import { LeagueHomeScreen } from './LeagueHomeScreen';
import { ClubDetailScreen } from './ClubDetailScreen';
import { PortfolioScreen } from './PortfolioScreen';
import { LandingScreen } from './LandingScreen';
import { AllLeaguesScreen } from './AllLeaguesScreen';
import { ChooseLeagueScreen } from './ChooseLeagueScreen';
import { NWSL_CLUBS } from '../data/nwslData';
import { DAMALLSVENSKAN_CLUBS } from '../data/damallsvenskanData';
import { MOCK_CLUBS } from '../data/mockData';
import { calculateLeagueIndex, formatLeagueIndex } from '../lib/leagueIndex';
import rawData from '../data/futbolx_data.json';

vi.mock('../config', async (importOriginal) => ({
  ...await importOriginal<typeof import('../config')>(),
  USE_SUPABASE: false,
}));

afterEach(cleanup);

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => ({
    from: (table: string) => {
      const result = { data: table === 'clubs' || table === 'latest_prices' ? [] : null, error: null };
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: null, error: null }),
        single: async () => ({ data: { value: 0.002 }, error: null }),
        then: (resolve: (value: typeof result) => unknown, reject?: (reason: unknown) => unknown) => Promise.resolve(result).then(resolve, reject),
      };
      return query;
    },
    channel: () => {
      const channel = { on: () => channel, subscribe: () => channel };
      return channel;
    },
    removeChannel: async () => 'ok',
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      getSession: async () => ({ data: { session: null }, error: null }),
    },
  }),
}));

function Navigate({ screen: target, clubId = 'LA', leagueId }: {
  screen: 'landing' | 'league-home' | 'club-detail' | 'portfolio';
  clubId?: string;
  leagueId?: 'nwsl' | 'damallsvenskan';
}) {
  const app = useApp();
  useEffect(() => {
    if (target === 'club-detail' && app.selectedClubId !== clubId) app.navigate('club-detail', { clubId });
    if (target === 'league-home' && (app.screen !== 'league-home' || (leagueId && app.selectedLeagueId !== leagueId))) {
      app.navigate('league-home', { leagueId });
    }
    if (target === 'portfolio' && app.screen !== 'portfolio') app.navigate('portfolio');
    if (target === 'landing' && app.screen !== 'landing') app.navigate('landing');
  }, [app, target, clubId, leagueId]);
  return target === 'landing'
    ? <LandingScreen />
    : target === 'league-home'
      ? <LeagueHomeScreen />
      : target === 'club-detail'
      ? <ClubDetailScreen />
      : <PortfolioScreen />;
}

function ChooseLeagueFlow() {
  const { screen } = useApp();
  return screen === 'league-home' ? <LeagueHomeScreen /> : <ChooseLeagueScreen />;
}

function LandingBrowseFlow() {
  const app = useApp();
  useEffect(() => {
    if (app.screen === 'splash') app.navigate('landing');
  }, [app]);

  if (app.screen === 'all-leagues') return <AllLeaguesScreen />;
  if (app.screen === 'league-home') return <LeagueHomeScreen />;
  return <LandingScreen />;
}

function LeagueSearchFlow() {
  const { screen } = useApp();
  return screen === 'club-detail' ? <ClubDetailScreen /> : <LeagueHomeScreen />;
}

describe('official club name hiding', () => {
  it('uses the supplied city and stadium populations for every club', () => {
    const populations = Object.fromEntries(NWSL_CLUBS.map((club) => [
      club.id,
      [club.cityPopulation, club.stadiumCityPopulation],
    ]));
    expect(populations).toEqual({
      NYNJ: [8584629, 22105],
      LA: [3869089, 3869089],
      CHI: [2731585, 76380],
      HOU: [2397315, 2397315],
      SD: [1406106, 1406106],
      BAY: [989814, 989814],
      SEA: [784777, 784777],
      DEN: [740613, 108658],
      WAS: [693645, 693645],
      BOS: [672973, 18934],
      LOU: [641962, 641962],
      POR: [635109, 635109],
      KC: [521220, 521220],
      NC: [506306, 183582],
      ORL: [333888, 333888],
      UTA: [218428, 92386],
    });
  });

  it('shows no official club name in club, stadium or sponsor text on club detail', () => {
    localStorage.clear();
    const view = render(<AuthProvider><AppProvider><Navigate screen="club-detail" /></AppProvider></AuthProvider>);
    expect(view.container.textContent).not.toContain('Key players');
    for (const club of rawData.clubs) {
      expect(view.container.textContent).not.toContain(club.name);
    }
    view.unmount();
  });

  it('shows city and stadium city population instead of founded information', () => {
    localStorage.clear();
    const view = render(<AuthProvider><AppProvider><Navigate screen="club-detail" /></AppProvider></AuthProvider>);
    expect(view.container.textContent).toContain('City Pop');
    expect(view.container.textContent).toContain('3,869,089');
    expect(view.container.textContent).toContain('Stadium city pop.');
    expect(view.container.textContent).not.toContain('Founded');
    view.unmount();
  });

  it('shows no official club name on market, club, or portfolio screens', () => {
    localStorage.clear();
    for (const screen of ['league-home', 'club-detail', 'portfolio'] as const) {
      const view = render(<AuthProvider><AppProvider><Navigate screen={screen} /></AppProvider></AuthProvider>);
      for (const club of rawData.clubs) {
        expect(view.container.textContent).not.toContain(club.name);
      }
      view.unmount();
    }
  });

  it('shows leagues with club data and live status for WK League, Toppserien, and NSL', async () => {
    localStorage.clear();
    render(<AuthProvider><AppProvider><Navigate screen="landing" /></AppProvider></AuthProvider>);
    for (const league of ['NWSL', 'DAMALLSV', 'WSL', 'LIGA MX F', 'BRASIL']) {
      await waitFor(() => expect(screen.getByText(league)).toBeTruthy());
    }
    const swedenCard = screen.getByRole('button', { name: 'Browse Damallsvenskan' });
    expect(swedenCard.textContent).toContain('Live');
    expect(swedenCard.textContent).not.toContain('2027 market');
    const nslCard = await screen.findByRole('button', { name: 'Browse Northern Super League' });
    const toppserienCard = await screen.findByRole('button', { name: 'Browse Toppserien' });
    const wkCard = await screen.findByRole('button', { name: 'Browse WK League' });
    expect(nslCard.textContent).toContain('Live');
    expect(nslCard.textContent).not.toContain('2027 market');
    expect(toppserienCard.textContent).toContain('Live');
    expect(toppserienCard.textContent).not.toContain('2027 market');
    expect(wkCard.textContent).toContain('Live');
    expect(wkCard.textContent).not.toContain('2027 market');
  });

  it('shows live status for markets during league selection onboarding', async () => {
    localStorage.clear();
    const view = render(
      <AuthProvider><AppProvider><ChooseLeagueScreen /></AppProvider></AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText('DAMALLSV')).toBeTruthy());
    const swedenCard = screen.getByRole('button', { name: /DAMALLSV/ });
    expect(swedenCard.textContent).toContain('Live');
    expect(swedenCard.textContent).not.toContain('2027 market');
    const nslCard = screen.getByRole('button', { name: /NSL/ });
    expect(nslCard.textContent).toContain('Live');
    expect(nslCard.textContent).not.toContain('2027 market');
    expect(screen.getByRole('button', { name: /TOPPSERIEN/ }).textContent).toContain('Live');
    expect(screen.getByRole('button', { name: /WK LEAGUE/ }).textContent).toContain('Live');
    view.unmount();
  });

  it('shows live status for markets in the league dropdown', async () => {
    localStorage.clear();
    render(<AuthProvider><AppProvider><Navigate screen="league-home" /></AppProvider></AuthProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Change league' }));
    const swedenOption = await screen.findByRole('button', { name: /DAMALLSV/ });
    expect(swedenOption.textContent).toContain('Live');
    expect(swedenOption.textContent).not.toContain('2027 market');
    const nslOption = screen.getByRole('button', { name: /NSL/ });
    expect(nslOption.textContent).toContain('Live');
    expect(nslOption.textContent).not.toContain('2027 market');
    expect(screen.getByRole('button', { name: /TOPPSERIEN/ }).textContent).toContain('Live');
    expect(screen.getByRole('button', { name: /WK LEAGUE/ }).textContent).toContain('Live');
    const menu = screen.getByRole('region', { name: 'League options' });
    expect(menu.className).toContain('max-h-[calc(100dvh-5rem)]');
    expect(menu.className).toContain('overflow-y-auto');
  });

  it('opens the full league list from Home before a league is selected', async () => {
    localStorage.clear();
    render(
      <AuthProvider><AppProvider><LandingBrowseFlow /></AppProvider></AuthProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'View all leagues' }));
    await screen.findByRole('heading', { name: 'All leagues' });
    expect(screen.getByRole('button', { name: /^Browse NWSL/ })).toBeTruthy();
    const nslLeague = screen.getByRole('button', { name: /^Browse NSL/ });
    const nslIndex = calculateLeagueIndex(MOCK_CLUBS.filter((club) => club.leagueId === 'nsl'));
    expect(nslLeague.textContent).toContain(`${formatLeagueIndex(nslIndex)} pts`);
    expect(nslLeague.textContent).not.toContain('Live');
    const toppserienLeague = screen.getByRole('button', { name: /^Browse TOPPSERIEN/ });
    const toppserienIndex = calculateLeagueIndex(MOCK_CLUBS.filter((club) => club.leagueId === 'toppserien'));
    expect(toppserienLeague.textContent).toContain(`${formatLeagueIndex(toppserienIndex)} pts`);
    const wkLeague = screen.getByRole('button', { name: /^Browse WK LEAGUE/ });
    const wkIndex = calculateLeagueIndex(MOCK_CLUBS.filter((club) => club.leagueId === 'wk-league'));
    expect(wkLeague.textContent).toContain(`${formatLeagueIndex(wkIndex)} pts`);

    fireEvent.click(nslLeague);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Change league' })).toBeTruthy());
    expect(screen.getByText('NSL')).toBeTruthy();
  });

  it('finds a club by its real name but displays only its ticker and place label', async () => {
    localStorage.clear();
    render(<AuthProvider><AppProvider><LeagueSearchFlow /></AppProvider></AuthProvider>);
    const search = await screen.findByRole('textbox', { name: 'Search all clubs' });
    fireEvent.change(search, { target: { value: 'Arsenal' } });
    const result = await screen.findByRole('button', { name: 'Open ARS, London (Holloway)' });
    expect(result.textContent).toContain('ARS');
    expect(result.textContent).toContain('London (Holloway)');
    expect(document.body.textContent).not.toContain('Arsenal');
    fireEvent.change(search, { target: { value: 'FC Arsenal' } });
    const prefixedResult = await screen.findByRole('button', { name: 'Open ARS, London (Holloway)' });
    fireEvent.click(prefixedResult);
    expect(document.body.textContent).toContain('ARS');
    expect(document.body.textContent).not.toContain('Arsenal');
  });

  it('opens the selected league page when onboarding is completed', async () => {
    localStorage.clear();
    render(
      <AuthProvider><AppProvider><ChooseLeagueFlow /></AppProvider></AuthProvider>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: /DAMALLSV/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /DAMALLSV/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Enter Futfex' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Change league' })).toBeTruthy());
    expect(screen.getByText('DAMALLSV')).toBeTruthy();
    expect(screen.getByText('Standings')).toBeTruthy();
  });

  it('lists all 14 priced Damallsvenskan clubs in the standings and market tabs', async () => {
    localStorage.clear();
    const view = render(
      <AuthProvider><AppProvider>
        <Navigate screen="league-home" leagueId="damallsvenskan" />
      </AppProvider></AuthProvider>,
    );
    for (const club of DAMALLSVENSKAN_CLUBS) {
      await waitFor(() => expect(screen.getAllByText(club.id).length).toBeGreaterThan(0));
    }
    expect(DAMALLSVENSKAN_CLUBS).toHaveLength(14);
    expect(DAMALLSVENSKAN_CLUBS.every((club) => club.initialPrice > 0)).toBe(true);
    expect(DAMALLSVENSKAN_CLUBS.filter((club) => club.finalRank === null)).toHaveLength(2);
    expect(DAMALLSVENSKAN_CLUBS.find((club) => club.id === 'BRS')?.anchorPrice)
      .toBe(DAMALLSVENSKAN_CLUBS.find((club) => club.id === 'BRS')?.initialPrice);
    view.unmount();
    localStorage.clear();
    render(
      <AuthProvider><AppProvider>
        <Navigate screen="league-home" leagueId="damallsvenskan" />
      </AppProvider></AuthProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    for (const club of DAMALLSVENSKAN_CLUBS) {
      expect(screen.getAllByText(club.id).length).toBeGreaterThan(0);
    }
  });

  it('shows the selected league market index below search and above its club cards', async () => {
    localStorage.clear();
    render(
      <AuthProvider><AppProvider>
        <Navigate screen="league-home" leagueId="damallsvenskan" />
      </AppProvider></AuthProvider>,
    );

    const search = await screen.findByRole('textbox', { name: 'Search all clubs' });
    expect(screen.queryByRole('region', { name: 'DAMALLSV league market' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));

    const marketSummary = await screen.findByRole('region', { name: 'DAMALLSV league market' });
    const firstClub = screen.getByText('HIS', { selector: 'p' });
    expect(marketSummary.textContent).toContain('League market index');
    expect(marketSummary.textContent).toContain('24h');
    expect(search.compareDocumentPosition(marketSummary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(marketSummary.compareDocumentPosition(firstClub) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('opens a Swedish club detail with a tradable price and provenance label', () => {
    localStorage.clear();
    const view = render(
      <AuthProvider><AppProvider>
        <Navigate screen="club-detail" clubId="HAM" />
      </AppProvider></AuthProvider>,
    );
    expect(view.container.textContent).toContain('HAM');
    expect(view.container.textContent).toContain('Hammarby IP');
    expect(view.container.textContent).toContain('999,239');
    expect(view.container.textContent).toContain('Share price');
    expect(view.container.textContent).toContain('Futfex valuation');
    expect(view.container.textContent).not.toContain('Season statistics and market data will be added later.');
    fireEvent.click(screen.getByRole('button', { name: /How is this valued/ }));
    expect(view.container.textContent).toContain('Published figures are labelled Forbes 2026; other estimates use Futfex valuation.');
  });

  it('shows the owner-valued Swedish share price', () => {
    localStorage.clear();
    const view = render(
      <AuthProvider><AppProvider>
        <Navigate screen="club-detail" clubId="SOL" />
      </AppProvider></AuthProvider>,
    );
    expect(view.container.textContent).toContain('$2.40');
  });
});
