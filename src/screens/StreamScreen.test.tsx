import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StreamScreen } from './StreamScreen';

const appMock = vi.hoisted(() => ({
  navigate: vi.fn(),
  clubs: [] as Array<{
    id: string;
    abbr: string;
    city: string;
    leagueId: 'nwsl';
    basePrice: number;
    initialPrice: number;
    anchorPrice: number;
    currentPrice: number;
    priceHistory: Array<{ t: number; p: number }>;
  }>,
}));

vi.mock('../state/AppContext', () => ({
  useApp: () => appMock,
}));

vi.mock('../data/supabase', () => ({
  fetchPriceHistory: async (clubId: string) =>
    appMock.clubs.find((club) => club.id === clubId)?.priceHistory ?? [],
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('stream screen', () => {
  it('shows league index tickers and honest empty states', async () => {
    const now = Date.now();
    appMock.clubs = [{
      id: 'KC',
      abbr: 'KC',
      city: 'Kansas City',
      leagueId: 'nwsl',
      basePrice: 12,
      initialPrice: 12,
      anchorPrice: 12,
      currentPrice: 12.5,
      priceHistory: [
        { t: now - 2 * 24 * 60 * 60 * 1_000, p: 12 },
        { t: now - 24 * 60 * 60 * 1_000, p: 12.25 },
        { t: now, p: 12.5 },
      ],
    }];
    render(<StreamScreen />);

    await waitFor(() => {
      expect(screen.getByRole('region', { name: 'Market tickers' }).textContent).toContain('+2.04%');
    });
    expect(screen.getByRole('region', { name: 'Video stream' }).textContent).toContain('Video coverage is not available yet');
    expect(screen.getByRole('region', { name: 'Market tickers' }).textContent).toContain('NWSL');
    expect(screen.getByRole('region', { name: 'Market tickers' }).textContent).toContain('1,041.67');
    expect(screen.getByRole('region', { name: 'News' }).textContent).toContain('No stories to show yet');
  });

  it('opens the index drawer, changes timeframe, and closes it from outside', async () => {
    const now = Date.now();
    appMock.clubs = [{
      id: 'KC',
      abbr: 'KC',
      city: 'Kansas City',
      leagueId: 'nwsl',
      basePrice: 12,
      initialPrice: 12,
      anchorPrice: 12,
      currentPrice: 12.5,
      priceHistory: [
        { t: now - 8 * 24 * 60 * 60 * 1_000, p: 12 },
        { t: now - 7 * 24 * 60 * 60 * 1_000, p: 12.1 },
        { t: now - 24 * 60 * 60 * 1_000, p: 12.25 },
        { t: now, p: 12.5 },
      ],
    }];
    render(<StreamScreen />);

    fireEvent.click(screen.getByRole('button', { name: /NWSL, 1,041\.67 points/ }));
    expect(screen.getByRole('region', { name: 'NWSL index history' })).toBeTruthy();
    expect(await screen.findByRole('img', { name: 'Interactive league index history chart' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '1Y' }));
    expect(screen.getByRole('button', { name: '1Y' }).getAttribute('aria-pressed')).toBe('true');
    expect(await screen.findByText('Not enough history for this timeframe.')).toBeTruthy();

    fireEvent.pointerDown(document.body);
    expect(document.getElementById('league-index-panel')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('navigates to all clubs from the market section', () => {
    appMock.clubs = [];
    render(<StreamScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'All clubs' }));
    expect(appMock.navigate).toHaveBeenCalledWith('league-home');
  });
});
