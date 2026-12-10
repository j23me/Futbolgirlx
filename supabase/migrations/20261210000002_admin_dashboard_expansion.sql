alter table public.ledger drop constraint ledger_kind_check;
alter table public.ledger
  add constraint ledger_kind_check
  check (kind in ('grant', 'buy', 'sell', 'admin_adjustment'));

create table public.market_pause_events (
  id bigint generated always as identity primary key,
  club_id text references public.clubs(id) on update cascade,
  is_paused boolean not null,
  reason text not null,
  actor_id uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index market_pause_events_scope_time_idx
  on public.market_pause_events (club_id, created_at desc, id desc);
alter table public.market_pause_events enable row level security;
revoke all on public.market_pause_events from public, anon, authenticated;

create table public.admin_action_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null references auth.users(id),
  action text not null check (action in (
    'exchange_pause', 'exchange_resume', 'club_pause', 'club_resume', 'wallet_adjustment'
  )),
  target_user_id uuid references auth.users(id),
  club_id text references public.clubs(id) on update cascade,
  amount numeric(18,4),
  reason text not null,
  created_at timestamptz not null default now()
);
create index admin_action_log_created_at_idx on public.admin_action_log (created_at desc);
alter table public.admin_action_log enable row level security;
revoke all on public.admin_action_log from public, anon, authenticated;

create function public.admin_market_is_paused(p_club text default null)
returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(bool_or(latest.is_paused), false)
  from (
    select distinct on (e.club_id) e.club_id, e.is_paused
    from public.market_pause_events e
    where e.club_id is null or (p_club is not null and e.club_id = p_club)
    order by e.club_id, e.created_at desc, e.id desc
  ) latest
$$;
revoke all on function public.admin_market_is_paused(text) from public, anon, authenticated;

