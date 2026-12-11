do $$
declare
  v_tickers text[] := array['SALZ', 'AUWI', 'STPL', 'STUR', 'VIEN', 'RAPI', 'LASK', 'ALTA', 'KLEI', 'SUED'];
begin
  if exists (
    select 1
    from public.clubs c
    where c.id = any(v_tickers)
      and (
        c.league_id <> 'OEFBF'
        or exists (select 1 from public.trades t where t.club_id = c.id)
        or exists (select 1 from public.holdings h where h.club_id = c.id)
      )
  ) then
    raise exception 'Cannot add or update ÖFB Frauen-Bundesliga tickers with a collision, trades, or holdings.';
  end if;
end $$;

insert into public.leagues (id, name, country, season_label, club_count)
values ('OEFBF', 'ÖFB Frauen-Bundesliga', 'Austria', '2026-27', 10)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with expansion_clubs (id, valuation_usd, final_rank, current_rank, played, wins, draws, losses, goals_for, goals_against, points) as (
  values
    ('SALZ', 90000000::bigint, 4::int, 4, 13, 6, 1, 6, 16, 17, 19),
    ('AUWI', 85000000::bigint, 1::int, 2, 13, 10, 2, 1, 37, 3, 32),
    ('STPL', 80000000::bigint, 2::int, 1, 14, 12, 1, 1, 41, 7, 37),
    ('STUR', 75000000::bigint, 3::int, 3, 14, 10, 2, 2, 35, 11, 32),
    ('VIEN', 60000000::bigint, 6::int, 6, 14, 3, 6, 5, 21, 28, 15),
    ('RAPI', 58000000::bigint, null::int, 7, 14, 3, 5, 6, 16, 27, 14),
    ('LASK', 55000000::bigint, 7::int, 8, 14, 4, 2, 8, 13, 25, 14),
    ('ALTA', 50000000::bigint, 5::int, 5, 14, 5, 3, 6, 22, 27, 18),
    ('KLEI', 45000000::bigint, 9::int, 9, 14, 2, 1, 11, 11, 40, 7),
    ('SUED', 40000000::bigint, null::int, 10, 14, 1, 3, 10, 8, 35, 6)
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
  id, 'OEFBF', 'n/a', 'n/a', 'n/a', null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2025-26', position_adj,
  jsonb_build_object(
    'played', played, 'wins', wins, 'draws', draws, 'losses', losses,
    'goalsFor', goals_for, 'goalsAgainst', goals_against, 'points', points,
    'currentRank', current_rank, 'currentSeason', '2026-27',
    'season', '2025-26', 'asOfDate', '2026-12-11',
    'standingsSource', 'Owner-supplied tables; source note cites Wikipedia',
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
where c.league_id = 'OEFBF'
  and not exists (
    select 1 from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
