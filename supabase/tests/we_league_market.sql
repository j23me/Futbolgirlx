begin;

do $$
begin
  if (select count(*) from public.clubs where league_id = 'WELEAGUE') <> 12
     or (select club_count from public.leagues where id = 'WELEAGUE') <> 12
     or (select season_label from public.leagues where id = 'WELEAGUE') <> '2026-27' then
    raise exception 'WE League metadata or club count is inconsistent';
  end if;

  if exists (
    with expected (id, valuation_usd, final_rank, current_rank) as (
      values
        ('URAW', 100000000::bigint, 2::int, 1),
        ('TVER', 95000000::bigint, 3::int, 2),
        ('CERZ', 90000000::bigint, 10::int, 3),
        ('INAC', 85000000::bigint, 1::int, 7),
        ('SANF', 75000000::bigint, 4::int, 4),
        ('OMIY', 70000000::bigint, 7::int, 8),
        ('JEF', 65000000::bigint, 9::int, 5),
        ('VEGA', 60000000::bigint, 5::int, 9),
        ('NOJI', 55000000::bigint, 8::int, 6),
        ('ALBN', 50000000::bigint, 6::int, 12),
        ('CHIF', 45000000::bigint, 11::int, 11),
        ('NAGN', 40000000::bigint, 12::int, 10)
    )
    select 1
    from expected e
    left join public.clubs c on c.id = e.id and c.league_id = 'WELEAGUE'
    where c.id is null
      or c.valuation_usd <> e.valuation_usd
      or c.final_rank is distinct from e.final_rank
      or c.data->>'currentRank' is distinct from e.current_rank::text
      or c.season_label is distinct from '2025-26'
      or c.float_shares <> 10000000
      or c.valuation_source is distinct from 'Futfex valuation'
      or c.initial_price <> round(e.valuation_usd::numeric / 10000000, 6)
      or c.position_adj is distinct from round((0.06::numeric * (11 - (e.final_rank - 1) * 2)) / 11, 5)
      or c.anchor_price <> c.base_anchor_price
      or c.data->>'played' is null
      or c.data->>'points' is null
      or c.data->>'standingsSource' is distinct from 'WE League standings'
      or c.data->>'source' is distinct from 'Futfex valuation'
      or c.data->>'asOfDate' is distinct from '2026-12-11'
      or not exists (
        select 1 from public.price_ticks t
        where t.club_id = c.id and t.source = 'seed' and t.price = c.initial_price
      )
  ) then
    raise exception 'WE League valuations, ranks, pricing, standings, or seed ticks are inconsistent';
  end if;
end
$$;

rollback;
