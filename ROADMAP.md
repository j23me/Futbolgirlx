# Futfex Roadmap

*Canonical roadmap. Updated 11 December 2026. Target: prepare for owner-approved go-live on 12 December; this is a target, not a guarantee.*

## Current status

Futfex is a free-to-play football-club market game using non-redeemable virtual FXD. Core account, market, trading, portfolio, history, order, stream, store-preview, and admin features are implemented locally. The app uses Supabase for shared market/account data and Cloudflare for the frontend deployment.

The owner confirmed that the repository's migrations have been applied in the hosted Supabase SQL Editor. On 11 December, owner-run read-only SQL checks confirmed the `BUND` and `SERIEA` league rows, 14/14 Bundesliga clubs and 12/12 Serie A clubs with latest prices, and trade-function permissions (`anon` denied, `authenticated` allowed). The first preview build was missing the Vite Supabase variables, so its client could not load hosted clubs. The owner added them to the ignored local `.env`; a production build guard now prevents this failure from being published. The preview Worker, `https://futfex-preview.tomtom24.workers.dev`, has been rebuilt and redeployed; its homepage, JS/CSS assets, and SPA fallback return HTTP 200. The existing production URL was not changed. The assistant has not accessed hosted Supabase. Production behavior still needs a user-run smoke check.

On 11 December, the latest UI bundle was explicitly deployed to the isolated `futfex-preview` Worker. Homepage, JS/CSS assets, and SPA fallback returned HTTP 200. The production Worker was not changed. Market-data and visual checks still need the owner's browser review.

The league switcher now scrolls within the viewport, NSL, Toppserien, and WK League show "Live", and Home's "View all" opens a dedicated all-leagues list. The all-leagues page now shows the same current league index as Stream. The account sign-up confirmation replaces the form and includes a resend action; on 11 December, the owner again reported that no confirmation email arrived after signing up on the preview. Delivery remains unverified and requires an owner-side Supabase Auth email-provider/log check. A password-reset request and recovery flow is now implemented and deployed to the isolated preview; homepage, JS/CSS assets, and SPA fallback returned HTTP 200. The reset email and redirect URL still need an owner-run end-to-end check. Production was not changed.

