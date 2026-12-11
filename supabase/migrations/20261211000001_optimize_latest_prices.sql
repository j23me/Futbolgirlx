create or replace view public.latest_prices
with (security_invoker = on) as
select c.id as club_id, latest.price, latest.created_at
from public.clubs c
cross join lateral (
  select t.price, t.created_at
  from public.price_ticks t
  where t.club_id = c.id
  order by t.created_at desc, t.id desc
  limit 1
) latest;
