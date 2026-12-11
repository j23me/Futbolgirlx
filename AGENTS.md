# Futfex project rules (read this first, every session)

*Written 9 December 2026. Applies to every AI coding tool (Copilot, Grok Build, Claude) and every person.*
*Copy this file to `docs/PROJECT_RULES.md` and to the repo root as `AGENTS.md`.*

Futfex ("female football exchange") is a free-to-play virtual stock market for women's football clubs. Users get 10,000 FXD of virtual currency. FXD and game items have no cash value and cannot be withdrawn.

---

## 1. Hard rules (never break)

1. **Never touch the hosted Supabase project.** Only the owner does that, by hand, in filename order, after local tests pass.
2. **Never read or print `.env`.** Never use or ask for the `service_role` key. Only the Supabase URL and anon key go in the app.
3. **Never edit a migration that exists.** Add a new file. Before choosing a filename, run `ls supabase/migrations` and use the next free timestamp. Never reuse one.
4. **Valuation proposals:** When the owner explicitly requests it, the assistant may propose provisional per-club valuations using cited, dated sources and clearly explained judgment. Do not mechanically derive values from league rank, results, revenue, or equity. Label proposals provisional; do not add them to the register, source data, or migrations until the owner approves the exact values. Do not use unsourced AI summaries as evidence.
   - Valuation reflects the whole club's brand and backing, including the men's side, not only the women's team.
5. **No cash-out or financial services.** No cash-out, gift cards, crypto, KYC or bank linking. Optional GBP-priced virtual-currency packs and game features may be sold through Stripe when explicitly requested by the owner. Never put Stripe secrets or privileged database credentials in the client; never use the Supabase `service_role` key. Purchased currency and features remain non-redeemable.
6. **The UI never shows official club names or logos.** It shows the ticker first and a city or place label (`display_name`). Run `npm run check:names` and show the output.
7. **Copy says "free-to-play game" and "virtual currency", and clearly discloses optional paid features.** Never "invest", "guaranteed" or promises of gains.
8. **Never show the long-run price** (`anchor_price`, `base_anchor_price`) anywhere in the UI.
9. **Unknown values display "n/a", never 0.** No confidence grades (High/Low). Provenance labels only: "Forbes 2026" or "Futfex valuation".
10. **No invented data.** If a number (capacity, rank, valuation) was not supplied by the owner, leave it null and report it. Do not fill it in.

### Optional feature store prices (GBP)

- FXD Bailout Packs: 5,000 FXD £1.99; 15,000 FXD £4.99; 100,000 FXD £19.99.
- Portfolio Reset: £2.99 one-time.
- Margin / Leverage Pass: £4.99; user chooses 2x or 5x.
- Short-Selling Unlock: £3.99 one-time.
- Overdraft Protection: £1.99 per use.
- Prices are owner-supplied amounts relabelled in GBP; do not convert or change them without owner approval. Do not invent the remaining feature-store entries. Do not fill it in.

## 2. How to work