Italy's missing ranks are addressed by additive migration `20261212000010_serie_a_rank_corrections.sql`. It records the 2025-26 final ranks for returning clubs, keeps promoted Como 1907's `final_rank` null for price adjustments, and stores the 2026-27 current standings rank for all 12 clubs as of 22 November 2026. The current standings source is [the 2026-27 Serie A table](https://it.wikipedia.org/wiki/Serie_A_2026-2027_(calcio_femminile)#Classifica); the prior-season ranks are sourced from [the 2025-26 final table](https://en.wikipedia.org/wiki/2025%E2%80%9326_Serie_A_(women)#League_table). The migration and all 26 standalone SQL tests passed locally. The owner applied the migration in the hosted SQL Editor and shared query results confirming the current and final ranks and position adjustments for all 12 clubs. The assistant did not access or change hosted Supabase.

The owner then reported that German and Italian markets were still absent and no error was visible on Home. The guest Home screen hid the market-load error, and the error handler discarded Supabase's plain-object error message. Home now shows an accessible market-data error, with a regression test covering the guest view. Owner-run SQL Editor checks under the `anon` role returned rows from `clubs`, `latest_prices`, and `market_config` within a 5-second timeout, while the browser identified `latest_prices` as the timed-out request. Added a migration that rewrites the view as one indexed latest-tick lookup per club, plus a SQL regression test for result parity and anon read access. Local reset, migration application, and SQL tests pass; the local anon query plan uses the existing index and returned 147 latest-price rows in 1.615 ms. The owner applied the migration to hosted Supabase and confirmed both German and Italian market cards now appear on the preview. On 11 December, the owner confirmed the preview league pages and their club lists/prices were checked. The assistant has not accessed hosted Supabase.

The League Market tab now includes the selected league's index and 24-hour change below search and above the club list. Search uses internal club-name aliases, including the owner's supplied 2026–27 Serie A Femminile roster (Como 1907 and FC Como remain distinct; Juventus maps to TORI); standalone FC/AC prefixes are ignored and city names remain searchable. Search results and the rest of the UI continue to show only tickers and place labels. No hosted database changes were made for this work.

### Verified locally on 11 December

- Fixed app mappings for the hosted `BUND` and `SERIEA` league IDs so German and Italian market rows map to selectable app leagues.
- Local migration reset succeeded through `20261211000001_optimize_latest_prices.sql`.
- Local smoke query returned 14 Bundesliga clubs and 12 Serie A clubs, each with a seed price tick.
- Frontend tests: 116 passed across 21 files; typecheck passed.
- All standalone SQL tests, including the latest-prices regression test, passed. The concurrency suite passed with 400 trades, zero deadlocks, zero wallet reconciliation differences, and zero `shares_held` mismatches.
- Search regression verifies that a real club name and an FC-prefixed query find the ticker while keeping the official name out of rendered results. League Market summary placement and index behavior tests pass.
- The Serie A rank-correction migration applied locally; its focused SQL test and all 26 standalone SQL tests passed. The 2025-26 final ranks are separate from the current-rank snapshot dated 22 November 2026; promoted Como 1907 has a current rank but no prior-season top-flight rank. The concurrency runner was NOT CHECKED because it resets the local Supabase database.
- Under local `anon` role, `EXPLAIN ANALYZE` confirmed `price_ticks_club_time` index scans and returned 147 latest-price rows in 1.615 ms. Local results do not prove hosted query performance.
- Lint passed with one existing Fast Refresh warning in `src/state/AppContext.tsx`.
- Production build passed with the existing large-chunk warning. `npm run check:names` passed for 117 UI names.
- The prior expansion catalog check confirmed the original eight league rows and 72 clubs matched their CSV and TypeScript records, with 219 unique valid tickers. The new rank-correction migration and focused rank assertions have since passed local validation.
- After adding the expansion markets, all 25 standalone SQL tests passed. The concurrency suite passed with 400 trades, zero deadlocks, zero wallet reconciliation differences, and zero `shares_held` mismatches.
- Frontend tests passed: 118 tests across 21 files. Typecheck passed; lint had zero errors and the existing Fast Refresh warning; production build passed with the existing large-chunk warning. `npm run check:names` reported no official names in UI source.

These are local results only. They do not prove hosted configuration, production deployment, or live user flows.

## Go-live checklist

### Today — finish and hand off

- [x] Reconcile `BUND` and `SERIEA` IDs between the database and app league catalog.
- [x] Reset local Supabase through all migrations and run local SQL and concurrency tests.
- [x] Run frontend typecheck, lint, tests, production build, and official-name check.
- [x] Owner-run hosted SQL smoke check confirmed German/Italian club counts, latest prices, and trade-function permissions.
- [x] Review and commit the German/Italian app mapping fix.
- [x] Fail production builds when the required Supabase URL or anon key is missing.
- [x] Rebuild and redeploy the configured app to an isolated Cloudflare preview; verify homepage, assets, and SPA fallback.
- [x] Optimize `latest_prices` with an additive migration; validate local result parity, anon access, and indexed query plan.
- [x] Owner applied `20261211000001_optimize_latest_prices.sql` in hosted Supabase.
- [x] Owner confirmed German and Italian market cards appear on the preview after the hosted view optimization.
- [x] Add search-only aliases for official club-name queries and normalize FC/AC prefixes without displaying those names.
- [x] Show the selected league index and 24-hour change in its Market tab.
- [x] Rebuild and deploy the latest league-navigation fixes to the isolated preview; homepage, assets, and SPA fallback returned HTTP 200.
- [x] Show league index prices on the all-leagues page and replace sign-up form with an email-verification state and resend action; preview static checks returned HTTP 200.
- [x] Add password-reset email request and recovery-link password update; deploy to the isolated preview and verify its homepage, assets, and SPA fallback.
- [ ] Owner tests password reset end-to-end after confirming SMTP delivery and the preview redirect URL is allowed in Supabase Auth.
- [x] Owner checked the preview league pages and confirmed their club lists and prices load.
- [ ] Owner verifies a confirmation email arrives after signup/resend; check Supabase email delivery settings if it does not.
- [x] Source and populate Serie A final ranks from the last completed regular-season standings; keep promoted Como 1907 unranked for final-rank pricing and show its sourced current-season rank.
- [x] Owner applied `20261212000010_serie_a_rank_corrections.sql` in the hosted Supabase SQL Editor and confirmed the ranks with a read-only query.
- [ ] Owner phone-check the preview's visual layout and German/Italian league selection.
- [ ] Owner confirms the production URL, auth redirect configuration, email confirmation/sender, admin access, and scheduled jobs.

### Tomorrow — release only if all launch gates pass

- [ ] Promote the validated preview build to the production Worker after owner verification.
- [ ] On the production URL, test sign-up/sign-in, email confirmation, onboarding, league selection, club detail, buy/sell, portfolio/history, watchlist, and sign-out.
- [ ] Confirm Germany and Italy appear and open; verify their clubs/prices load.
- [ ] Confirm price ticks/realtime updates and admin-only access work; verify a non-admin cannot access admin functions.
- [ ] Confirm the visible copy describes a free-to-play game and virtual currency; verify no cash-out, real-money trading, or disabled checkout claims are misleading.
- [ ] Check mobile layouts, browser console/network errors, error handling, and privacy/disclaimer links.
- [ ] If any critical check fails, hold the public launch; fix and rerun the affected checks.
- [ ] If all checks pass, owner makes the go-live decision and monitors the initial release.

### Owner-run hosted SQL smoke check — completed 11 December

The owner ran these read-only queries in the hosted Supabase SQL Editor. Results confirmed `BUND` (Germany, 2025-26, 14 clubs), `SERIEA` (Italy, 2025-26, 12 clubs), latest prices for all clubs, and the expected trade-function permissions. No credentials were shared.

```sql
select id, name, country, season_label, club_count
from public.leagues
where id in ('BUND', 'SERIEA')
order by id;

select c.league_id,
       count(*) as clubs,
       count(*) filter (where p.club_id is not null) as clubs_with_latest_price
from public.clubs c
left join public.latest_prices p on p.club_id = c.id
where c.league_id in ('BUND', 'SERIEA')
group by c.league_id
order by c.league_id;

select
  has_function_privilege('anon', 'public.execute_trade(text,text,bigint)', 'EXECUTE') as anon_can_trade,
  has_function_privilege('authenticated', 'public.execute_trade(text,text,bigint)', 'EXECUTE') as authenticated_can_trade;
```

Expected: both league rows exist with their respective catalog sizes; all clubs have a latest price; `anon_can_trade` is false and `authenticated_can_trade` is true. If a function-signature lookup errors, report the exact error rather than changing grants.

**Hosted safety:** the owner applies SQL in Supabase. Do not share `.env`, keys, passwords, or `service_role` credentials. No hosted database changes are part of this roadmap.

## Delivered locally

- Supabase schema, RLS, virtual wallets, append-only ledger/trades, atomic trades, price ticks, history, snapshots, and concurrency coverage.
- Market catalog and migrations for NWSL, WSL, Damallsvenskan, Liga F, France, Liga MX, Brazil, Australia, Germany, and Italy.
- Portfolios, trade history, watchlists, profile, CSV export, standings/market screens, price charts, and conditional price-trigger orders.
- Stream league indices and a Feature Store preview; checkout remains disabled.
- Admin market/economy dashboard, audited market pauses, and wallet corrections. Valuations remain owner-managed and read-only.
- Local security mitigations for verified trading and public club-column access.

## Market expansion — implementation complete; supplied-rank corrections locally validated

The owner supplied current and completed-season tables for the eight markets below and approved the provisional per-club USD values recorded in [AGENTS.md](./AGENTS.md) and [docs/PROJECT_RULES.md](./docs/PROJECT_RULES.md). The owner's instruction is that all nine queued markets, including Eredivisie Vrouwen, should sit above Damallsvenskan; no additional relative league order is assumed. The values and league rows for these eight are present locally in separate migrations with local SQL regression tests. The owner confirmed that the original eight expansion-market migrations and the additive rank-correction migration were applied in the hosted Supabase SQL Editor, and shared query results confirming the expected corrected ranks and adjustments. Hosted migration history was not independently inspected.

1. WE League (Japan)
2. Saudi Women's Premier League (Saudi Arabia)
3. Toppserien (Norway)
4. Belgian Women's Super League (Belgium)
5. USL Super League (United States)
6. Northern Super League (Canada)
7. ÖFB Frauen-Bundesliga (Austria)
8. WK League (South Korea)

Position adjustments use supplied final regular-season ranks; playoff standings and results do not affect them. The owner has now supplied the Belgian 2025–26 regular-competition ranks and the USL 2025–26 final regular-season ranks. RAAL remains unranked because it replaced Westerlo for 2026–27; Spokane Zephyr's rank is not added because it is absent from the current USL roster. Fort Lauderdale retains its supplied 9th-place rank while its adjustment is capped at the current eight-club market size. The owner also supplied Austria's complete 2025–26 regular-season table: Südburgenland is 10th and remains in the top flight after Neulengbach's withdrawal; Rapid Wien was in the second tier and therefore has no top-flight final rank. Al-Taraji remains unranked because no prior-season top-flight position was supplied. Current table placements remain separate from final ranks.

The separate Eredivisie Vrouwen request remains unimplemented because the owner has not approved exact per-club values. Its 2025–26 and 2026–27 tables and the De Graafschap/Hera United promotion-relegation correction are recorded in the conversation; do not invent the missing valuation set.

## Market expansion — implementation tracking

- [x] Finish app data integration, migrations, and one focused local SQL test per approved market.
- [x] Verify all new tickers against the full existing club catalog and validate static data against the CSV source register.
- [x] Run the required frontend and local SQL/concurrency checks.
- [x] Owner confirmed the original eight expansion-market migrations and `20261212000009_expansion_rank_corrections.sql` were applied in hosted Supabase via SQL Editor; owner-run query results confirmed the corrected rank data.
- [ ] Owner confirms hosted counts/prices and verifies each new market in the app.

### Preliminary brand-halo research leads — not verified market data

The user-shared summary highlights Ajax, PSV, Feyenoord; Al-Nassr, Al-Hilal, Al-Ittihad, Al-Ahli, Al-Qadsiah, NEOM SC; Anderlecht and Club YLA; RB Omiya Ardija, Urawa, Cerezo Osaka, Tokyo Verdy Beleza, INAC Kobe; DC Power, Brooklyn, Dallas Trinity, Carolina Ascent; AFC Toronto, Montreal Roses, Vancouver Rise; Rosenborg, Brann, Vålerenga; Austria Wien, Sturm Graz, SKN St. Pölten, and a future Red Bull Salzburg women's-side candidate; and, for WK League, Incheon Hyundai Steel Red Angels, Suwon FC Women, and FC Seoul. Treat these only as candidates to verify for current league membership, parent ownership, and support. They are not approved club rosters, sourced financial facts, or valuation inputs.

## Remaining before a broader public launch

- [ ] Add and publish Terms and Privacy pages; complete owner/legal review of trademarks, real-world league/player data, and non-affiliation language.
- [ ] Confirm support, monitoring, incident response, and feedback handling for users.
- [ ] Decide whether a licensed live football-data provider is in scope. No live standings/results ingestion is connected; do not describe the simulated market as driven by live match results.
- [ ] Review source/provenance and missing-value handling for all visible club facts.
- [ ] Consider a limited closed beta before wider promotion.

## Deferred until after launch decision

- Licensed live match, fixture, and standings ingestion.
- Fantasy/private leagues, tournaments, leaderboards, and player markets.
- Paid features or Stripe checkout. These require explicit owner approval, legal/provider review, and must remain non-redeemable; no cash-out, gift cards, crypto, KYC, or bank linking.

## Product and data guardrails

- Follow [AGENTS.md](./AGENTS.md) and [docs/PROJECT_RULES.md](./docs/PROJECT_RULES.md).
- Keep the product free-to-play with virtual currency; never imply investment, guaranteed gains, or real-money value.
- Valuations are owner inputs, never formulas. Unknown values stay null and display as “n/a”; do not invent facts.
- UI shows ticker and place label, never official club names/logos or long-run anchor prices.
- Never edit an existing migration. Test locally and add a new migration for future database changes.
- Never read `.env` or use the hosted `service_role` key. Hosted database work stays owner-controlled.

## Later roadmap

1. **Production readiness:** finish the go-live checklist and record owner-confirmed production results.
2. **Market expansion:** finish the eight approved local markets above; obtain exact owner-approved valuations for Eredivisie Vrouwen before implementing it.
3. **Closed beta:** gather structured feedback, monitor errors, and tune simulated market mechanics based on usage.
4. **Live football data:** select and license a source, implement server-side ingestion with provenance/error reporting, and only then connect approved results to the market.
5. **Fantasy and monetization:** make product/legal decisions after beta; implement only explicitly approved features under the guardrails above.
