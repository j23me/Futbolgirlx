begin;

do $$
declare
  v_count integer;
begin
  select count(*) into v_count
  from public.clubs
  where league_id = 'PREMIERE';
  if v_count <> 12 then
    raise exception 'Expected 12 Première Ligue clubs, got %', v_count;
  end if;

  if (select club_count from public.leagues where id = 'PREMIERE') <> 12
     or (select name from public.leagues where id = 'PREMIERE') <> 'Première Ligue'
     or (select country from public.leagues where id = 'PREMIERE') <> 'France'
     or (select season_label from public.leagues where id = 'PREMIERE') <> '2025-26' then
    raise exception 'Première Ligue league metadata is inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs c
    where c.league_id = 'PREMIERE'
      and (
        c.float_shares <> 10000000
        or c.initial_price <> round(c.valuation_usd::numeric / 10000000, 6)
        or c.base_anchor_price <> round(c.initial_price * (1 + c.position_adj), 6)
        or c.valuation_source <> 'Futfex valuation'
        or c.season_label <> '2025-26'
        or c.stadium is not null
        or c.capacity is not null
        or not exists (
          select 1
          from public.price_ticks t
          where t.club_id = c.id
            and t.source = 'seed'
            and t.price = c.base_anchor_price
        )
      )
  ) then
    raise exception 'Première Ligue pricing, facts, or seed ticks are inconsistent';
  end if;

  if exists (
    select expected.id
    from (values
      ('LYON', 700000000::bigint), ('PARS', 850000000::bigint),
      ('PAFC', 150000000::bigint), ('MARS', 90000000::bigint),
      ('NANT', 80000000::bigint), ('FLEU', 75000000::bigint),
      ('STRA', 70000000::bigint), ('MONT', 65000000::bigint),
      ('LENS', 60000000::bigint), ('TOUL', 60000000::bigint),
      ('HAVR', 55000000::bigint), ('SMAL', 50000000::bigint)
    ) as expected(id, valuation_usd)
    left join public.clubs c
      on c.id = expected.id and c.league_id = 'PREMIERE'
    where c.id is null
      or c.valuation_usd <> expected.valuation_usd
      or c.valuation_source <> 'Futfex valuation'
  ) then
    raise exception 'Première Ligue tickers or owner valuations are inconsistent';
  end if;

  if exists (
    select 1
    from public.clubs c
    where c.league_id = 'PREMIERE'
      and (
        (c.final_rank is null and c.position_adj <> 0)
        or (
          c.final_rank is not null
          and c.position_adj <> round((0.06::numeric * (11 - (c.final_rank - 1) * 2)) / 11, 5)
        )
        or (
          c.data->>'promoted' = 'true'
          and (c.final_rank is not null or c.position_adj <> 0)
        )
      )
  ) then
    raise exception 'Première Ligue rank adjustments or promoted status are inconsistent';
  end if;

  select count(*) into v_count from public.clubs;
  if v_count <> 219
     or (select count(distinct id) from public.clubs) <> 219
     or exists (select 1 from public.clubs where id !~ '^[A-Z0-9]{2,5}$') then
    raise exception 'All 219 league tickers must be unique and match ^[A-Z0-9]{2,5}$';
  end if;
end
$$;

rollback;
