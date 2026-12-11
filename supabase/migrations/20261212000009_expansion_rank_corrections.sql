do $$
declare
  v_tickers text[] := array[
    'ANDR', 'BRUG', 'GENK', 'RAAL', 'LEUV', 'STAN', 'ZULT', 'GENT',
    'CARS', 'DCPO', 'JAX', 'LEX', 'DALL', 'TBSU', 'BKLY', 'FTLU',
    'SUED'
  ];
begin
  if (select count(*) from public.clubs where id = any(v_tickers)) <> cardinality(v_tickers) then
    raise exception 'Cannot correct expansion ranks: expected all % target clubs.', cardinality(v_tickers);
  end if;

  if exists (
    select 1
    from public.clubs c
    where c.id = any(v_tickers)
      and (
        exists (select 1 from public.trades t where t.club_id = c.id)
        or exists (select 1 from public.holdings h where h.club_id = c.id)
      )
  ) then
    raise exception 'Cannot correct expansion ranks after trades or holdings exist for a target club.';
  end if;
end $$;

do $$
declare
  v_updated integer;
begin
  with rank_updates (
    league_id, id, final_rank, standings_source, ranking_note
  ) as (
    values
      ('BELG', 'ANDR', 2::int, 'Owner-supplied 2025-26 regular competition standings; RAAL replaced Westerlo for 2026-27', null::text),
      ('BELG', 'BRUG', 3::int, 'Owner-supplied 2025-26 regular competition standings; RAAL replaced Westerlo for 2026-27', null::text),
      ('BELG', 'GENK', 6::int, 'Owner-supplied 2025-26 regular competition standings; RAAL replaced Westerlo for 2026-27', null::text),
      ('BELG', 'RAAL', null::int, 'Owner-supplied 2025-26 regular competition standings; RAAL replaced Westerlo for 2026-27', 'No 2025-26 rank; replaced KVC Westerlo for 2026-27.'),
      ('BELG', 'LEUV', 1::int, 'Owner-supplied 2025-26 regular competition standings; RAAL replaced Westerlo for 2026-27', null::text),
      ('BELG', 'STAN', 4::int, 'Owner-supplied 2025-26 regular competition standings; RAAL replaced Westerlo for 2026-27', null::text),
      ('BELG', 'ZULT', 5::int, 'Owner-supplied 2025-26 regular competition standings; RAAL replaced Westerlo for 2026-27', null::text),
      ('BELG', 'GENT', 7::int, 'Owner-supplied 2025-26 regular competition standings; RAAL replaced Westerlo for 2026-27', null::text),
      ('USLSL', 'CARS', 3::int, 'Owner-supplied 2025-26 final regular-season standings; Spokane Zephyr is not in the 2026-27 roster', null::text),
      ('USLSL', 'DCPO', 6::int, 'Owner-supplied 2025-26 final regular-season standings; Spokane Zephyr is not in the 2026-27 roster', null::text),
      ('USLSL', 'JAX', 2::int, 'Owner-supplied 2025-26 final regular-season standings; Spokane Zephyr is not in the 2026-27 roster', null::text),
      ('USLSL', 'LEX', 1::int, 'Owner-supplied 2025-26 final regular-season standings; Spokane Zephyr is not in the 2026-27 roster', null::text),
      ('USLSL', 'DALL', 4::int, 'Owner-supplied 2025-26 final regular-season standings; Spokane Zephyr is not in the 2026-27 roster', null::text),
      ('USLSL', 'TBSU', 8::int, 'Owner-supplied 2025-26 final regular-season standings; Spokane Zephyr is not in the 2026-27 roster', null::text),
      ('USLSL', 'BKLY', 7::int, 'Owner-supplied 2025-26 final regular-season standings; Spokane Zephyr is not in the 2026-27 roster', null::text),
      ('USLSL', 'FTLU', 9::int, 'Owner-supplied 2025-26 final regular-season standings; Spokane Zephyr is not in the 2026-27 roster', null::text),
      ('OEFBF', 'SUED', 10::int, 'Owner-supplied tables; source note cites Wikipedia', null::text)
  ),
  prepared as (
    select
      updates.*,
      league.club_count,
      case
        when updates.final_rank is null then 0::numeric
        else round((
          0.06::numeric * (
            league.club_count - 1
            - (least(updates.final_rank, league.club_count) - 1) * 2
          )
        ) / (league.club_count - 1), 5)
      end as position_adj
    from rank_updates updates
    join public.leagues league on league.id = updates.league_id
  )
  update public.clubs c
  set final_rank = prepared.final_rank,
      position_adj = prepared.position_adj,
      data = (
        (c.data - 'rankingNote' - 'standingsSource' - 'positionAdjustmentNote')
        || jsonb_build_object(
          'standingsSource', prepared.standings_source,
          'source', 'Futfex valuation'
        )
        || case
          when prepared.ranking_note is null then '{}'::jsonb
          else jsonb_build_object('rankingNote', prepared.ranking_note)
        end
      )
  from prepared
  where c.id = prepared.id
    and c.league_id = prepared.league_id;

  get diagnostics v_updated = row_count;
  if v_updated <> 17 then
    raise exception 'Expected to correct 17 expansion ranks, updated %.', v_updated;
  end if;
end $$;

select public.recompute_anchors();
