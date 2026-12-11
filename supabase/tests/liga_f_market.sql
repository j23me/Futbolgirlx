begin;

do $$
declare
  v_count integer;
begin
  select count(*) into v_count
  from public.clubs
  where league_id = 'LIGAF';
  if v_count <> 16 then
    raise exception 'Expected 16 Liga F clubs, got %', v_count;
  end if;

  if (select club_count from public.leagues where id = 'LIGAF') <> 16
     or (select season_label from public.leagues where id = 'LIGAF') <> '2025-26' then
    raise exception 'Liga F league metadata is inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs c
    where c.league_id = 'LIGAF'
      and (
        c.float_shares <> 10000000
        or c.initial_price <> round(c.valuation_usd::numeric / 10000000, 6)
        or c.valuation_source <> 'Futfex valuation'
        or c.initial_price <= 0
        or c.anchor_price <= 0
        or not exists (
          select 1 from public.price_ticks t
          where t.club_id = c.id and t.source = 'seed' and t.price = c.anchor_price
        )
      )
  ) then
    raise exception 'Liga F pricing or seed ticks are inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs c
    where c.league_id = 'LIGAF'
      and c.id = 'BADA'
      and (c.final_rank <> 10 or c.position_adj >= 0)
  ) then
    raise exception 'Badalona final rank or position adjustment is inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs
    where league_id = 'LIGAF'
      and ((final_rank is null and position_adj <> 0)
           or (final_rank is not null and position_adj <> round((0.06::numeric * (15 - (final_rank - 1) * 2)) / 15, 5)))
  ) then
    raise exception 'Liga F rank adjustments are inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs
    where id !~ '^[A-Z0-9]{2,5}$'
  ) or (select count(*) from public.clubs) <> 219
     or (select count(distinct id) from public.clubs) <> 219 then
    raise exception 'All 219 club tickers must be unique and match ^[A-Z0-9]{2,5}$';
  end if;
end $$;

insert into auth.users (id, email, email_confirmed_at)
values ('70000000-0000-0000-0000-000000000001', 'ligaf-test@test.local', now())
on conflict (id) do nothing;
select set_config('request.jwt.claim.sub', '70000000-0000-0000-0000-000000000001', true);
set local role authenticated;
select public.execute_trade('BARC', 'buy', 1);
select public.execute_trade('BARC', 'sell', 1);
reset role;

set local role service_role;
create temporary table liga_f_ticks_before on commit drop as
select count(*) as rows from public.price_ticks where club_id = 'BARC';
select public.tick_prices();
do $$
declare
  v_before bigint;
  v_after bigint;
begin
  select rows into v_before from liga_f_ticks_before;
  select count(*) into v_after from public.price_ticks where club_id = 'BARC';
  if v_after <> v_before + 1 then
    raise exception 'tick_prices did not cover Liga F clubs';
  end if;
end $$;
reset role;

rollback;
