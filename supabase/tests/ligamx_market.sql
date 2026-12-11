begin;

do $$
declare
  v_count integer;
begin
  select count(*) into v_count
  from public.clubs
  where league_id = 'LIGAMX';
  if v_count <> 18 then
    raise exception 'Expected 18 Liga MX Femenil clubs, got %', v_count;
  end if;

  if (select club_count from public.leagues where id = 'LIGAMX') <> 18
     or (select season_label from public.leagues where id = 'LIGAMX') <> '2025-26'
     or (select name from public.leagues where id = 'LIGAMX') <> 'Liga MX Femenil'
     or (select country from public.leagues where id = 'LIGAMX') <> 'Mexico' then
    raise exception 'Liga MX Femenil league metadata is inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs c
    where c.league_id = 'LIGAMX'
      and (
        c.float_shares <> 10000000
        or c.initial_price <> round(c.valuation_usd::numeric / 10000000, 6)
        or c.valuation_source <> 'Futfex valuation'
        or c.initial_price <= 0
        or c.anchor_price <= 0
        or c.stadium is not null
        or c.capacity is not null
        or c.data->>'season' <> '2025-26'
        or c.data->>'asOfDate' <> '2026-12-09'
        or not exists (
          select 1 from public.price_ticks t
          where t.club_id = c.id and t.source = 'seed' and t.price = c.initial_price
        )
      )
  ) then
    raise exception 'Liga MX Femenil pricing or seed ticks are inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs
    where league_id = 'LIGAMX'
      and position_adj <> round((0.06::numeric * (17 - (final_rank - 1) * 2)) / 17, 5)
  ) then
    raise exception 'Liga MX Femenil rank adjustments are inconsistent';
  end if;

  if (select position_adj from public.clubs where id = 'AMER') <> 0.06
     or (select position_adj from public.clubs where id = 'NECA') <> -0.06 then
    raise exception 'Liga MX Femenil positions must span +6%% to -6%%';
  end if;

  if exists (
    select expected.id
    from (values
      ('AMER', 90000000::bigint), ('UANL', 90000000::bigint),
      ('PACH', 60000000::bigint), ('MTY', 90000000::bigint),
      ('TOLU', 55000000::bigint), ('GUAD', 80000000::bigint),
      ('CAZL', 60000000::bigint), ('JUAR', 35000000::bigint),
      ('SLP', 35000000::bigint), ('UNAM', 55000000::bigint),
      ('LEON', 45000000::bigint), ('TIJU', 35000000::bigint),
      ('ATLS', 45000000::bigint), ('TORR', 35000000::bigint),
      ('MAZA', 30000000::bigint), ('QUER', 30000000::bigint),
      ('PUEB', 35000000::bigint), ('NECA', 30000000::bigint)
    ) as expected(id, valuation_usd)
    left join public.clubs c on c.id = expected.id
    where c.id is null
      or c.valuation_usd <> expected.valuation_usd
      or c.valuation_source <> 'Futfex valuation'
  ) then
    raise exception 'Liga MX Femenil owner valuations do not match the supplied inputs';
  end if;

  select count(*) into v_count from public.clubs;
  if v_count <> 219
     or (select count(distinct id) from public.clubs) <> 219
     or exists (select 1 from public.clubs where id !~ '^[A-Z0-9]{2,5}$') then
    raise exception 'All 219 league tickers must be unique and match ^[A-Z0-9]{2,5}$';
  end if;
end $$;

rollback;
