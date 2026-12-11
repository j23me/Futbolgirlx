import type { Club, ClubAnalytics, League, LeagueId, LeaguePositionPoint, Player, SeasonValue } from '../types';
import { NWSL_CLUBS, NWSL_CLUBS_BY_ID } from './nwslData';
import { DAMALLSVENSKAN_CLUBS } from './damallsvenskanData';
import { WSL_CLUBS } from './wslData';
import { LIGAF_CLUBS } from './ligaFData';
import { PREMIERE_LIGUE_CLUBS } from './premiereLigueData';
import { LIGAMX_CLUBS } from './ligamxData';
import { BRASIL_CLUBS } from './brasilData';
import { ALEAGUE_CLUBS } from './aleagueData';
import { WE_LEAGUE_CLUBS } from './weLeagueData';
import { SAUDI_WPL_CLUBS } from './saudiWplData';
import { TOPPSERIEN_CLUBS } from './toppserienData';
import { BELGIAN_SUPER_LEAGUE_CLUBS } from './belgianSuperLeagueData';
import { USL_SUPER_LEAGUE_CLUBS } from './uslSuperLeagueData';
import { NSL_CLUBS } from './nslData';
import { OEFB_FRAUEN_CLUBS } from './oefbFrauenData';
import { WK_LEAGUE_CLUBS } from './wkLeagueData';

const leagueDefinitions: League[] = [
  { id: 'nwsl', name: 'National Women\u2019s Soccer League', shortName: 'NWSL', country: 'United States', countryCode: 'us', active: true, seasonStatus: 'live', blurb: 'The top flight of women\u2019s professional soccer in the United States.', accent: '#ec4899' },
  { id: 'wsl', name: 'Women\u2019s Super League', shortName: 'WSL', country: 'England', countryCode: 'gb', active: true, seasonStatus: 'live', blurb: 'England\u2019s top domestic women\u2019s division.', accent: '#0ea5e9' },
  { id: 'liga-mx-femenil', name: 'Liga MX Femenil', shortName: 'LIGA MX F', country: 'Mexico', countryCode: 'mx', active: true, seasonStatus: 'live', blurb: 'Mexico\u2019s top women\u2019s professional league.', accent: '#10b981' },
  { id: 'damallsvenskan', name: 'Damallsvenskan', shortName: 'DAMALLSV', country: 'Sweden', countryCode: 'se', active: true, seasonStatus: 'upcoming', blurb: 'Sweden\u2019s top women\u2019s division.', accent: '#0284c7' },
  { id: 'serie-a-fem', name: 'Serie A Femminile', shortName: 'SERIE A F', country: 'Italy', countryCode: 'it', active: true, seasonStatus: 'live', blurb: 'Italy\u2019s top women\u2019s division.', accent: '#16a34a' },
  { id: 'bundesliga-frauen', name: 'Bundesliga Frauen', shortName: 'BUNDESLIGA F', country: 'Germany', countryCode: 'de', active: true, seasonStatus: 'live', blurb: 'Germany\u2019s top women\u2019s division.', accent: '#dc2626' },
  { id: 'liga-bpi', name: 'Liga BPI', shortName: 'LIGA BPI', country: 'Portugal', countryCode: 'pt', active: false, seasonStatus: 'finished', blurb: 'Portugal\u2019s top women\u2019s division.', accent: '#dc2626' },
  { id: 'liga-f', name: 'Liga F', shortName: 'LIGA F', country: 'Spain', countryCode: 'es', active: true, seasonStatus: 'live', blurb: 'Spain\u2019s top women\u2019s division.', accent: '#f59e0b' },
  { id: 'brasil', name: 'Brasileirão Feminino', shortName: 'BRASIL', country: 'Brazil', countryCode: 'br', active: true, seasonStatus: 'live', blurb: 'Brazil\u2019s top women\u2019s professional league.', accent: '#009c3b' },
  { id: 'premiere-ligue', name: 'Première Ligue', shortName: 'PREMIÈRE LIGUE', country: 'France', countryCode: 'fr', active: true, seasonStatus: 'live', blurb: 'France\u2019s top women\u2019s division.', accent: '#1d4ed8' },
  { id: 'a-league-women', name: 'A-League Women', shortName: 'A-LEAGUE W', country: 'Australia', countryCode: 'au', active: true, seasonStatus: 'live', blurb: 'Australia\u2019s top women\u2019s professional league.', accent: '#22c55e' },
  { id: 'usl-w', name: 'USL W League', shortName: 'USL W', country: 'United States', countryCode: 'us', active: false, seasonStatus: 'finished', blurb: 'USL\u2019s pre-professional women\u2019s league.', accent: '#db2777' },
  { id: 'nsl', name: 'Northern Super League', shortName: 'NSL', country: 'Canada', countryCode: 'ca', active: true, seasonStatus: 'finished', blurb: 'Canada\u2019s top-tier women\u2019s pro league.', accent: '#be185d' },
  { id: 'we-league', name: 'WE League', shortName: 'WE LEAGUE', country: 'Japan', countryCode: 'jp', active: true, seasonStatus: 'live', blurb: 'Japan\u2019s top-tier women\u2019s professional league.', accent: '#b91c1c' },
  { id: 'saudi-wpl', name: 'Saudi Women\u2019s Premier League', shortName: 'SAUDI WPL', country: 'Saudi Arabia', countryCode: 'sa', active: true, seasonStatus: 'live', blurb: 'Saudi Arabia\u2019s top women\u2019s league.', accent: '#166534' },
  { id: 'toppserien', name: 'Toppserien', shortName: 'TOPPSERIEN', country: 'Norway', countryCode: 'no', active: true, seasonStatus: 'finished', blurb: 'Norway\u2019s top women\u2019s division.', accent: '#dc2626' },
  { id: 'belgian-wsl', name: 'Belgian Women\u2019s Super League', shortName: 'BELGIAN WSL', country: 'Belgium', countryCode: 'be', active: true, seasonStatus: 'live', blurb: 'Belgium\u2019s top women\u2019s league.', accent: '#eab308' },
  { id: 'usl-super-league', name: 'USL Super League', shortName: 'USL SUPER LEAGUE', country: 'United States', countryCode: 'us', active: true, seasonStatus: 'live', blurb: 'A professional women\u2019s league in the United States.', accent: '#db2777' },
  { id: 'oefb-frauen-bundesliga', name: '\u00d6FB Frauen-Bundesliga', shortName: '\u00d6FB FRAUEN', country: 'Austria', countryCode: 'at', active: true, seasonStatus: 'live', blurb: 'Austria\u2019s top women\u2019s division.', accent: '#dc2626' },
  { id: 'wk-league', name: 'WK League', shortName: 'WK LEAGUE', country: 'South Korea', countryCode: 'kr', active: true, seasonStatus: 'finished', blurb: 'South Korea\u2019s top women\u2019s league.', accent: '#1d4ed8' },
];

