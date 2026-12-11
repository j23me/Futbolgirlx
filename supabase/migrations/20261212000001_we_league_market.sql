do $$
declare
  v_tickers text[] := array[
    'URAW', 'TVER', 'CERZ', 'INAC', 'SANF', 'OMIY',
    'JEF', 'VEGA', 'NOJI', 'ALBN', 'CHIF', 'NAGN'
  ];
begin
  if exists (
    select 1
    from public.clubs c
    where c.id = any(v_tickers)
      and (
        c.league_id <> 'WELEAGUE'
        or exists (select 1 from public.trades t where t.club_id = c.id)
        or exists (select 1 from public.holdings h where h.club_id = c.id)
      )
  ) then
    raise exception 'Cannot add or update WE League tickers with a collision, trades, or holdings.';
  end if;
end $$;

insert into public.leagues (id, name, country, season_label, club_count)
values ('WELEAGUE', 'WE League', 'Japan', '2026-27', 12)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with expansion_clubs (id, valuation_usd, final_rank, current_rank, played, wins, draws, losses, goals_for, goals_against, points) as (
  values
    ('URAW', 100000000::bigint, 2::int, 1, 11, 8, 1, 2, 21, 7, 25),
    ('TVER', 95000000::bigint, 3::int, 2, 11, 8, 0, 3, 28, 15, 24),
    ('CERZ', 90000000::bigint, 10::int, 3, 11, 5, 5, 1, 22, 13, 20),
    ('INAC', 85000000::bigint, 1::int, 7, 11, 4, 2, 5, 16, 25, 14),
    ('SANF', 75000000::bigint, 4::int, 4, 11, 6, 0, 5, 15, 13, 18),
    ('OMIY', 70000000::bigint, 7::int, 8, 11, 4, 1, 6, 12, 13, 13),
    ('JEF', 65000000::bigint, 9::int, 5, 11, 5, 1, 5, 11, 12, 16),
    ('VEGA', 60000000::bigint, 5::int, 9, 11, 4, 1, 6, 15, 19, 13),
    ('NOJI', 55000000::bigint, 8::int, 6, 11, 4, 4, 3, 10, 13, 16),
    ('ALBN', 50000000::bigint, 6::int, 12, 11, 2, 2, 7, 7, 13, 8),
    ('CHIF', 45000000::bigint, 11::int, 11, 11, 3, 1, 7, 9, 17, 10),
    ('NAGN', 40000000::bigint, 12::int, 10, 11, 2, 4, 5, 8, 14, 10)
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
  id, 'WELEAGUE', 'n/a', 'n/a', 'n/a', null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2025-26', position_adj,
  jsonb_build_object(
    'played', played, 'wins', wins, 'draws', draws, 'losses', losses,
    'goalsFor', goals_for, 'goalsAgainst', goals_against, 'points', points,
    'currentRank', current_rank, 'currentSeason', '2026-27',
    'season', '2025-26', 'asOfDate', '2026-12-11',
    'standingsSource', 'WE League standings',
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
where c.league_id = 'WELEAGUE'
  and not exists (
    select 1 from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
