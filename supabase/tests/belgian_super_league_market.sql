begin;

do $$
begin
  if (select count(*) from public.clubs where league_id = 'BELG') <> 8
     or (select club_count from public.leagues where id = 'BELG') <> 8
     or (select season_label from public.leagues where id = 'BELG') <> '2026-27' then
    raise exception 'Belgian league metadata or club count is inconsistent';
  end if;

  if exists (
    with expected (id, valuation_usd, current_rank) as (
      values
        ('ANDR', 85000000::bigint, 1),
        ('BRUG', 80000000::bigint, 2),
        ('GENK', 60000000::bigint, 3),
        ('RAAL', 50000000::bigint, 4),
        ('LEUV', 75000000::bigint, 5),
        ('STAN', 55000000::bigint, 6),
        ('ZULT', 40000000::bigint, 7),
        ('GENT', 45000000::bigint, 8)
    )
    select 1
    from expected e
    left join public.clubs c on c.id = e.id and c.league_id = 'BELG'
    where c.id is null
      or c.valuation_usd <> e.valuation_usd
      or c.final_rank is not null
      or c.data->>'currentRank' is distinct from e.current_rank::text
      or c.season_label is distinct from '2025-26'
      or c.float_shares <> 10000000
      or c.valuation_source is distinct from 'Futfex valuation'
      or c.initial_price <> round(e.valuation_usd::numeric / 10000000, 6)
      or c.position_adj <> 0
      or c.anchor_price <> c.initial_price
      or c.data->>'played' is null
      or c.data->>'points' is null
      or c.data->>'standingsSource' is distinct from 'Owner-supplied table; prior-season positions are championship playoff positions'
      or c.data->>'source' is distinct from 'Futfex valuation'
      or c.data->>'asOfDate' is distinct from '2026-12-11'
      or not exists (
        select 1 from public.price_ticks t
        where t.club_id = c.id and t.source = 'seed' and t.price = c.initial_price
      )
  ) then
    raise exception 'Belgian league valuations, ranks, pricing, standings, or seed ticks are inconsistent';
  end if;
end
$$;

rollback;
