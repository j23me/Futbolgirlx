begin;

do $$
begin
  if (select count(*) from public.clubs where league_id = 'OEFBF') <> 10
     or (select club_count from public.leagues where id = 'OEFBF') <> 10
     or (select season_label from public.leagues where id = 'OEFBF') <> '2026-27' then
    raise exception 'ÖFB Frauen-Bundesliga metadata or club count is inconsistent';
  end if;

  if exists (
    with expected (id, valuation_usd, final_rank, current_rank) as (
      values
        ('SALZ', 90000000::bigint, 4::int, 4),
        ('AUWI', 85000000::bigint, 1::int, 2),
        ('STPL', 80000000::bigint, 2::int, 1),
        ('STUR', 75000000::bigint, 3::int, 3),
        ('VIEN', 60000000::bigint, 6::int, 6),
        ('RAPI', 58000000::bigint, null::int, 7),
        ('LASK', 55000000::bigint, 7::int, 8),
        ('ALTA', 50000000::bigint, 5::int, 5),
        ('KLEI', 45000000::bigint, 9::int, 9),
        ('SUED', 40000000::bigint, null::int, 10)
    )
    select 1
    from expected e
    left join public.clubs c on c.id = e.id and c.league_id = 'OEFBF'
    where c.id is null
      or c.valuation_usd <> e.valuation_usd
      or c.final_rank is distinct from e.final_rank
      or c.data->>'currentRank' is distinct from e.current_rank::text
      or c.season_label is distinct from '2025-26'
      or c.float_shares <> 10000000
      or c.valuation_source is distinct from 'Futfex valuation'
      or c.initial_price <> round(e.valuation_usd::numeric / 10000000, 6)
      or c.position_adj is distinct from case
        when e.final_rank is null then 0::numeric
        else round((0.06::numeric * (9 - (e.final_rank - 1) * 2)) / 9, 5)
      end
      or c.anchor_price <> c.base_anchor_price
      or c.data->>'played' is null
      or c.data->>'points' is null
      or c.data->>'standingsSource' is distinct from 'Owner-supplied tables; source note cites Wikipedia'
      or c.data->>'source' is distinct from 'Futfex valuation'
      or c.data->>'asOfDate' is distinct from '2026-12-11'
      or not exists (
        select 1 from public.price_ticks t
        where t.club_id = c.id and t.source = 'seed' and t.price = c.initial_price
      )
  ) then
    raise exception 'ÖFB Frauen-Bundesliga valuations, ranks, pricing, standings, or seed ticks are inconsistent';
  end if;
end
$$;

rollback;