create function public.admin_set_market_pause(
  p_club text,
  p_paused boolean,
  p_reason text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_current boolean;
  v_scope text;
begin
  if v_actor is null
     or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if p_paused is null then raise exception 'pause state is required'; end if;
  if nullif(btrim(coalesce(p_reason, '')), '') is null then
    raise exception 'an audit reason is required';
  end if;
  if p_club is not null and not exists (select 1 from public.clubs c where c.id = p_club) then
    raise exception 'unknown club';
  end if;

  if p_club is null then
    perform pg_advisory_xact_lock(721, 0);
  else
    perform pg_advisory_xact_lock_shared(721, 0);
    perform pg_advisory_xact_lock(721, hashtext(p_club));
  end if;

  select e.is_paused into v_current
  from public.market_pause_events e
  where e.club_id is not distinct from p_club
  order by e.created_at desc, e.id desc
  limit 1;
  v_current := coalesce(v_current, false);
  if v_current = p_paused then
    raise exception 'requested pause state matches the current state';
  end if;

  insert into public.market_pause_events (club_id, is_paused, reason, actor_id)
  values (p_club, p_paused, btrim(p_reason), v_actor);
  v_scope := coalesce(p_club, 'exchange');
  insert into public.admin_action_log (actor_id, action, club_id, reason)
  values (
    v_actor,
    case
      when p_club is null and p_paused then 'exchange_pause'
      when p_club is null then 'exchange_resume'
      when p_paused then 'club_pause'
      else 'club_resume'
    end,
    p_club,
    btrim(p_reason)
  );
  return jsonb_build_object('scope', v_scope, 'paused', p_paused);
end
$$;
revoke all on function public.admin_set_market_pause(text, boolean, text) from public, anon;
grant execute on function public.admin_set_market_pause(text, boolean, text) to authenticated;

create function public.admin_adjust_wallet(
  p_user_id uuid,
  p_amount numeric,
  p_reason text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_amount numeric(18,4);
  v_cash numeric(18,4);
begin
  if v_actor is null
     or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if p_user_id is null then raise exception 'target account is required'; end if;
  if p_amount is null then raise exception 'adjustment amount is required'; end if;
  v_amount := round(p_amount, 4);
  if v_amount = 0 then raise exception 'adjustment amount must not be zero'; end if;
  if nullif(btrim(coalesce(p_reason, '')), '') is null then
    raise exception 'an audit reason is required';
  end if;

  select w.cash into v_cash
  from public.wallets w
  where w.user_id = p_user_id
  for update;
  if not found then raise exception 'target wallet not found'; end if;
  if v_cash + v_amount < 0 then
    raise exception 'adjustment would make wallet cash negative';
  end if;

  v_cash := v_cash + v_amount;
  update public.wallets set cash = v_cash, updated_at = now()
  where user_id = p_user_id;
  insert into public.ledger (user_id, kind, amount, balance_after)
  values (p_user_id, 'admin_adjustment', v_amount, v_cash);
  insert into public.admin_action_log (actor_id, action, target_user_id, amount, reason)
  values (v_actor, 'wallet_adjustment', p_user_id, v_amount, btrim(p_reason));

  return jsonb_build_object('user_id', p_user_id, 'cash', v_cash);
end
$$;
revoke all on function public.admin_adjust_wallet(uuid, numeric, text) from public, anon;
grant execute on function public.admin_adjust_wallet(uuid, numeric, text) to authenticated;

create function public.block_paused_trades()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock_shared(721, 0);
  perform pg_advisory_xact_lock_shared(721, hashtext(new.club_id));
  if public.admin_market_is_paused(new.club_id) then
    raise exception 'trading is paused for this club or exchange';
  end if;
  return new;
end
$$;
revoke all on function public.block_paused_trades() from public, anon, authenticated;
create trigger trades_respect_market_pause
before insert on public.trades
for each row execute function public.block_paused_trades();

create function public.block_paused_price_orders()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock_shared(721, 0);
  perform pg_advisory_xact_lock_shared(721, hashtext(new.club_id));
  if public.admin_market_is_paused(new.club_id) then
    raise exception 'trading is paused for this club or exchange';
  end if;
  return new;
end
$$;
revoke all on function public.block_paused_price_orders() from public, anon, authenticated;
create trigger price_orders_respect_market_pause
before insert on public.price_orders
for each row execute function public.block_paused_price_orders();

create or replace function public.tick_prices() returns void
language plpgsql security definer set search_path = '' as $$
declare r record; v_new numeric;
begin
  perform pg_advisory_xact_lock_shared(721, 0);
  if public.admin_market_is_paused(null) then return; end if;

  for r in
    select c.id, c.anchor_price, c.initial_price, lp.price
    from public.clubs c join public.latest_prices lp on lp.club_id = c.id
    for update of c
  loop
    perform pg_advisory_xact_lock_shared(721, hashtext(r.id));
    if public.admin_market_is_paused(r.id) then continue; end if;
    v_new := r.price * (1 + (random() - 0.5) * public.cfg('tick_noise')
                          + public.cfg('tick_pull') * (r.anchor_price / r.price - 1));
    v_new := greatest(r.initial_price * public.cfg('price_floor_mult'),
                      least(r.initial_price * public.cfg('price_cap_mult'), v_new));
    insert into public.price_ticks (club_id, price, source) values (r.id, round(v_new, 6), 'tick');
  end loop;
end
$$;
revoke all on function public.tick_prices() from public, anon, authenticated;
grant execute on function public.tick_prices() to service_role;

create or replace function public.process_price_orders_for_club(p_club text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.price_orders%rowtype;
  v_price numeric;
  v_result jsonb;
  v_triggered boolean;
  v_failure text;
begin
  perform pg_advisory_xact_lock_shared(721, 0);
  perform pg_advisory_xact_lock_shared(721, hashtext(p_club));
  if public.admin_market_is_paused(p_club) then return; end if;

  for v_order in
    select * from public.price_orders
    where club_id = p_club and status = 'open'
    order by created_at, id
    for update skip locked
  loop
    select price into v_price from public.price_ticks
    where club_id = p_club order by created_at desc, id desc limit 1;

    v_triggered := case v_order.order_type
      when 'limit_buy' then round(v_price * (1 + public.cfg('spread') / 2), 6) <= v_order.trigger_price
      when 'limit_sell' then round(v_price * (1 - public.cfg('spread') / 2), 6) >= v_order.trigger_price
      when 'stop_loss' then v_price <= v_order.trigger_price
      else false
    end;
    if not v_triggered then continue; end if;

    update public.price_orders set status = 'processing', updated_at = now()
    where id = v_order.id;
    begin
      v_result := public.execute_price_order_trade(
        v_order.user_id,
        v_order.club_id,
        case when v_order.order_type = 'limit_buy' then 'buy' else 'sell' end,
        v_order.quantity,
        v_order.id
      );
    exception when others then
      get stacked diagnostics v_failure = message_text;
      update public.price_orders set
        status = 'failed',
        failure_reason = v_failure,
        updated_at = now()
      where id = v_order.id;
      continue;
    end;
    update public.price_orders set
      status = 'filled',
      filled_price = (v_result ->> 'price')::numeric,
      executed_trade_id = (v_result ->> 'trade_id')::bigint,
      filled_at = now(),
      failure_reason = null,
      updated_at = now()
    where id = v_order.id;
  end loop;
end
$$;
revoke all on function public.process_price_orders_for_club(text)
  from public, anon, authenticated, service_role;

create or replace function public.admin_dashboard(p_period text default '7d') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_since timestamptz;
  v_bucket interval;
  v_spread numeric := public.cfg('spread');
  v_result jsonb;
begin
  if auth.uid() is null
     or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if p_period is null or p_period not in ('24h', '7d', '30d') then
    raise exception 'unsupported dashboard period';
  end if;

  v_since := now() - case p_period
    when '24h' then interval '24 hours'
    when '7d' then interval '7 days'
    else interval '30 days'
  end;
  v_bucket := case p_period
    when '24h' then interval '1 hour'
    when '7d' then interval '6 hours'
    else interval '1 day'
  end;

  select jsonb_build_object(
    'period', p_period,
    'generated_at', now(),
    'market_movement', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'bucket_at', movement.bucket_at,
          'average_change_pct', round(movement.average_change_pct, 4)
        ) order by movement.bucket_at
      )
      from (
        select bucket_at, avg((close_price / nullif(open_price, 0) - 1) * 100) as average_change_pct
        from (
          select
            date_bin(v_bucket, t.created_at, timestamptz '1970-01-01 00:00:00+00') as bucket_at,
            t.club_id,
            (array_agg(t.price order by t.created_at, t.id))[1] as open_price,
            (array_agg(t.price order by t.created_at desc, t.id desc))[1] as close_price
          from public.price_ticks t
          where t.created_at >= v_since
          group by 1, 2
        ) per_club
        group by bucket_at
      ) movement
    ), '[]'::jsonb),
    'trades', (
      select jsonb_build_object(
        'total', count(*),
        'buys', count(*) filter (where t.side = 'buy'),
        'sells', count(*) filter (where t.side = 'sell'),
        'buy_volume_fxd', coalesce(round(sum(t.total) filter (where t.side = 'buy'), 2), 0),
        'sell_volume_fxd', coalesce(round(sum(t.total) filter (where t.side = 'sell'), 2), 0),
        'shares_traded', coalesce(sum(t.qty), 0)
      )
      from public.trades t
      where t.created_at >= v_since
    ),
    'top_clubs', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'ticker', activity.club_id,
          'trade_count', activity.trade_count,
          'volume_fxd', round(activity.volume_fxd, 2)
        ) order by activity.trade_count desc, activity.volume_fxd desc, activity.club_id
      )
      from (
        select t.club_id, count(*) as trade_count, sum(t.total) as volume_fxd
        from public.trades t
        where t.created_at >= v_since
        group by t.club_id
        order by count(*) desc, sum(t.total) desc, t.club_id
        limit 5
      ) activity
    ), '[]'::jsonb),
    'price_orders', (
      select jsonb_agg(jsonb_build_object('status', statuses.status, 'count', statuses.order_count)
                       order by statuses.status)
      from (
        select s.status, count(o.id) as order_count
        from (values ('open'), ('processing'), ('filled'), ('cancelled'), ('failed')) as s(status)
        left join public.price_orders o
          on o.status = s.status and o.created_at >= v_since
        group by s.status
      ) statuses
    ),
    'feature_interest', coalesce((
      select jsonb_agg(jsonb_build_object(
        'feature_key', c.feature_key,
        'click_count', c.click_count,
        'updated_at', c.updated_at
      ) order by c.feature_key)
      from public.feature_interest_counts c
    ), '[]'::jsonb),
    'accounts', (
      select jsonb_build_object(
        'total', count(*),
        'email_verified', count(*) filter (where u.email_confirmed_at is not null)
      )
      from auth.users u
    ),
    'economy', (
      with totals as (
        select
          coalesce((select sum(w.cash) from public.wallets w), 0) as liquid_fxd,
          coalesce((
            select sum(h.qty * lp.price)
            from public.holdings h
            join public.latest_prices lp on lp.club_id = h.club_id
          ), 0) as invested_fxd
      ), net_worths as (
        select w.user_id,
          w.cash + coalesce(sum(h.qty * lp.price), 0) as net_worth
        from public.wallets w
        left join public.holdings h on h.user_id = w.user_id
        left join public.latest_prices lp on lp.club_id = h.club_id
        group by w.user_id, w.cash
      ), period_trades as (
        select
          coalesce(sum(t.total), 0) as turnover_fxd,
          coalesce(sum(case
            when t.side = 'buy' then t.total * (v_spread / 2) / (1 + v_spread / 2)
            else t.total * (v_spread / 2) / (1 - v_spread / 2)
          end), 0) as spread_sink_fxd
        from public.trades t
        where t.created_at >= v_since
      )
      select jsonb_build_object(
        'liquid_fxd', round(totals.liquid_fxd, 2),
        'invested_fxd', round(totals.invested_fxd, 2),
        'total_fxd', round(totals.liquid_fxd + totals.invested_fxd, 2),
        'turnover_fxd', round(period_trades.turnover_fxd, 2),
        'turnover_pct_of_supply', round(
          (100 * period_trades.turnover_fxd / nullif(totals.liquid_fxd + totals.invested_fxd, 0))::numeric, 4
        ),
        'spread_sink_estimate_fxd', round(period_trades.spread_sink_fxd, 2),
        'median_net_worth_fxd', (
          select round((percentile_cont(0.5) within group (order by n.net_worth))::numeric, 2)
          from net_worths n
        ),
        'top_1pct_net_worth_fxd', (
          select round((percentile_cont(0.99) within group (order by n.net_worth))::numeric, 2)
          from net_worths n
        )
      )
      from totals cross join period_trades
    ),
    'clubs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'ticker', c.id,
        'display_name', c.display_name,
        'league_code', c.league_id,
        'initial_valuation_usd', c.valuation_usd,
        'current_price', latest.price,
        'market_cap_fxd', case when latest.price is null then null else round(c.float_shares * latest.price, 2) end,
        'shares_held', c.shares_held,
        'change_24h_pct', case when prior_24h.price is null then null
          else round(((latest.price / nullif(prior_24h.price, 0) - 1) * 100)::numeric, 4) end,
        'change_7d_pct', case when prior_7d.price is null then null
          else round(((latest.price / nullif(prior_7d.price, 0) - 1) * 100)::numeric, 4) end,
        'trade_count', coalesce(activity.trade_count, 0),
        'volume_fxd', coalesce(round(activity.volume_fxd, 2), 0)
      ) order by c.league_id, c.id)
      from public.clubs c
      left join public.latest_prices latest on latest.club_id = c.id
      left join lateral (
        select t.price from public.price_ticks t
        where t.club_id = c.id and t.created_at <= now() - interval '24 hours'
        order by t.created_at desc, t.id desc limit 1
      ) prior_24h on true
      left join lateral (
        select t.price from public.price_ticks t
        where t.club_id = c.id and t.created_at <= now() - interval '7 days'
        order by t.created_at desc, t.id desc limit 1
      ) prior_7d on true
      left join (
        select t.club_id, count(*) as trade_count, sum(t.total) as volume_fxd
        from public.trades t
        where t.created_at >= v_since
        group by t.club_id
      ) activity on activity.club_id = c.id
    ), '[]'::jsonb),
    'liquidity_by_league', coalesce((
      select jsonb_agg(jsonb_build_object(
        'league_code', activity.league_id,
        'trade_count', activity.trade_count,
        'volume_fxd', round(activity.volume_fxd, 2),
        'active_clubs', activity.active_clubs,
        'inactive_clubs', activity.inactive_clubs
      ) order by activity.league_id)
      from (
        select
          c.league_id,
          count(t.id) as trade_count,
          coalesce(sum(t.total), 0) as volume_fxd,
          count(distinct c.id) filter (where t.id is not null) as active_clubs,
          count(distinct c.id) filter (where t.id is null) as inactive_clubs
        from public.clubs c
        left join public.trades t on t.club_id = c.id and t.created_at >= v_since
        group by c.league_id
      ) activity
    ), '[]'::jsonb),
    'risk', (
      select jsonb_build_object(
        'spread_pct', round(v_spread * 100, 4),
        'spread_wider_than_configured_baseline', v_spread > 0.002,
        'impact_cap_pct', round(public.cfg('impact_cap') * 100, 4),
        'impact_cap_trades_24h', coalesce((
          select jsonb_agg(jsonb_build_object(
            'ticker', hit.club_id, 'trade_count', hit.trade_count
          ) order by hit.trade_count desc, hit.club_id)
          from (
            select t.club_id, count(*) as trade_count
            from public.trades t
            where t.created_at >= now() - interval '24 hours'
              and t.qty / nullif(public.club_depth(t.club_id), 0) >= public.cfg('impact_cap')
            group by t.club_id
          ) hit
        ), '[]'::jsonb),
        'same_day_reversal_pairs', (
          select count(*)
          from (
            select t.user_id, t.club_id, (t.created_at at time zone 'UTC')::date as trade_day
            from public.trades t
            where t.created_at >= v_since
            group by t.user_id, t.club_id, (t.created_at at time zone 'UTC')::date
            having bool_or(t.side = 'buy') and bool_or(t.side = 'sell')
          ) reversals
        )
      )
    ),
    'growth', (
      select jsonb_build_object(
        'active_traders_24h', (
          select count(distinct t.user_id) from public.trades t
          where t.created_at >= now() - interval '24 hours'
        ),
        'active_traders_30d', (
          select count(distinct t.user_id) from public.trades t
          where t.created_at >= now() - interval '30 days'
        ),
        'repeat_traders_7d', (
          select count(*) from (
            select t.user_id
            from public.trades t
            where t.created_at >= now() - interval '7 days'
            group by t.user_id
            having count(distinct (t.created_at at time zone 'UTC')::date) > 1
          ) repeat_activity
        ),
        'signup_funnel', (
          select jsonb_build_object(
            'signups', count(*),
            'watchlist_added', count(*) filter (where exists (
              select 1 from public.watchlists w where w.user_id = u.id
            )),
            'first_buy', count(*) filter (where exists (
              select 1 from public.trades t where t.user_id = u.id and t.side = 'buy'
            )),
            'first_sale', count(*) filter (where exists (
              select 1 from public.trades t where t.user_id = u.id and t.side = 'sell'
            ))
          )
          from auth.users u where u.created_at >= v_since
        ),
        'average_clubs_held_per_holder', (
          select round(avg(held.club_count)::numeric, 2)
          from (
            select count(*) as club_count from public.holdings group by user_id
          ) held
        ),
        'watchlist_to_buy_pct', (
          select round((
            100.0 * count(distinct w.user_id) filter (where exists (
              select 1 from public.trades t where t.user_id = w.user_id and t.side = 'buy'
            )) / nullif(count(distinct w.user_id), 0)
          )::numeric, 2)
          from public.watchlists w
        )
      )
    ),
    'controls', jsonb_build_object(
      'active_pauses', coalesce((
        select jsonb_agg(jsonb_build_object(
          'scope', coalesce(latest.club_id, 'exchange'),
          'club_id', latest.club_id,
          'reason', latest.reason,
          'paused_at', latest.created_at
        ) order by latest.club_id nulls first)
        from (
          select distinct on (e.club_id)
            e.club_id, e.is_paused, e.reason, e.created_at
          from public.market_pause_events e
          order by e.club_id, e.created_at desc, e.id desc
        ) latest
        where latest.is_paused
      ), '[]'::jsonb),
      'recent_actions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'action', action.action,
          'target_user_id', action.target_user_id,
          'club_id', action.club_id,
          'amount', action.amount,
          'reason', action.reason,
          'created_at', action.created_at
        ) order by action.created_at desc, action.id desc)
        from (
          select a.* from public.admin_action_log a
          order by a.created_at desc, a.id desc limit 10
        ) action
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end
$$;

revoke all on function public.admin_dashboard(text) from public, anon, authenticated;
grant execute on function public.admin_dashboard(text) to authenticated;