export const MOCK_CLUBS: Club[] = [...NWSL_CLUBS, ...WSL_CLUBS, ...DAMALLSVENSKAN_CLUBS, ...LIGAF_CLUBS, ...PREMIERE_LIGUE_CLUBS, ...LIGAMX_CLUBS, ...BRASIL_CLUBS, ...ALEAGUE_CLUBS, ...WE_LEAGUE_CLUBS, ...SAUDI_WPL_CLUBS, ...TOPPSERIEN_CLUBS, ...BELGIAN_SUPER_LEAGUE_CLUBS, ...USL_SUPER_LEAGUE_CLUBS, ...NSL_CLUBS, ...OEFB_FRAUEN_CLUBS, ...WK_LEAGUE_CLUBS];
export function leaguesForClubLeagueIds(leagueIds: Iterable<string>): League[] {
  const availableLeagueIds = new Set(leagueIds);
  return leagueDefinitions.filter((league) => availableLeagueIds.has(league.id));
}

export const LEAGUES: League[] = leaguesForClubLeagueIds(MOCK_CLUBS.map((club) => club.leagueId));
export const MOCK_CLUBS_BY_ID: Record<string, Club> = {
  ...NWSL_CLUBS_BY_ID,
  ...Object.fromEntries(WSL_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(DAMALLSVENSKAN_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(LIGAF_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(PREMIERE_LIGUE_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(LIGAMX_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(BRASIL_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(ALEAGUE_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(WE_LEAGUE_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(SAUDI_WPL_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(TOPPSERIEN_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(BELGIAN_SUPER_LEAGUE_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(USL_SUPER_LEAGUE_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(NSL_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(OEFB_FRAUEN_CLUBS.map((club) => [club.id, club])),
  ...Object.fromEntries(WK_LEAGUE_CLUBS.map((club) => [club.id, club])),
};

export const MOCK_PLAYERS: Player[] = [];
export const MOCK_PLAYERS_BY_ID: Record<string, Player> = Object.fromEntries(MOCK_PLAYERS.map((player) => [player.id, player]));

export function mockPlayersForClub(clubId: string): Player[] {
  return MOCK_PLAYERS.filter((player) => player.clubId === clubId);
}

function makeAnalytics(club: Club, seedIndex: number): ClubAnalytics {
  const leaguePositions: LeaguePositionPoint[] = [2022, 2023, 2024, 2025, 2026].map((season, index) => ({
    season,
    position: Math.max(1, Math.min(16, seedIndex + index * 2 - 3)),
  }));
  const squadValueTrend: SeasonValue[] = [2022, 2023, 2024, 2025, 2026].map((season, index) => ({
    season,
    value: Math.max(1, Math.round(club.basePrice * (0.7 + index * 0.08) * 100) / 100),
  }));
  const playerTurnover: SeasonValue[] = [2022, 2023, 2024, 2025, 2026].map((season) => ({ season, value: 25 }));
  const attendanceTrend: SeasonValue[] = [2022, 2023, 2024, 2025, 2026].map((season) => ({
    season,
    value: club.avgAttendance ?? 0,
  }));
  return {
    leaguePositions,
    squadValueTrend,
    playerTurnover,
    attendanceTrend,
    coachTenure: [],
  };
}

export const MOCK_ANALYTICS: Record<string, ClubAnalytics> = Object.fromEntries(
  MOCK_CLUBS.map((club, index) => [club.id, makeAnalytics(club, index)]),
);

export function mockClubsForLeague(leagueId: LeagueId): Club[] {
  return MOCK_CLUBS.filter((club) => club.leagueId === leagueId);
}
