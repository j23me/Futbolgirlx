import { useEffect, useState } from 'react';
import { Activity, RefreshCw, ShieldAlert, Users, Wallet } from 'lucide-react';
import { Shell, ScreenHeader } from '../components/Shell';
import { Badge, Button } from '../components/ui';
import { useApp } from '../state/AppContext';
import { useAuth } from '../state/AuthContext';
import {
  adjustWalletBalance,
  fetchAdminDashboard,
  setMarketPause,
  type AdminDashboardData,
  type AdminDashboardPeriod,
} from '../data/adminDashboard';

const periods: AdminDashboardPeriod[] = ['24h', '7d', '30d'];
const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const moneyFormat = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatNumber(value: number | null): string {
  return value === null ? 'n/a' : numberFormat.format(value);
}

function formatMoney(value: number | null, currency = 'FXD'): string {
  return value === null ? 'n/a' : `${moneyFormat.format(value)} ${currency}`;
}

function formatPercent(value: number | null): string {
  return value === null ? 'n/a' : `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
}

function formatUsd(value: number): string {
  return `$${numberFormat.format(value)}`;
}

function changeTone(value: number | null): string {
  if (value === null || value === 0) return 'text-ink-500 dark:text-ink-400';
  return value > 0 ? 'text-success-700 dark:text-success-400' : 'text-error-700 dark:text-error-400';
}

export function AdminDashboardScreen() {
  const { user, loading: authLoading } = useAuth();
  const { navigate } = useApp();
  const isAdmin = user?.app_metadata?.role === 'admin';
  const [period, setPeriod] = useState<AdminDashboardPeriod>('7d');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [controlReason, setControlReason] = useState('');
  const [selectedClubId, setSelectedClubId] = useState('');
  const [walletUserId, setWalletUserId] = useState('');
  const [walletAmount, setWalletAmount] = useState('');
  const [walletReason, setWalletReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetchAdminDashboard(period)
      .then((result) => {
        if (active) setDashboard(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load the admin dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [isAdmin, period, refreshKey]);

  async function changePause(clubId: string | null, paused: boolean) {
    if (!controlReason.trim()) {
      setActionMessage('Enter an audit reason before changing a market pause.');
      return;
    }
    setActionBusy(true);
    setActionMessage(null);
    try {
      await setMarketPause(clubId, paused, controlReason.trim());
      setControlReason('');
      setActionMessage(paused ? 'Trading pause applied.' : 'Trading pause lifted.');
      setRefreshKey((key) => key + 1);
    } catch (actionError: unknown) {
      setActionMessage(actionError instanceof Error ? actionError.message : 'Unable to change the market pause.');
    } finally {
      setActionBusy(false);
    }
  }

  async function submitWalletAdjustment() {
    const amount = Number(walletAmount);
    if (!walletUserId.trim() || !walletAmount.trim() || !Number.isFinite(amount) || amount === 0 || !walletReason.trim()) {
      setActionMessage('Enter a user ID, a non-zero amount, and an audit reason.');
      return;
    }
    setActionBusy(true);
    setActionMessage(null);
    try {
      await adjustWalletBalance(walletUserId.trim(), amount, walletReason.trim());
      setWalletAmount('');
      setWalletReason('');
      setActionMessage('Wallet correction recorded in the ledger.');
      setRefreshKey((key) => key + 1);
    } catch (actionError: unknown) {
      setActionMessage(actionError instanceof Error ? actionError.message : 'Unable to correct the wallet balance.');
    } finally {
      setActionBusy(false);
    }
  }

  if (authLoading) {
    return <Shell><ScreenHeader title="Admin dashboard" /><p role="status" className="p-8 text-center text-sm text-ink-400">Checking access…</p></Shell>;
  }
  if (!user || !isAdmin) {
    return (
      <Shell>
        <ScreenHeader title="Admin dashboard" onBack={() => navigate('profile')} />
        <div className="px-4 pt-6">
          <section className="card p-5 text-center">
            <ShieldAlert size={28} className="mx-auto text-warning-500" aria-hidden="true" />
            <h2 className="mt-3 font-display font-bold">Admin access required</h2>
            <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">
              Sign in with an account that has the server-assigned admin role to view market-wide aggregates.
            </p>
            <Button className="mt-4" onClick={() => navigate(user ? 'profile' : 'auth')}>
              {user ? 'Back to profile' : 'Sign in'}
            </Button>
          </section>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <ScreenHeader title="Admin dashboard" subtitle="Aggregate health for the free-to-play game" onBack={() => navigate('profile')} />
      <div className="space-y-5 px-4 pt-4 pb-24">
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1 rounded-xl bg-ink-100 p-1 dark:bg-ink-800" role="tablist" aria-label="Dashboard date range">
            {periods.map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={period === option}
                onClick={() => setPeriod(option)}
                className={`tap rounded-lg px-3 py-1.5 text-xs font-semibold ${period === option ? 'bg-white text-primary-700 shadow-card dark:bg-ink-900 dark:text-primary-300' : 'text-ink-500'}`}
              >
                {option}
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" aria-label="Refresh dashboard" onClick={() => setRefreshKey((key) => key + 1)}>
            <RefreshCw size={15} />
          </Button>
        </div>

        {error && <p role="alert" className="rounded-xl bg-error-100 px-3 py-2 text-sm text-error-700 dark:bg-error-500/10 dark:text-error-400">{error}</p>}
        {actionMessage && <p role="status" className="rounded-xl bg-primary-50 px-3 py-2 text-sm text-primary-800 dark:bg-primary-900/20 dark:text-primary-200">{actionMessage}</p>}
        {loading && !dashboard ? (
          <p role="status" className="card p-6 text-center text-sm text-ink-400">Loading aggregate market data…</p>
        ) : dashboard ? (
          <>
            <section aria-label="Virtual economy health" className="space-y-3">
              <SectionHeading title="Virtual economy" subtitle={`Turnover and trading costs for the selected ${period} period.`} />
              <div className="grid grid-cols-2 gap-2.5">
                <MetricCard label="Liquid FXD" value={formatMoney(dashboard.economy.liquidFxd)} icon={Wallet} />
                <MetricCard label="Invested value" value={formatMoney(dashboard.economy.investedFxd)} icon={Activity} />
                <MetricCard label="Virtual currency supply" value={formatMoney(dashboard.economy.totalFxd)} icon={Wallet} />
                <MetricCard label="Turnover / supply" value={formatPercent(dashboard.economy.turnoverPctOfSupply)} icon={RefreshCw} />
                <MetricCard label="Estimated spread sink" value={formatMoney(dashboard.economy.spreadSinkEstimateFxd)} icon={Activity} />
                <MetricCard label="Median net worth" value={formatMoney(dashboard.economy.medianNetWorthFxd)} icon={Users} />
                <MetricCard label="Top 1% net worth" value={formatMoney(dashboard.economy.top1PctNetWorthFxd)} icon={Users} />
                <MetricCard label="Trades" value={dashboard.trades.total.toLocaleString()} icon={Activity} />
              </div>
              <p className="text-xs text-ink-400">
                Spread sink is estimated using the current configured spread; historical spread settings are not stored.
              </p>
            </section>

            <section className="card p-4" aria-label="Market and club liquidity">
              <SectionHeading title="Market & club liquidity" subtitle="Current values with activity in the selected period; club labels use ticker and place only." />
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-xs">
                  <thead className="text-[10px] uppercase text-ink-400">
                    <tr>
                      <th className="px-2 py-2">Ticker / place</th><th className="px-2 py-2">League</th>
                      <th className="px-2 py-2">Initial valuation</th><th className="px-2 py-2">Price</th>
                      <th className="px-2 py-2">Market cap</th><th className="px-2 py-2">24h</th>
                      <th className="px-2 py-2">7d</th><th className="px-2 py-2">Shares held</th>
                      <th className="px-2 py-2">Trades</th><th className="px-2 py-2">Volume</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.clubs.map((club) => (
                      <tr key={club.ticker} className="border-t border-ink-100 dark:border-ink-800">
                        <td className="px-2 py-2"><strong>{club.ticker}</strong><span className="ml-1 text-ink-400">{club.displayName}</span></td>
                        <td className="px-2 py-2">{club.leagueCode}</td>
                        <td className="px-2 py-2 tabular">{formatUsd(club.initialValuationUsd)}</td>
                        <td className="px-2 py-2 tabular">{club.currentPrice === null ? 'n/a' : formatMoney(club.currentPrice)}</td>
                        <td className="px-2 py-2 tabular">{formatMoney(club.marketCapFxd)}</td>
                        <td className={`px-2 py-2 tabular ${changeTone(club.change24hPct)}`}>{formatPercent(club.change24hPct)}</td>
                        <td className={`px-2 py-2 tabular ${changeTone(club.change7dPct)}`}>{formatPercent(club.change7dPct)}</td>
                        <td className="px-2 py-2 tabular">{formatNumber(club.sharesHeld)}</td>
                        <td className="px-2 py-2 tabular">{formatNumber(club.tradeCount)}</td>
                        <td className="px-2 py-2 tabular">{formatMoney(club.volumeFxd)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card p-4" aria-label="League liquidity heatmap">
              <SectionHeading title="League liquidity" subtitle="Clubs with at least one trade versus clubs with no trades in the selected period." />
              <div className="mt-3 space-y-2">
                {dashboard.liquidityByLeague.map((league) => (
                  <div key={league.leagueCode} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 rounded-xl bg-ink-50 p-3 text-xs dark:bg-ink-800/60">
                    <strong>{league.leagueCode}</strong>
                    <span>{formatNumber(league.activeClubs)} active</span>
                    <span className="text-ink-400">{formatNumber(league.inactiveClubs)} no volume</span>
                    <span className="tabular font-semibold">{formatMoney(league.volumeFxd)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="card p-4" aria-label="User behavior and retention">
              <SectionHeading title="User behavior" subtitle="Trading-based activity proxies; this app does not record sessions or chart views." />
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <MetricCard label="Active traders · 24h" value={formatNumber(dashboard.growth.activeTraders24h)} icon={Users} />
                <MetricCard label="Active traders · 30d" value={formatNumber(dashboard.growth.activeTraders30d)} icon={Users} />
                <MetricCard label="Repeat traders · 7d" value={formatNumber(dashboard.growth.repeatTraders7d)} icon={Activity} />
                <MetricCard label="Average clubs held / holder" value={formatNumber(dashboard.growth.averageClubsHeldPerHolder)} icon={Activity} />
                <MetricCard label="Watchlist → buy" value={formatPercent(dashboard.growth.watchlistToBuyPct)} icon={Activity} />
                <MetricCard label="Accounts" value={`${dashboard.accounts.total.toLocaleString()} · ${dashboard.accounts.emailVerified.toLocaleString()} verified`} icon={Users} />
              </div>
              <div className="mt-4">
                <h3 className="text-xs font-bold">Sign-up funnel · accounts created in the selected period</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <FunnelMetric label="Sign-ups" value={dashboard.growth.signupFunnel.signups} />
                  <FunnelMetric label="Added a watchlist" value={dashboard.growth.signupFunnel.watchlistAdded} />
                  <FunnelMetric label="Bought shares" value={dashboard.growth.signupFunnel.firstBuy} />
                  <FunnelMetric label="Sold shares" value={dashboard.growth.signupFunnel.firstSale} />
                </div>
              </div>
              <p className="mt-3 text-xs text-ink-400">
                Session length, day-based retention, chart views, matchday comparisons, and device/IP signals: n/a (not tracked).
              </p>
            </section>

            <section className="card p-4" aria-label="Risk and pricing alerts">
              <SectionHeading title="Risk & pricing monitor" subtitle="Review signals are aggregate and do not determine intent." />
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <MetricCard label="Configured spread" value={`${dashboard.risk.spreadPct.toFixed(3)}%`} icon={Activity} />
                <MetricCard label="Same-day buy/sell pairs" value={formatNumber(dashboard.risk.sameDayReversalPairs)} icon={ShieldAlert} />
              </div>
              {dashboard.risk.spreadWiderThanConfiguredBaseline && (
                <p className="mt-3 rounded-lg bg-warning-50 p-3 text-xs text-warning-800 dark:bg-warning-500/10 dark:text-warning-300">
                  Configured spread is above the documented 0.2% baseline.
                </p>
              )}
              <p className="mt-3 text-xs font-semibold">Trades at the current {dashboard.risk.impactCapPct}% price-impact cap in the last 24h</p>
              {dashboard.risk.impactCapTrades24h.length ? (
                <ul className="mt-2 space-y-1 text-xs">
                  {dashboard.risk.impactCapTrades24h.map((alert) => (
                    <li key={alert.ticker} className="flex justify-between"><span>{alert.ticker}</span><span>{alert.tradeCount} trades</span></li>
                  ))}
                </ul>
              ) : <p className="mt-1 text-xs text-ink-400">No trades reached the current cap.</p>}
              <p className="mt-3 text-xs text-ink-400">
                Same-day reversals are same-account buy-and-sell activity, not proof of wash trading. IP/device checks are not tracked.
              </p>
            </section>

            <section className="card p-4" aria-label="Market movement">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold">Average market movement</h2>
                <Badge tone="neutral">% per bucket</Badge>
              </div>
              {dashboard.marketMovement.length > 1 ? (
                <MovementChart points={dashboard.marketMovement} />
              ) : (
                <p className="flex h-40 items-center justify-center text-center text-sm text-ink-400">
                  Market movement history will appear as price ticks accumulate.
                </p>
              )}
            </section>

            <section className="card p-4" aria-label="Exchange controls">
              <SectionHeading title="Exchange controls" subtitle="Changes are server-enforced and recorded with the signed-in admin and reason." />
              <p className="mt-2 text-xs text-ink-400">
                A club pause blocks trades and price ticks for that ticker while leaving its existing orders queued. An exchange pause stops all ticks. Resume with a new audit reason.
              </p>
              <label className="mt-3 block text-xs font-semibold" htmlFor="pause-reason">Audit reason</label>
              <input
                id="pause-reason"
                value={controlReason}
                onChange={(event) => setControlReason(event.target.value)}
                className="mt-1 w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900"
                maxLength={500}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={dashboard.controls.activePauses.some((pause) => pause.clubId === null) ? 'outline' : 'primary'}
                  disabled={actionBusy}
                  onClick={() => changePause(
                    null,
                    !dashboard.controls.activePauses.some((pause) => pause.clubId === null),
                  )}
                >
                  {dashboard.controls.activePauses.some((pause) => pause.clubId === null) ? 'Resume exchange' : 'Pause exchange'}
                </Button>
                <select
                  aria-label="Club to pause or resume"
                  value={selectedClubId}
                  onChange={(event) => setSelectedClubId(event.target.value)}
                  className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900"
                >
                  <option value="">Select a ticker</option>
                  {dashboard.clubs.map((club) => <option key={club.ticker} value={club.ticker}>{club.ticker}</option>)}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={actionBusy || !selectedClubId}
                  onClick={() => changePause(
                    selectedClubId,
                    !dashboard.controls.activePauses.some((pause) => pause.clubId === selectedClubId),
                  )}
                >
                  {dashboard.controls.activePauses.some((pause) => pause.clubId === selectedClubId) ? 'Resume club' : 'Pause club'}
                </Button>
              </div>
              {dashboard.controls.activePauses.length > 0 ? (
                <ul className="mt-4 space-y-2 text-xs">
                  {dashboard.controls.activePauses.map((pause) => (
                    <li key={pause.scope} className="rounded-xl bg-warning-50 p-3 dark:bg-warning-500/10">
                      <strong>{pause.scope} paused</strong> · {pause.reason}
                      <span className="block text-ink-400">{new Date(pause.pausedAt).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-xs text-ink-400">No active pauses.</p>}
            </section>

            <section className="card p-4" aria-label="Audited wallet corrections">
              <SectionHeading title="Wallet correction" subtitle="For correcting an account balance issue only; no sign-up bonuses or rewards." />
              <div className="mt-3 grid gap-2">
                <input
                  aria-label="Target user ID"
                  value={walletUserId}
                  onChange={(event) => setWalletUserId(event.target.value)}
                  placeholder="Target user UUID"
                  className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900"
                />
                <input
                  aria-label="FXD adjustment amount"
                  type="number"
                  step="0.0001"
                  value={walletAmount}
                  onChange={(event) => setWalletAmount(event.target.value)}
                  placeholder="Signed FXD amount"
                  className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm tabular dark:border-ink-700 dark:bg-ink-900"
                />
                <input
                  aria-label="Wallet correction reason"
                  value={walletReason}
                  onChange={(event) => setWalletReason(event.target.value)}
                  placeholder="Audit reason"
                  maxLength={500}
                  className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm dark:border-ink-700 dark:bg-ink-900"
                />
                <div><Button size="sm" disabled={actionBusy} onClick={submitWalletAdjustment}>Record correction</Button></div>
              </div>
            </section>

            <section className="card p-4" aria-label="Recent admin actions">
              <h2 className="mb-3 font-display text-sm font-bold">Recent audited admin actions</h2>
              {dashboard.controls.recentActions.length ? (
                <ul className="space-y-2 text-xs">
                  {dashboard.controls.recentActions.map((action, index) => (
                    <li key={`${action.createdAt}-${index}`} className="rounded-lg bg-ink-50 p-3 dark:bg-ink-800/60">
                      <strong>{action.action.replace(/_/g, ' ')}</strong>
                      {action.clubId && <span> · {action.clubId}</span>}
                      {action.targetUserId && <span> · {action.targetUserId}</span>}
                      {action.amount !== null && <span> · {formatMoney(action.amount)}</span>}
                      <p className="mt-1">{action.reason}</p>
                      <time className="text-ink-400">{new Date(action.createdAt).toLocaleString()}</time>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-ink-400">No admin actions recorded.</p>}
            </section>

            <section className="card p-4" aria-label="Additional market activity">
              <h2 className="mb-3 font-display text-sm font-bold">Trading activity</h2>
              <div className="grid grid-cols-2 gap-2">
                <MetricCard label="Buy / sell" value={`${dashboard.trades.buys.toLocaleString()} / ${dashboard.trades.sells.toLocaleString()}`} icon={RefreshCw} />
                <MetricCard label="Buy volume" value={formatMoney(dashboard.trades.buyVolumeFxd)} icon={Wallet} />
                <MetricCard label="Sell volume" value={formatMoney(dashboard.trades.sellVolumeFxd)} icon={Wallet} />
                <MetricCard label="Shares traded" value={formatNumber(dashboard.trades.sharesTraded)} icon={Activity} />
              </div>
              <h3 className="mb-2 mt-4 text-xs font-bold">Most traded clubs</h3>
              {dashboard.topClubs.length ? (
                <div className="space-y-2">
                  {dashboard.topClubs.map((club) => (
                    <div key={club.ticker} className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-bold">{club.ticker}</span>
                      <span className="text-xs text-ink-400">{club.tradeCount.toLocaleString()} trades</span>
                      <span className="tabular text-xs font-semibold">{formatMoney(club.volumeFxd)}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-ink-400">No trades in this period.</p>}
            </section>

            <section className="card p-4" aria-label="Price order status">
              <h2 className="mb-3 font-display text-sm font-bold">Price orders</h2>
              <div className="grid grid-cols-2 gap-2">
                {dashboard.priceOrders.map((order) => (
                  <div key={order.status} className="rounded-xl bg-ink-50 p-3 dark:bg-ink-800/60">
                    <p className="text-[10px] uppercase text-ink-400">{order.status}</p>
                    <p className="mt-1 font-display text-lg font-bold tabular">{order.count.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="card p-4" aria-label="Feature interest">
              <h2 className="mb-1 font-display text-sm font-bold">Coming Soon interest</h2>
              <p className="mb-3 text-xs text-ink-400">Anonymous clicks; repeat clicks are included.</p>
              <div className="space-y-2">
                {dashboard.featureInterest.map((feature) => (
                  <div key={feature.featureKey} className="flex items-center justify-between gap-3 text-sm">
                    <span className="break-all">{feature.featureKey.replace(/_/g, ' ')}</span>
                    <span className="tabular font-bold">{feature.clickCount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </section>

            <p className="text-center text-[11px] text-ink-400">
              Valuations are read-only here and remain owner-supplied, source-synced migration inputs. League standings sync: n/a (not tracked).
              Updated {new Date(dashboard.generatedAt).toLocaleString()}. FXD is virtual game currency, not cash.
            </p>
          </>
        ) : !error ? (
          <p role="status" className="card p-6 text-center text-sm text-ink-400">No dashboard data available.</p>
        ) : null}
      </div>
    </Shell>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h2 className="font-display text-sm font-bold">{title}</h2>
      {subtitle && <p className="mt-1 text-xs text-ink-400">{subtitle}</p>}
    </div>
  );
}

function FunnelMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-ink-50 p-3 dark:bg-ink-800/60">
      <p className="text-[10px] uppercase text-ink-400">{label}</p>
      <p className="mt-1 font-display text-base font-bold tabular">{value.toLocaleString()}</p>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon }: {
  label: string;
  value: string;
  icon: typeof Activity;
}) {
  return (
    <div className="card min-w-0 p-3">
      <div className="flex items-center gap-1.5 text-[10px] uppercase text-ink-400">
        <Icon size={13} aria-hidden="true" />
        <span>{label}</span>
      </div>
      <p className="mt-2 break-words font-display text-base font-extrabold tabular">{value}</p>
    </div>
  );
}

function MovementChart({ points }: { points: AdminDashboardData['marketMovement'] }) {
  const width = 320;
  const height = 160;
  const padding = 12;
  const values = points.map((point) => point.averageChangePct);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const coords = values.map((value, index) => ({
    x: padding + index * ((width - padding * 2) / Math.max(1, values.length - 1)),
    y: height - padding - ((value - min) / span) * (height - padding * 2),
  }));
  const path = coords.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
  const zeroY = height - padding - ((0 - min) / span) * (height - padding * 2);

  return (
    <div>
      <svg role="img" aria-label="Average market percentage movement over the selected period" viewBox={`0 0 ${width} ${height}`} className="h-40 w-full">
        <line x1={padding} x2={width - padding} y1={zeroY} y2={zeroY} stroke="currentColor" className="text-ink-300 dark:text-ink-700" strokeDasharray="4 4" />
        <path d={path} fill="none" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((point, index) => (
          <circle key={points[index].bucketAt} cx={point.x} cy={point.y} r="2.5" fill="#8b5cf6" />
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-ink-400">
        <span>{min.toFixed(2)}%</span>
        <span>{max.toFixed(2)}%</span>
      </div>
    </div>
  );
}
