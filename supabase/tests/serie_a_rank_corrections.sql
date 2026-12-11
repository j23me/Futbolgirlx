begin;

do $$
begin
  if (select count(*) from public.clubs where league_id = 'SERIEA') <> 12
     or (select club_count from public.leagues where id = 'SERIEA') <> 12 then
    raise exception 'Serie A market metadata or club count is inconsistent';
  end if;

  if exists (
    with expected (id, final_rank, current_rank) as (
      values
        ('TORI', 3::int, 4::int),
        ('ROMA', 1::int, 1::int),
        ('INTE', 2::int, 2::int),
        ('MILN', 6::int, 6::int),
        ('FIOR', 4::int, 3::int),
        ('COMO', null::int, 5::int),
        ('NAPL', 7::int, 10::int),
        ('LAZI', 5::int, 11::int),
        ('SASS', 9::int, 11::int),
        ('PARM', 11::int, 7::int),
        ('COMW', 8::int, 7::int),
        ('TERN', 10::int, 7::int)
    ),
    prepared as (
      select
        expected.*,
        case
          when expected.final_rank is null then 0::numeric
          else round((
            0.06::numeric * (
              11 - (least(expected.final_rank, 12) - 1) * 2
            )
          ) / 11, 5)
        end as position_adj
      from expected
    )
    select 1
    from prepared e
    left join public.clubs c on c.id = e.id and c.league_id = 'SERIEA'
    where c.id is null
      or c.final_rank is distinct from e.final_rank
      or c.position_adj is distinct from e.position_adj
      or c.anchor_price <> c.base_anchor_price
      or c.data->>'currentRank' is distinct from e.current_rank::text
      or c.data->>'currentRankSeason' is distinct from '2026-27'
      or c.data->>'currentRankAsOfDate' is distinct from '2026-11-22'
      or c.data->>'currentRankSource' is distinct from '2026-27 Serie A Women table, updated 2026-11-22'
      or c.data->>'currentRankSourceUrl' is distinct from 'https://it.wikipedia.org/wiki/Serie_A_2026-2027_(calcio_femminile)#Classifica'
      or c.data->>'finalRankSource' is distinct from '2025-26 Serie A Women final table'
      or c.data->>'finalRankSourceUrl' is distinct from 'https://en.wikipedia.org/wiki/2025%E2%80%9326_Serie_A_(women)#League_table'
      or (e.id = 'COMO' and c.data->>'rankingNote' is distinct from 'Promoted for 2026-27; no 2025-26 top-flight final rank.')
      or (e.id <> 'COMO' and c.data ? 'rankingNote')
      or not exists (
        select 1 from public.price_ticks t
        where t.club_id = c.id and t.source = 'seed' and t.price = c.initial_price
      )
  ) then
    raise exception 'Serie A ranks, position adjustments, anchors, or provenance are inconsistent';
  end if;
end
$$;

rollback;
