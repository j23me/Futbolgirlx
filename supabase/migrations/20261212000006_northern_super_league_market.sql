do $$
declare
  v_tickers text[] := array['MTLR', 'OTTA', 'TORO', 'VANC', 'HALI', 'CALG'];
begin
  if exists (
    select 1
    from public.clubs c
    where c.id = any(v_tickers)
      and (
        c.league_id <> 'NSL'
        or exists (select 1 from public.trades t where t.club_id = c.id)
        or exists (select 1 from public.holdings h where h.club_id = c.id)
      )
  ) then
    raise exception 'Cannot add or update Northern Super League tickers with a collision, trades, or holdings.';
  end if;
end $$;

insert into public.leagues (id, name, country, season_label, club_count)
values ('NSL', 'Northern Super League', 'Canada', '2026', 6)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with expansion_clubs (id, valuation_usd, final_rank, current_rank, played, wins, draws, losses, goals_for, goals_against, points) as (
  values
    ('MTLR', 85000000::bigint, 1::int, 1, 25, 12, 9, 4, 43, 27, 45),
    ('OTTA', 70000000::bigint, 2::int, 2, 25, 12, 4, 9, 49, 44, 40),
    ('TORO', 90000000::bigint, 3::int, 3, 25, 10, 9, 6, 38, 24, 39),
    ('VANC', 80000000::bigint, 4::int, 4, 25, 9, 12, 4, 47, 55, 31),
    ('HALI', 55000000::bigint, 5::int, 5, 25, 7, 8, 10, 24, 24, 29),
    ('CALG', 60000000::bigint, 6::int, 6, 25, 5, 6, 14, 28, 55, 21)
),
league_size as (
  select count(*)::int as club_count from expansion_clubs
),
prepared as (
  select
    c.*,
    round(c.valuation_usd::numeric / 10000000, 6) as initial_price,
    case
      when c.final_rank is null then 0::numeric
      else round((0.06::numeric * (s.club_count - 1 - (c.final_rank - 1) * 2)) / (s.club_count - 1), 5)
    end as position_adj
  from expansion_clubs c
  cross join league_size s
)
insert into public.clubs (
  id, league_id, name, display_name, city, stadium, capacity, founded, first_season,
  valuation_usd, valuation_source, valuation_confidence, float_shares, initial_price,
  anchor_price, final_rank, season_label, position_adj, data
)
select
  id, 'NSL', 'n/a', 'n/a', 'n/a', null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2026', position_adj,
  jsonb_build_object(
    'played', played, 'wins', wins, 'draws', draws, 'losses', losses,
    'goalsFor', goals_for, 'goalsAgainst', goals_against, 'points', points,
    'currentRank', current_rank, 'currentSeason', '2026',
    'season', '2026', 'asOfDate', '2026-12-11',
    'standingsSource', 'Northern Super League table',
    'source', 'Futfex valuation'
  )
from prepared
on conflict (id) do update set
  league_id = excluded.league_id,
  name = excluded.name,
  display_name = excluded.display_name,
  city = excluded.city,
  stadium = excluded.stadium,
  capacity = excluded.capacity,
  founded = excluded.founded,
  first_season = excluded.first_season,
  valuation_usd = excluded.valuation_usd,
  valuation_source = excluded.valuation_source,
  valuation_confidence = excluded.valuation_confidence,
  float_shares = excluded.float_shares,
  initial_price = excluded.initial_price,
  anchor_price = excluded.anchor_price,
  final_rank = excluded.final_rank,
  season_label = excluded.season_label,
  position_adj = excluded.position_adj,
  data = excluded.data;

insert into public.price_ticks (club_id, price, source)
select c.id, c.initial_price, 'seed'
from public.clubs c
where c.league_id = 'NSL'
  and not exists (
    select 1 from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
