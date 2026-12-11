begin;

do $$
declare
  v_count integer;
begin
  select count(*) into v_count
  from public.clubs
  where league_id = 'BRASIL';
  if v_count <> 20 then
    raise exception 'Expected 20 Brasileirão Feminino clubs, got %', v_count;
  end if;

  if (select club_count from public.leagues where id = 'BRASIL') <> 20
     or (select season_label from public.leagues where id = 'BRASIL') <> '2026'
     or (select name from public.leagues where id = 'BRASIL') <> 'Brasileirão Feminino'
     or (select country from public.leagues where id = 'BRASIL') <> 'Brazil' then
    raise exception 'Brasileirão Feminino league metadata is inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs c
    where c.league_id = 'BRASIL'
      and (
        c.float_shares <> 10000000
        or c.initial_price <> round(c.valuation_usd::numeric / 10000000, 6)
        or c.valuation_source <> 'Futfex valuation'
        or c.initial_price <= 0
        or c.anchor_price <= 0
        or c.stadium is not null
        or c.capacity is not null
        or c.season_label <> '2026'
        or c.data->>'season' <> '2026'
        or c.data->>'asOfDate' <> '2026-12-09'
        or not exists (
          select 1 from public.price_ticks t
          where t.club_id = c.id and t.source = 'seed' and t.price = c.initial_price
        )
      )
  ) then
    raise exception 'Brasileirão Feminino pricing or seed ticks are inconsistent';
  end if;

  select count(*) into v_count
  from public.clubs
  where league_id = 'BRASIL' and final_rank is not null;
  if v_count <> 16 then
    raise exception 'Expected 16 ranked Brasileirão Feminino clubs, got %', v_count;
  end if;

  select count(*) into v_count
  from public.clubs
  where league_id = 'BRASIL' and final_rank is null and position_adj = 0;
  if v_count <> 4 then
    raise exception 'Expected 4 promoted Brasileirão Feminino clubs with neutral adjustments';
  end if;

  if exists (
    select 1
    from public.clubs c
    where c.league_id = 'BRASIL'
      and c.final_rank is not null
      and c.position_adj <> round((0.06::numeric * (19 - (c.final_rank - 1) * 2)) / 19, 5)
  ) then
    raise exception 'Brasileirão Feminino rank adjustments are inconsistent';
  end if;

  if exists (
    select expected.id
    from (values
      ('SAOP', 50000000::bigint), ('CORI', 50000000::bigint),
      ('PALM', 45000000::bigint), ('FERR', 22000000::bigint),
      ('FLAM', 45000000::bigint), ('BAHI', 35000000::bigint),
      ('CRZR', 35000000::bigint), ('GREM', 30000000::bigint),
      ('INTR', 35000000::bigint), ('BRAG', 22000000::bigint),
      ('FLUM', 30000000::bigint), ('SANT', 30000000::bigint),
      ('ATMG', 30000000::bigint), ('MIXT', 20000000::bigint),
      ('JUVE', 22000000::bigint), ('AMMG', 20000000::bigint),
      ('VASC', 25000000::bigint), ('ITAB', 20000000::bigint),
      ('MINB', 20000000::bigint), ('PIAU', 20000000::bigint)
    ) as expected(id, valuation_usd)
    left join public.clubs c on c.id = expected.id
    where c.id is null
      or c.valuation_usd <> expected.valuation_usd
      or c.valuation_source <> 'Futfex valuation'
  ) then
    raise exception 'Brasileirão Feminino owner valuations do not match the supplied inputs';
  end if;

  select count(*) into v_count from public.clubs;
  if v_count <> 219
     or (select count(distinct id) from public.clubs) <> 219
     or exists (select 1 from public.clubs where id !~ '^[A-Z0-9]{2,5}$') then
    raise exception 'All 219 league tickers must be unique and match ^[A-Z0-9]{2,5}$';
  end if;
end $$;

rollback;
