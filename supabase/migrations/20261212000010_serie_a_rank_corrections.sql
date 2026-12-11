do $$
declare
  v_tickers text[] := array[
    'TORI', 'ROMA', 'INTE', 'MILN', 'FIOR', 'COMO',
    'NAPL', 'LAZI', 'SASS', 'PARM', 'COMW', 'TERN'
  ];
begin
  if (select count(*) from public.clubs where id = any(v_tickers)) <> cardinality(v_tickers) then
    raise exception 'Cannot correct Serie A ranks: expected all % target clubs.', cardinality(v_tickers);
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
    raise exception 'Cannot correct Serie A ranks after trades or holdings exist for a target club.';
  end if;
end $$;

do $$
declare
  v_updated integer;
begin
  with rank_updates (id, final_rank, current_rank, ranking_note) as (
    values
      ('TORI', 3::int, 4::int, null::text),
      ('ROMA', 1::int, 1::int, null::text),
      ('INTE', 2::int, 2::int, null::text),
      ('MILN', 6::int, 6::int, null::text),
      ('FIOR', 4::int, 3::int, null::text),
      ('COMO', null::int, 5::int, 'Promoted for 2026-27; no 2025-26 top-flight final rank.'),
      ('NAPL', 7::int, 10::int, null::text),
      ('LAZI', 5::int, 11::int, null::text),
      ('SASS', 9::int, 11::int, null::text),
      ('PARM', 11::int, 7::int, null::text),
      ('COMW', 8::int, 7::int, null::text),
      ('TERN', 10::int, 7::int, null::text)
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
    cross join public.leagues league
    where league.id = 'SERIEA'
  )
  update public.clubs c
  set final_rank = prepared.final_rank,
      position_adj = prepared.position_adj,
      data = (
        (c.data - 'rankingNote' - 'currentRank' - 'currentRankSeason' - 'currentRankAsOfDate'
          - 'currentRankSource' - 'currentRankSourceUrl' - 'finalRankSource' - 'finalRankSourceUrl')
        || jsonb_build_object(
          'currentRank', prepared.current_rank,
          'currentRankSeason', '2026-27',
          'currentRankAsOfDate', '2026-11-22',
          'currentRankSource', '2026-27 Serie A Women table, updated 2026-11-22',
          'currentRankSourceUrl', 'https://it.wikipedia.org/wiki/Serie_A_2026-2027_(calcio_femminile)#Classifica',
          'finalRankSource', '2025-26 Serie A Women final table',
          'finalRankSourceUrl', 'https://en.wikipedia.org/wiki/2025%E2%80%9326_Serie_A_(women)#League_table',
          'source', 'Futfex valuation'
        )
        || case
          when prepared.ranking_note is null then '{}'::jsonb
          else jsonb_build_object('rankingNote', prepared.ranking_note)
        end
      )
  from prepared
  where c.id = prepared.id
    and c.league_id = 'SERIEA';

  get diagnostics v_updated = row_count;
  if v_updated <> 12 then
    raise exception 'Expected to correct 12 Serie A ranks, updated %.', v_updated;
  end if;
end $$;

select public.recompute_anchors();
