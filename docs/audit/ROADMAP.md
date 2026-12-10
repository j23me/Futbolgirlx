# Futfex Roadmap

*Last updated: 10 December 2026*

## Current status

The local application has moved well beyond the original three-market prototype. It now includes Supabase-backed authentication, trading and portfolio data; league and club markets; a stream screen with league index charts; and an admin dashboard. Local code and migrations are not proof that the corresponding changes are deployed to the hosted project.

- **Hosted Supabase:** The owner previously reported applying earlier migrations. The exact hosted migration version, current data, and scheduled jobs have not been independently verified. Do not query or change the hosted project. The admin dashboard expansion migration is local and still requires owner review and manual application if approved.
- **Production deployment:** Deployment and production behavior have not been independently verified.
- **Market catalog:** The static club catalog and database migrations are not fully synchronized. Local database migrations include Bundesliga and Serie A markets that are not in the mock club catalog; confirm their league IDs, selector entries, and screen exposure before counting them as launch-ready. The app also contains placeholder league entries that need a catalog audit.
- **Live football data:** No live match-results or standings provider is connected. The market currently relies on simulated price movement and existing app data.
- **Next:** Reconcile the market catalog; have the owner review and apply any approved pending migrations; verify hosted configuration and production jobs; deploy and smoke-test; then complete legal and closed-beta readiness.

## 1. Product summary

Futfex is a free-to-play virtual stock market game for women's football clubs. Each user starts with virtual currency (FXD). FXD and game items have no cash value and cannot be withdrawn. Optional paid features, if introduced, must be clearly disclosed and remain non-redeemable.

Players browse club markets, manage a virtual portfolio, and trade against the simulated exchange. The UI leads with tickers and place-based display names, not official club names or logos. The Stream screen presents equal-weighted league indices and historical charts. An admin dashboard provides operational and market visibility.

## 2. Current technical picture

| Area | Current state |
|---|---|
| Frontend | React 18, TypeScript 5.5, Vite 6, Tailwind CSS 3 |
| Navigation and state | Screen-based navigation with shared React context |
| Data | Supabase is used for authentication and shared market, trading, portfolio, and watchlist data. Static/mock catalog data still supplies some display and league metadata. |
| Backend | Supabase schema, RLS, trading functions, migrations, and SQL tests are maintained in the repository. Hosted state is owner-managed and unverified. |
| Market | Simulated trading, price ticks, price history, portfolio snapshots, realtime price updates with polling fallback, and conditional price orders are present locally. |
| Admin | Dashboard analytics and audited operational controls are implemented locally. The dashboard expansion migration has not been applied by the assistant to hosted Supabase. |
| Live sports data | No licensed live match-results, standings, or fixture ingestion is connected. |
| Deployment | Cloudflare is the intended deployment target. Production deployment and configuration are not verified. |
| Payments | Store UI exists, but checkout is disabled. No cash-out or redeemable currency is allowed. |

## 3. Delivered locally

- Supabase-backed sign-up, sign-in, email confirmation, and shared account data.
- Virtual starting balance, wallet ledger, holdings, trade history, and server-side trading controls.
- Club markets, simulated ticks, price history, portfolio snapshots, standings and market screens, watchlists, and conditional price orders.
- Profile features including portfolio history, activity, watchlist, and CSV export.
- Horizontal league index ticker with an expandable historical chart and 7D, 1M, and 1Y views.
- Feature Store presentation with checkout disabled.
- Admin dashboard for available economy, market, trading, and product metrics; audited market pauses and wallet corrections. Valuation editing and currency-reward/faucet controls are intentionally excluded.
- Local migration and SQL-test coverage, including a concurrency test.

These are local repository capabilities, not claims about production availability. Local validation recorded in the work log does not verify hosted migrations, production cron, or deployment.

## 4. Roadmap phases

### Phase 1 — Core game and market foundation

- [x] Build the app shell, club-market screens, portfolio, profile, and trading flows.
- [x] Add static league and club data, standings, watchlists, and market views.
- [x] Add simulated trading and market-price history.
- [ ] Reconcile static data, database market IDs, league selectors, and displayed markets; remove or clearly classify stale placeholders.
- [ ] Complete sourced-data and missing-value review before public launch.

**Status:** Core product is implemented locally; catalog and data-quality work remains.

### Phase 2 — Shared backend and account data

- [x] Add Supabase schema, access policies, wallet ledger, trading functions, and migrations.
- [x] Persist shared account, portfolio, trade, and watchlist data through Supabase.
- [x] Add price ticks, history, snapshots, realtime updates, and polling fallback.
- [x] Add local SQL tests, including concurrency coverage.
- [ ] Owner to confirm the hosted migration version and manually apply reviewed pending migrations.
- [ ] Owner to verify hosted authentication redirects, scheduled jobs, and multi-device behavior.

