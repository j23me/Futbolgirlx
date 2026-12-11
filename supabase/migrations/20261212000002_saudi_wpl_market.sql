do $$
declare
  v_tickers text[] := array['NASR', 'HILA', 'ITTI', 'AHLI', 'QADS', 'ULA', 'NEOM', 'TARA'];
begin
  if exists (
    select 1
    from public.clubs c
    where c.id = any(v_tickers)
      and (
        c.league_id <> 'SAUDIWPL'
        or exists (select 1 from public.trades t where t.club_id = c.id)
        or exists (select 1 from public.holdings h where h.club_id = c.id)
      )
  ) then
    raise exception 'Cannot add or update Saudi WPL tickers with a collision, trades, or holdings.';
  end if;
end $$;

insert into public.leagues (id, name, country, season_label, club_count)
values ('SAUDIWPL', 'Saudi Women''s Premier League', 'Saudi Arabia', '2026-27', 8)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with expansion_clubs (id, valuation_usd, final_rank, current_rank, played, wins, draws, losses, goals_for, goals_against, points) as (
  values
    ('NASR', 260000000::bigint, 1::int, 1, 8, 7, 0, 1, 22, 9, 21),
    ('HILA', 240000000::bigint, 5::int, 4, 7, 4, 1, 2, 26, 8, 13),
    ('ITTI', 220000000::bigint, 3::int, 3, 7, 5, 1, 1, 22, 8, 16),
    ('AHLI', 210000000::bigint, 2::int, 7, 7, 1, 1, 5, 6, 33, 4),
    ('QADS', 160000000::bigint, 4::int, 2, 7, 5, 1, 1, 31, 4, 16),
    ('ULA', 140000000::bigint, 6::int, 5, 7, 3, 0, 4, 15, 13, 9),
    ('NEOM', 130000000::bigint, 7::int, 6, 8, 1, 2, 5, 9, 22, 5),
    ('TARA', 75000000::bigint, null::int, 8, 7, 0, 0, 7, 7, 41, 0)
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
  id, 'SAUDIWPL', 'n/a', 'n/a', 'n/a', null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2025-26', position_adj,
  jsonb_build_object(
    'played', played, 'wins', wins, 'draws', draws, 'losses', losses,
    'goalsFor', goals_for, 'goalsAgainst', goals_against, 'points', points,
    'currentRank', current_rank, 'currentSeason', '2026-27',
    'season', '2025-26', 'asOfDate', '2026-12-11',
    'standingsSource', 'Owner-supplied tables; source notes cite Wikipedia and Soccerway',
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
where c.league_id = 'SAUDIWPL'
  and not exists (
    select 1 from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
