begin;

insert into auth.users (id, email, email_confirmed_at)
values
  ('00000000-0000-0000-0000-000000000094', 'admin-controls@test.local', now()),
  ('00000000-0000-0000-0000-000000000095', 'user-controls@test.local', now())
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000094","role":"authenticated","app_metadata":{"role":"admin"}}',
  true);

do $$
declare
  v_result jsonb;
  v_dashboard jsonb;
  v_trigger numeric;
begin
  v_result := public.admin_adjust_wallet(
    '00000000-0000-0000-0000-000000000095', 1.25, 'test correction'
  );
  if (v_result ->> 'cash')::numeric <> public.cfg('starting_cash') + 1.25 then
    raise exception 'wallet correction did not update cash';
  end if;

  begin
    perform public.admin_adjust_wallet(
      '00000000-0000-0000-0000-000000000095', -20000, 'invalid correction'
    );
    raise exception 'negative wallet balance was allowed';
  exception when raise_exception then
    if sqlerrm <> 'adjustment would make wallet cash negative' then raise; end if;
  end;

  select c.initial_price * 2 into v_trigger
  from public.clubs c where c.id = 'KC';
  perform public.create_price_order('KC', 'limit_buy', 1, v_trigger);
  perform public.admin_set_market_pause('KC', true, 'club test pause');
  begin
    perform public.execute_trade('KC', 'buy', 1);
    raise exception 'a trade was allowed while the club was paused';
  exception when raise_exception then
    if sqlerrm <> 'trading is paused for this club or exchange' then raise; end if;
  end;
  begin
    perform public.create_price_order('KC', 'limit_buy', 1, v_trigger);
    raise exception 'a price order was created while the club was paused';
  exception when raise_exception then
    if sqlerrm <> 'trading is paused for this club or exchange' then raise; end if;
  end;
  perform public.execute_trade('SOL', 'buy', 1);
end
$$;

reset role;
do $$
begin
  if not exists (
    select 1 from public.ledger
    where user_id = '00000000-0000-0000-0000-000000000095'
      and kind = 'admin_adjustment' and amount = 1.25
      and balance_after = public.cfg('starting_cash') + 1.25
  ) then raise exception 'wallet correction was not written to the ledger'; end if;
  if not exists (
    select 1 from public.admin_action_log
    where action = 'wallet_adjustment' and target_user_id = '00000000-0000-0000-0000-000000000095'
      and reason = 'test correction'
  ) then raise exception 'wallet correction audit record is missing'; end if;
  if exists (
    select 1 from public.wallet_reconciliation
    where user_id = '00000000-0000-0000-0000-000000000095' and difference <> 0
  ) then raise exception 'wallet correction broke ledger reconciliation'; end if;
end
$$;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000094","role":"authenticated","app_metadata":{"role":"admin"}}',
  true);
reset role;
create temporary table dashboard_club_tick_counts as
select club_id, count(*) as tick_count
from public.price_ticks where club_id in ('KC', 'SOL')
group by club_id;
select public.tick_prices();
do $$
begin
  if (select count(*) from public.price_ticks where club_id = 'KC') <>
     (select tick_count from dashboard_club_tick_counts where club_id = 'KC') then
    raise exception 'price ticks continued during a club pause';
  end if;
  if (select count(*) from public.price_ticks where club_id = 'SOL') <=
     (select tick_count from dashboard_club_tick_counts where club_id = 'SOL') then
    raise exception 'a club pause stopped unrelated club price ticks';
  end if;
end
$$;
set local role authenticated;
do $$
declare v_dashboard jsonb;
begin
  if not exists (
    select 1 from public.price_orders
    where user_id = '00000000-0000-0000-0000-000000000094'
      and club_id = 'KC' and status = 'open'
  ) then raise exception 'a queued price order was not preserved during a club pause'; end if;
  perform public.admin_set_market_pause('KC', false, 'club test resume');

  v_dashboard := public.admin_dashboard('7d');
  if jsonb_typeof(v_dashboard -> 'economy') <> 'object'
     or jsonb_typeof(v_dashboard -> 'clubs') <> 'array'
     or jsonb_typeof(v_dashboard -> 'liquidity_by_league') <> 'array'
     or jsonb_typeof(v_dashboard -> 'risk') <> 'object'
     or jsonb_typeof(v_dashboard -> 'growth') <> 'object'
     or jsonb_typeof(v_dashboard #> '{controls,recent_actions}') <> 'array' then
    raise exception 'expanded dashboard data is missing';
  end if;
end
$$;

select public.admin_set_market_pause(null, true, 'exchange test pause');
do $$
begin
  begin
    perform public.execute_trade('SOL', 'buy', 1);
    raise exception 'a trade was allowed while the exchange was paused';
  exception when raise_exception then
    if sqlerrm <> 'trading is paused for this club or exchange' then raise; end if;
  end;
end
$$;
create temporary table dashboard_pause_tick_count as
select count(*) as tick_count from public.price_ticks;
reset role;
select public.tick_prices();
set local role authenticated;
do $$
begin
  if (select count(*) from public.price_ticks) <>
     (select tick_count from dashboard_pause_tick_count) then
    raise exception 'price ticks continued during an exchange pause';
  end if;
  perform public.admin_set_market_pause(null, false, 'exchange test resume');
end
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000095","role":"authenticated","app_metadata":{}}',
  true);
do $$
begin
  begin
    perform public.admin_set_market_pause('KC', true, 'unauthorized');
    raise exception 'non-admin account changed market pause state';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.admin_adjust_wallet(
      '00000000-0000-0000-0000-000000000095', 1, 'unauthorized'
    );
    raise exception 'non-admin account adjusted a wallet';
  exception when insufficient_privilege then
    null;
  end;
end
$$;

reset role;
do $$
begin
  if has_table_privilege('authenticated', 'public.admin_action_log', 'SELECT')
     or has_table_privilege('authenticated', 'public.market_pause_events', 'SELECT')
     or has_function_privilege('anon', 'public.admin_adjust_wallet(uuid,numeric,text)', 'execute')
     or has_function_privilege('anon', 'public.admin_set_market_pause(text,boolean,text)', 'execute') then
    raise exception 'audit/control data or functions have an unintended public grant';
  end if;
end
$$;

rollback;