**Status:** Implemented and locally tested; production state remains owner-dependent and unverified.

### Phase 3 — Product experience and administration

- [x] Add portfolio history, activity, watchlist, CSV export, and conditional price orders.
- [x] Add the Stream league-index ticker and historical charts.
- [x] Add the initial admin dashboard and a local expansion for economy, liquidity, trading behavior, and audited controls.
- [x] Keep valuations owner-supplied and read-only in the dashboard; exclude reward faucets.
- [ ] Verify which migrated leagues are accessible in every relevant UI and resolve catalog mismatches.
- [ ] Add Terms and Privacy pages and complete legal/trademark review.
- [ ] Add push or email price alerts only if approved and scoped.

**Status:** Main requested features are present locally; league coverage and legal readiness remain open.

### Phase 4 — Production readiness and closed beta

- [ ] Owner to review pending migrations and apply them to hosted Supabase in filename order after local tests pass.
- [ ] Verify production authentication, trading, price updates, admin authorization, scheduled jobs, and error handling.
- [ ] Deploy/redeploy the frontend and complete production smoke tests after owner confirmation.
- [ ] Invite a small closed-beta group and gather structured feedback.
- [ ] Decide on operational monitoring and support procedures.
- [ ] Do not add session, device, or IP analytics without explicit owner approval; current dashboard uses existing data only.

**Status:** Not verified as complete.

### Phase 5 — Live football data

- [ ] Select a licensed, owner-approved source for fixtures, results, and standings.
- [ ] Build a server-side ingestion and validation process with provenance and failure reporting.
- [ ] Connect approved real-world results to standings and the existing price algorithm.
- [ ] Keep unknown or unsourced values null and display them as “n/a”; do not invent facts or derive valuations.

**Status:** Not started; no live provider is connected.

### Phase 6 — Later features

- [ ] Consider friend leagues, tournaments, and leaderboards after beta feedback and anti-abuse review.
- [ ] Consider player markets only after a product and data-source decision.
- [ ] Consider optional paid virtual-currency packs or features only when explicitly requested and owner-approved. Checkout must not expose secrets or privileged database credentials; purchased items remain non-redeemable.

**Status:** Deferred.

## 5. Product and data guardrails

- Follow [PROJECT_RULES.md](../PROJECT_RULES.md) and the repository [AGENTS.md](../../AGENTS.md) as the source of truth for project-specific rules.
- Describe the product as a free-to-play game using virtual currency; do not imply investment, guaranteed gains, or cash value.
- Do not add cash-out, gift cards, crypto, KYC, or bank linking.
- Valuations are owner inputs, never formulas. Do not edit an existing migration; add a new migration for any approved schema/data change.
- Do not show long-run anchor prices, official club names, or club logos in the UI. Use ticker-first labels and place-based display names.
- Use “n/a” for unknown values. Do not invent data or confidence grades.
- Never access hosted Supabase or read `.env`; hosted changes are performed manually by the owner.

## 6. Decisions and constraints

| Topic | Decision |
|---|---|
| Currency | FXD is virtual, non-redeemable, and has no cash value. |
| Valuations | Owner-supplied only; no valuation formulas or live dashboard editing. |
| Trading | The system is the counterparty; server-side functions enforce market rules. |
| Admin controls | Market pauses and wallet corrections are audited. Rewards/faucets and valuation editing are not included. |
| Product analytics | Use existing records only for now; session duration, device/IP signals, and fixture-linked engagement are not tracked. |
| Live data | No provider selected or connected; licensing and source provenance are required before ingestion. |
| Payments | Store checkout is disabled. Any future paid features require explicit owner approval and remain non-redeemable. |
| Production | Cloudflare is the intended target, but production deployment, hosted migration state, and scheduled jobs are unverified. |

## 7. Open items

1. Reconcile the static club catalog, database league IDs, selectors, Stream ticker, and market screens; specifically verify the migrated Bundesliga and Serie A markets and audit placeholder league entries.
2. Have the owner confirm the hosted migration version, review pending local migrations, and verify production scheduled jobs. Do not query hosted Supabase.
3. Confirm hosted auth redirect/provider configuration and admin-role assignment.
4. After owner confirmation, deploy/redeploy to Cloudflare and smoke-test production authentication, trading, price updates, and admin access.
5. Add Terms and Privacy pages and complete legal and trademark review.
6. Select a licensed football-data provider and define the ingestion process before using real-world match data.
7. Decide whether future analytics may include session or device-level data; none should be added under the current existing-data-only scope.
8. Define the closed-beta cohort, feedback process, and operational support plan.