- One commit per step, with a clear message.
- After every step run: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run check:names`, and all SQL tests in `supabase/tests/` plus `bash supabase/tests/run_concurrency_test.sh`.
- Every number in a report must come from output of that run. If it was not run, write NOT CHECKED.
- Do not weaken or rewrite a test to make it pass without showing the before/after diff and saying why.
- Do not add things that were not asked for (extra migrations, UI changes, new data). If something else needs fixing, list it in the report and stop.
- Run SQL tests locally by piping into the container:
  `docker exec -i supabase_db_Futbolgirlx psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/<file>.sql`

## 3. Pricing model (all values live in `market_config`)

| Rule | Value |
|---|---|
| Shares per club, every league | **10,000,000** (`float_shares`) |
| Starting price | `valuation_usd / 10,000,000` (`initial_price`) |
| Base level | `initial_price × (1 + position_adj)` (`base_anchor_price`) |
| Position adjustment | From the **final regular-season rank**: +6% (1st) to −6% (last), linear, scaled to the league's club count. No rank (promoted/new) = 0%. Playoffs never count. |
| Demand | Long-run level = base level × (1 + `shares_held` / depth), clamped to 0.5× to 2× `initial_price`. Buy then sell returns it exactly. |
| Depth | Originally `supply_depth` = 5000 shares. Migration `…03_value_based_supply_depth` changes it to FXD-based depth per club so equal spend moves every club by the same %. Check that migration for the current definition. |
| Trade impact | Instant move = `min(5%, size / depth)` |
| Spread | 0.2% total (buy at ask, sell at bid). Max order 100,000 shares. The system is always the counterparty. |
| Tick | Every minute: ±~0.4% noise plus a 1% pull toward the long-run level, within 0.5×–2×. |
| Float cap | `execute_trade` refuses a buy that would take `shares_held` above `float_shares`. |

Position adjustment formula used in league migrations:
`round(0.06 * (club_count - 1 - (final_rank - 1) * 2) / (club_count - 1), 5)`, and `0` when `final_rank` is null.
Note: if a league has more clubs than ranked clubs (for example Sweden: 14 clubs, 12 ranked), the lowest ranked club does not reach −6%. That is accepted.
If a supplied final rank exceeds the current market club count after a roster contraction, retain the supplied `final_rank` and cap only the adjustment rank at the current club count. USL's Fort Lauderdale club retains rank 9 while its adjustment uses the current 8-club size.

## 4. Tickers

- Column `clubs.id` **is** the ticker. Must match `^[A-Z0-9]{2,5}$` and be unique across **all** leagues.
- Rule (updated 4 Dec 2026): **3 to 5 letters taken from the club's name or place** (2 only for legacy NWSL tickers such as `LA`, `KC`, `SD`, `NC`). Never a club nickname. Never changed once trades exist; the rename guard in migrations refuses if trades or holdings exist.
- Before adding a league, check every new ticker against all existing tickers.

## 5. Migrations: order and pattern

### Order (filename order; confirm the real list with `ls supabase/migrations`)

| # | File | What it does |
|---|---|---|
| 1 | `20261122000001_schema.sql` | Tables, RLS, wallet/ledger, `market_config` |
| 2 | `20261122000002_trading.sql` | `execute_trade`, `tick_prices`, `prune_price_ticks` |
| 3 | `20261129000001_history.sql` | Daily candles, portfolio snapshots, `price_history` |
| 4 | `20261201000001_supply_pricing.sql` | Demand-sticks pricing, `shares_held`, `base_anchor_price`, `recompute_anchors` |
| 5 | `20261202000001_rename_tickers.sql` | AC→LA, GTH→NYNJ (FK cascade, refuses if trades exist) |
| 6 | `20261202000002_damallsvenskan_market.sql` | Sweden league + 14 clubs |
| 7 | `20261203000001_wsl_market.sql` | WSL league + 14 clubs |
| 8 | `20261203000002_share_count_and_float_cap.sql` | All leagues to 10M shares; float cap in `execute_trade` |
| 9 | `20261203000003_value_based_supply_depth.sql` | FXD-based depth per club *(name from chat; verify)* |
| 10 | `20261203000004_…` Swedish ticker rename | Initials → geographic tickers *(name from chat; verify)* |
| 11 | `20261204000001_owner_valuations.sql` | Owner valuations for WSL and Sweden |
| 12 | `20261204000002_damallsvenskan_stadium_capacity.sql` | **Not requested by the owner. Review every value and its source before applying.** |
| 13 | `20261204000003_rename_wsl_tickers.sql` | WSL tickers → CHEL, ARS, MANB, MANR, TOT, LIV, AST, EVE, WHM, BRTN, BIRM, CRYS, LCL, CHAR |

The eight owner-approved expansion markets are added by the later local migrations `20261212000001_we_league_market.sql` through `20261212000008_wk_league_market.sql`, in the league order listed in the roadmap. The list above is not exhaustive; inspect `supabase/migrations` for the full current filename order.

**Hosted status (owner-reported 9 Dec 2026):** The owner reports having run the pending migrations in hosted Supabase. Exact applied versions, league data, and cron status have not been independently verified; do not query the hosted project. Update this line only from owner confirmation.

**Expansion-market status:** The owner confirmed that the original eight expansion-market migrations and the additive rank-correction migration `20261212000009_expansion_rank_corrections.sql` were applied in the hosted Supabase SQL Editor. Owner-provided SQL Editor results confirm the expected corrected ranks and position adjustments for the Belgian and USL markets and Südburgenland. Exact hosted migration history has not been independently inspected; do not query hosted Supabase.

### Pattern for adding a league (one new migration per league)

1. `insert into public.leagues (id, name, country, season_label, club_count) … on conflict (id) do update`.
2. A `with` block of `values` rows: `ticker, name, display_name, city, stadium, valuation_usd, final_rank` plus status flags.
3. Compute in SQL: `initial_price = valuation_usd / 10000000`, `position_adj` (formula above), `anchor_price = initial_price × (1 + position_adj)`.
4. `insert into public.clubs`: `float_shares = 10000000`, `valuation_source = 'Futfex valuation'`, `season_label` = last completed season, extra facts in `data` jsonb (provenance, `asOfDate`, notes).
5. `insert into public.price_ticks (club_id, price, source) … 'seed'` at `initial_price`.
6. Then `select public.recompute_anchors();`.
7. Guard: any migration that changes existing clubs must refuse if trades or holdings exist for them.
8. Add `supabase/tests/<league>_market.sql` (counts, ticker format, prices, ranks) and keep all older tests green.

### Where valuation data lives (keep these in sync; a fresh reset must match)

- `data/*.csv` (club, ticker, valuation, final_rank, status, season label)
- `data/expansion_markets_2026-12-11.csv` (owner-approved values, supplied final/current standings, provenance, and explicit missing ranks for these eight markets)
- League data files in `src/data/` (`nwslData.ts`, `damallsvenskanData.ts`, `wslData.ts`, one per league)
- `supabase/seed.sql` (NWSL, generated from `src/data/futbolx_data.json`; regenerate, never hand-edit)
- The league migration (all other leagues)

Changing a valuation = change all four, plus a new migration if the club is already hosted.

## 6. League hierarchy (by valuation tier, highest first)

| Tier | League | Clubs | Range ($M) | Season label | Status |
|---|---|---|---|---|---|
| Stand-outs | Barcelona, Lyon, Real Madrid, PSG (inside their leagues) | 4 | 500–900 | — | planned |
| 1 | WSL (England) | 14 | 170–500 | 2026-27 | local, not hosted |
| 2 | NWSL (USA) | 16 | 130–340 | 2026 | **hosted, live** |
| 3 | Bundesliga Frauen (Germany) | 14 | 50–220 | 2025-26 | planned |
| 3 | Liga F (Spain), excl. BARC/MADR | 16 | 50–180 | 2025-26 | planned |
| 3 | D1 Arkema (France), excl. LYON/PARS | 12 | 50–150 | 2025-26 | planned |
| 4 | Serie A Femminile (Italy) | 12 | 35–110 | 2025-26 | planned |
| 4 | Liga MX Femenil (Mexico) | 18 | 30–90 | 2025-26 (aggregate) | planned |
| 5 | Brasileirão Feminino (Brazil) | 20 | 20–50 | 2026 | planned |
| 5 | A-League Women (Australia) | 11 | 22–40 | 2025-26 | planned |
| 6 | Damallsvenskan (Sweden) | 14 | 13–35 | 2026 (2027 list) | local, not hosted |

Reasoning: clubs backed by men's football are worth more; Brazil and Australia sit slightly above Sweden because their clubs are not under the same sponsor and weather pressure; within a league the spread is about 3–4×, except the four stand-outs.

The owner approved provisional values on 11 December 2026 for eight additional markets. All are above Damallsvenskan; no relative league order is assigned among them:

| League | Range (USD M) |
|---|---:|
| WE League | 40–100 |
| Saudi Women's Premier League | 75–260 |
| Toppserien | 40–75 |
| Belgian Women's Super League | 40–85 |
| USL Super League | 55–90 |
| Northern Super League | 55–90 |
| ÖFB Frauen-Bundesliga | 40–90 |
| WK League | 40–80 |

Eredivisie Vrouwen is also intended to sit above Damallsvenskan, but its per-club values remain unapproved and must stay out of the register, source data, and migrations.

## 7. Owner valuation register ($M; ticker, value)

Valuation = value × 1,000,000 USD. Starting price = value / 10.

**NWSL (set):** LA 340, KC 325, BAY 230, SD 225, WAS 215, POR 205, SEA 195, NYNJ 190, DEN 180, NC 155, ORL 150, HOU 146, CHI 144, UTA 142, LOU 140, BOS 130.

**WSL (set):** CHEL 500, ARS 480, MANB 450, MANR 440, TOT 340, LIV 300, AST 290, EVE 270, WHM 250, BRTN 240, BIRM 200, CRYS 190, LCL 180, CHAR 170.

**Damallsvenskan (set):** HIS 35, HAM 33, MAL 30, ROS 28, SOL 24, DJU 22, KRI 22, GOT 20, PIT 19, VIT 18, BRO 17, BRS 15, ESK 14, NOR 13.

**WE League (owner-approved provisional values, 11 Dec 2026):** URAW 100, TVER 95, CERZ 90, INAC 85, SANF 75, OMIY 70, JEF 65, VEGA 60, NOJI 55, ALBN 50, CHIF 45, NAGN 40.

**Saudi Women's Premier League (owner-approved provisional values, 11 Dec 2026):** NASR 260, HILA 240, ITTI 220, AHLI 210, QADS 160, ULA 140, NEOM 130, TARA 75.

**Toppserien (owner-approved provisional values, 11 Dec 2026):** BRAN 75, ROSB 65, VLER 60, AAFK 55, LYN 50, STAB 48, HAUG 46, HONE 43, MOLD 42, LSK 41, ROA 40, BODO 40.

**Belgian Women's Super League (owner-approved provisional values, 11 Dec 2026):** ANDR 85, BRUG 80, LEUV 75, GENK 60, STAN 55, RAAL 50, GENT 45, ZULT 40.

**USL Super League (owner-approved provisional values, 11 Dec 2026):** CARS 90, DCPO 85, JAX 80, BKLY 75, DALL 75, LEX 70, TBSU 60, FTLU 55.

**Northern Super League (owner-approved provisional values, 11 Dec 2026):** TORO 90, MTLR 85, VANC 80, OTTA 70, CALG 60, HALI 55.

**ÖFB Frauen-Bundesliga (owner-approved provisional values, 11 Dec 2026):** SALZ 90, AUWI 85, STPL 80, STUR 75, VIEN 60, RAPI 58, LASK 55, ALTA 50, KLEI 45, SUED 40.

**WK League (owner-approved provisional values, 11 Dec 2026):** SUWO 80, INHY 75, GYKH 75, HWKS 70, SANM 55, SEOUL 55, SEJO 50, GANG 40.

**Liga F (planned):** BARC 900, MADR 600, ATLM 180, BILB 110, SANS 100, VALE 90, SEV 85, ESPY 75, GRAN 70, TEN 65, CORU 65, MCFF 60, ALAV 60, BADA 55, EIB 55, LOGR 50.

**D1 Arkema (planned):** LYON 700, PARS 500, PAFC 150, MARS 90, NANT 80, FLEU 75, STRA 70, MONT 65, DIJO 60, TOUL 60, HAVR 55, SMAL 50.

**Bundesliga Frauen (planned):** MUNI 220, WOLF 200, FRNK 120, HOFF 85, LEVK 80, BREM 75, STUT 75, KOLN 70, LEIP 70, FREI 65, HAMB 65, UNIB 60, MAIN 55, NURN 50.

**Serie A Femminile (planned):** TORI 110, ROMA 100, INTE 90, MILN 90, FIOR 70, COMO 55 (Como 1907, promoted, no rank), NAPL 55, LAZI 50, SASS 40, PARM 40, COMW 40 (FC Como Women, 8th), TERN 35.

**Liga MX Femenil (planned):** AMER 90, UANL 90, MTY 90, GUAD 80, PACH 60, CAZL 60, TOLU 55, UNAM 55, LEON 45, ATLS 45, JUAR 35, TIJU 35, SLP 35, PUEB 35, TORR 35, QUER 30, MAZA 30, NECA 30.

**Brasileirão Feminino (planned):** SAOP 50, CORI 50, FLAM 45, PALM 45, BAHI 35, CRZR 35, INTR 35, GREM 30, FLUM 30, SANT 30, ATMG 30, VASC 25 (promoted), FERR 22, BRAG 22, JUVE 22, ITAB 20 (promoted), MIXT 20, AMMG 20, MINB 20 (promoted), PIAU 20 (promoted).

**A-League Women (planned):** MELC 40, MELV 35, SYDN 35, WELL 30, BRIS 28, WSYD 27, ADEL 26, PERT 24, CCST 22, NEWC 22, CANB 22.

## 8. What each new league needs from the owner

- Final regular-season table of the last completed season: club, final rank, status (and season label). Promoted/new clubs have no rank.
- Current-season club list with promoted, relegated, new and folded clubs marked.
- Mexico only: which tournament counts, and the order of places 15–18 (Puebla, Santos, Necaxa, Querétaro).
- Not needed: finances, attendance, capacity, owners. They are optional display data.

## 9. Open items

- Review migration 12 (Swedish stadium capacities): whose numbers, and why was it in the valuation commit?
- Check the equal-spend test in `share_count_and_float_cap.sql` still proves KC and SOL move by the same % for the same FXD spend.
- Trademarks; Cloudflare redeploy after the owner confirms the current hosted migration version.
- Bots (after the beta): real `auth.users` rows with `is_bot`, trading through `execute_trade`, run by a service-role-only `run_bots()` on cron; excluded from all real metrics.

## 10. Starter prompt for any new AI tool

> Read `AGENTS.md` / `docs/PROJECT_RULES.md` fully before doing anything. Follow section 1 exactly. Run `ls supabase/migrations` and use the next free timestamp. Valuations come only from section 7. Report only numbers from this run's output; mark anything else NOT CHECKED.
