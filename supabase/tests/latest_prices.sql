-- Verify latest_prices returns the same latest tick per club and remains public-read.
begin;

do $$
declare
  v_mismatches integer;
begin
  with expected as (
    select distinct on (club_id) club_id, price, created_at
    from public.price_ticks
    order by club_id, created_at desc, id desc
  ),
  actual as (
    select club_id, price, created_at
    from public.latest_prices
  )
  select count(*) into v_mismatches
  from expected e
  full join actual a using (club_id)
  where e.club_id is null
     or a.club_id is null
     or e.price is distinct from a.price
     or e.created_at is distinct from a.created_at;

  if v_mismatches <> 0 then
    raise exception 'FAIL: latest_prices differs from the newest tick for % club(s)', v_mismatches;
  end if;
end $$;

set local role anon;
do $$
begin
  perform count(*) from public.latest_prices;
end $$;

rollback;
