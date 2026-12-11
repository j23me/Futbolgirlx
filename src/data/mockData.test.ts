import { describe, expect, it } from 'vitest';
import { LEAGUES, MOCK_CLUBS, leaguesForClubLeagueIds } from './mockData';
import { CLUB_SEARCH_ALIASES } from './clubSearchAliases';

describe('mock league availability', () => {
  it('lists only leagues with club data', () => {
    const clubLeagueIds = new Set(MOCK_CLUBS.map((club) => club.leagueId));

    expect(LEAGUES.length).toBe(clubLeagueIds.size);
    expect(LEAGUES.every((league) => clubLeagueIds.has(league.id))).toBe(true);
    expect(LEAGUES.some((league) => league.id === 'wsl')).toBe(true);
    expect(MOCK_CLUBS.some((club) => club.leagueId === 'wsl')).toBe(true);
    expect(LEAGUES.some((league) => league.id === 'liga-f')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'liga-f')).toHaveLength(16);
    expect(LEAGUES.some((league) => league.id === 'premiere-ligue')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'premiere-ligue')).toHaveLength(12);
    expect(LEAGUES.some((league) => league.id === 'liga-mx-femenil')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'liga-mx-femenil')).toHaveLength(18);
    expect(LEAGUES.some((league) => league.id === 'brasil')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'brasil')).toHaveLength(20);
    expect(LEAGUES.some((league) => league.id === 'a-league-women')).toBe(true);
    expect(MOCK_CLUBS.filter((club) => club.leagueId === 'a-league-women')).toHaveLength(11);
  });

  it('makes seeded WSL clubs selectable', () => {
    const availableLeagues = leaguesForClubLeagueIds(['nwsl', 'damallsvenskan', 'wsl']);
    expect(availableLeagues.map((league) => league.id)).toContain('wsl');
    expect(LEAGUES.map((league) => league.id)).toContain('wsl');
  });

  it('includes the eight approved expansion markets with internal club-name aliases', () => {
    const markets = [
      ['we-league', 12],
      ['saudi-wpl', 8],
      ['toppserien', 12],
      ['belgian-wsl', 8],
      ['usl-super-league', 8],
      ['nsl', 6],
      ['oefb-frauen-bundesliga', 10],
      ['wk-league', 8],
    ] as const;

    for (const [leagueId, count] of markets) {
      expect(LEAGUES.some((league) => league.id === leagueId)).toBe(true);
      expect(MOCK_CLUBS.filter((club) => club.leagueId === leagueId)).toHaveLength(count);
    }

    expect(CLUB_SEARCH_ALIASES.URAW).toContain('Urawa Red Diamonds Ladies');
    expect(CLUB_SEARCH_ALIASES.NASR).toContain('Al-Nassr');
    expect(CLUB_SEARCH_ALIASES.ANDR).toContain('RSC Anderlecht');
    expect(CLUB_SEARCH_ALIASES.TORO).toContain('AFC Toronto');
  });

  it('applies the rank adjustment and keeps all approved expansion markets sourced', () => {
    const expansionLeagueIds = new Set([
      'we-league',
      'saudi-wpl',
      'toppserien',
      'belgian-wsl',
      'usl-super-league',
      'nsl',
      'oefb-frauen-bundesliga',
      'wk-league',
    ]);
    const expansionClubs = MOCK_CLUBS.filter((club) => expansionLeagueIds.has(club.leagueId));

    expect(expansionClubs).toHaveLength(72);

    for (const club of expansionClubs) {
      const valuationUsd = club.valuationUsd;
      expect(valuationUsd).toBeTypeOf('number');
      if (valuationUsd == null) throw new Error(`${club.id} is missing its approved valuation`);

      const initialPrice = valuationUsd / 10_000_000;
      const leagueClubCount = expansionClubs.filter((candidate) => candidate.leagueId === club.leagueId).length;
      const rank = club.finalRank ?? null;
      const adjustmentRank = rank === null ? null : Math.min(rank, leagueClubCount);
      const positionAdjustment = adjustmentRank === null
        ? 0
        : Math.round(
          (0.06 * (leagueClubCount - 1 - (adjustmentRank - 1) * 2)) / (leagueClubCount - 1) * 100_000,
        ) / 100_000;
      const expectedAnchor = Math.round(initialPrice * (1 + positionAdjustment) * 1_000_000) / 1_000_000;

      expect(club.initialPrice).toBe(initialPrice);
      expect(club.totalShares).toBe(10_000_000);
      expect(club.anchorPrice).toBe(expectedAnchor);
      expect(club.data?.standingsSource).toBeTruthy();
      expect(club.valuationSource).toBe('Futfex valuation');
      expect(club.data?.asOfDate).toBe('2026-12-11');
    }

    expect(expansionClubs.find((club) => club.id === 'FTLU')?.finalRank).toBe(9);
    expect(expansionClubs.find((club) => club.id === 'FTLU')?.anchorPrice).toBe(5.17);
    expect(expansionClubs.find((club) => club.id === 'LEUV')?.finalRank).toBe(1);
    expect(expansionClubs.find((club) => club.id === 'RAAL')?.finalRank).toBeNull();
    expect(expansionClubs.find((club) => club.id === 'SUED')?.finalRank).toBe(10);
    expect(expansionClubs.find((club) => club.id === 'RAPI')?.finalRank).toBeNull();
  });
});
