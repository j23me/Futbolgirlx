// Data service abstraction (Prompt 8).
// UI components import from `data/index.ts` and get either the mock or the live
// provider depending on USE_MOCK_DATA. No UI code ever touches the flag directly.
//
// Extended in Prompts 9-12 to also serve players + analytics.

import type { Club, ClubAnalytics, League, Player, Tradable } from '../types';
import { USE_MOCK_DATA } from '../config';
import {
  mockClubsForLeague, MOCK_CLUBS, MOCK_CLUBS_BY_ID, MOCK_ANALYTICS,
  MOCK_PLAYERS, MOCK_PLAYERS_BY_ID, mockPlayersForClub,
  LEAGUES as MOCK_LEAGUES, leaguesForClubLeagueIds,
} from './mockData';

export interface DataService {
  listLeagues(availableLeagueIds?: Iterable<string>): Promise<League[]>;
  listClubs(leagueId: string): Promise<Club[]>;
  getClub(clubId: string): Promise<Club | null>;
  listPlayers(clubId: string): Promise<Player[]>;
  getPlayer(playerId: string): Promise<Player | null>;
  getAnalytics(clubId: string): Promise<ClubAnalytics | null>;
  /** Optional: return a "buzz" narrative (DeepSeek). Stubbed in mock. */
  getBuzz(entity: Tradable): Promise<string>;
}

// ---- Mock provider ------------------------------------------------------------

const MockProvider: DataService = {
  async listLeagues(availableLeagueIds) {
    return availableLeagueIds ? leaguesForClubLeagueIds(availableLeagueIds) : MOCK_LEAGUES;
  },
  async listClubs(leagueId) { return mockClubsForLeague(leagueId as League['id']); },
  async getClub(clubId) { return MOCK_CLUBS_BY_ID[clubId] ?? null; },
  async listPlayers(clubId) { return mockPlayersForClub(clubId); },
  async getPlayer(playerId) { return MOCK_PLAYERS_BY_ID[playerId] ?? null; },
  async getAnalytics(clubId) { return MOCK_ANALYTICS[clubId] ?? null; },
  async getBuzz() {
    return 'Buzz is generated locally in mock mode. Connect DeepSeek for live narrative.';
  },
};

// ---- Live provider (API-Football + DeepSeek) — STUB --------------------------
// Keys are empty stubs for now. Swap the implementation bodies when keys are set.

const LiveProvider: DataService = {
  async listLeagues(availableLeagueIds) {
    // League access follows the clubs actually supplied by the active data source.
    return availableLeagueIds ? leaguesForClubLeagueIds(availableLeagueIds) : MOCK_LEAGUES;
  },
  async listClubs() {
    // TODO: teams + standings + fixtures from API-Football; buzz from DeepSeek.
    return [];
  },
  async getClub() {
    // TODO: assemble a single Club from API-Football + DeepSeek.
    return null;
  },
  async listPlayers() {
    // TODO: API-Football `/players?team=...&season=...` -> Player markets.
    return [];
  },
  async getPlayer() {
    return null;
  },
  async getAnalytics() {
    // TODO: backfill from the Python script output (Prompt 11) stored in Supabase.
    return null;
  },
  async getBuzz() {
    // TODO: POST to DeepSeek chat completions with a fan-interest prompt.
    return 'Live buzz unavailable until DeepSeek API key is configured.';
  },
};

export const dataService: DataService = USE_MOCK_DATA ? MockProvider : LiveProvider;

export { MOCK_CLUBS, MOCK_CLUBS_BY_ID, MOCK_PLAYERS, MOCK_ANALYTICS };
export { NWSL_CLUBS, NWSL_CLUBS_BY_ID, NWSL_PLAYERS } from './nwslData';
export { WSL_CLUBS } from './wslData';
export { LIGAF_CLUBS, LIGAF_CLUBS_BY_ID } from './ligaFData';
export { PREMIERE_LIGUE_CLUBS, PREMIERE_LIGUE_CLUBS_BY_ID } from './premiereLigueData';
export { WE_LEAGUE_CLUBS } from './weLeagueData';
export { SAUDI_WPL_CLUBS } from './saudiWplData';
export { TOPPSERIEN_CLUBS } from './toppserienData';
export { BELGIAN_SUPER_LEAGUE_CLUBS } from './belgianSuperLeagueData';
export { USL_SUPER_LEAGUE_CLUBS } from './uslSuperLeagueData';
export { NSL_CLUBS } from './nslData';
export { OEFB_FRAUEN_CLUBS } from './oefbFrauenData';
export { WK_LEAGUE_CLUBS } from './wkLeagueData';
