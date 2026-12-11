do $$
declare
  v_tickers text[] := array['CARS', 'DCPO', 'JAX', 'LEX', 'DALL', 'TBSU', 'BKLY', 'FTLU'];
begin
  if exists (
    select 1
    from public.clubs c
    where c.id = any(v_tickers)
      and (
        c.league_id <> 'USLSL'
        or exists (select 1 from public.trades t where t.club_id = c.id)
        or exists (select 1 from public.holdings h where h.club_id = c.id)
      )
  ) then
    raise exception 'Cannot add or update USL Super League tickers with a collision, trades, or holdings.';
  end if;
end $$;

insert into public.leagues (id, name, country, season_label, club_count)
values ('USLSL', 'USL Super League', 'United States', '2026-27', 8)
on conflict (id) do update set
  name = excluded.name,
  country = excluded.country,
  season_label = excluded.season_label,
  club_count = excluded.club_count;

with expansion_clubs (id, valuation_usd, final_rank, current_rank, played, wins, draws, losses, goals_for, goals_against, points) as (
  values
    ('CARS', 90000000::bigint, null::int, 1, 14, 9, 3, 2, 23, 9, 30),
    ('DCPO', 85000000::bigint, null::int, 2, 14, 8, 3, 3, 23, 12, 27),
    ('JAX', 80000000::bigint, null::int, 3, 14, 6, 6, 2, 28, 20, 24),
    ('LEX', 70000000::bigint, null::int, 4, 14, 7, 2, 5, 24, 13, 23),
    ('DALL', 75000000::bigint, null::int, 5, 14, 5, 3, 6, 15, 19, 18),
    ('TBSU', 60000000::bigint, null::int, 6, 14, 3, 4, 7, 13, 19, 13),
    ('BKLY', 75000000::bigint, null::int, 7, 14, 3, 3, 8, 13, 29, 12),
    ('FTLU', 55000000::bigint, null::int, 8, 14, 2, 2, 10, 7, 25, 8)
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
  id, 'USLSL', 'n/a', 'n/a', 'n/a', null, null, null, null,
  valuation_usd, 'Futfex valuation', null, 10000000, initial_price,
  round(initial_price * (1 + position_adj), 6),
  final_rank, '2025-26', position_adj,
  jsonb_build_object(
    'played', played, 'wins', wins, 'draws', draws, 'losses', losses,
    'goalsFor', goals_for, 'goalsAgainst', goals_against, 'points', points,
    'currentRank', current_rank, 'currentSeason', '2026-27',
    'season', '2025-26', 'asOfDate', '2026-12-11',
    'standingsSource', 'Owner-supplied current table; prior final table not available in retained inputs',
    'source', 'Futfex valuation',
    'rankingNote', 'Previous-season final regular-season ranks not available; position adjustment is zero.'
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
where c.league_id = 'USLSL'
  and not exists (
    select 1 from public.price_ticks t
    where t.club_id = c.id and t.source = 'seed'
  );

select public.recompute_anchors();
