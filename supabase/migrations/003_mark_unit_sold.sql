-- 003_mark_unit_sold.sql
-- Atomically marks a serial unit as sold and decrements branch stock by 1
-- in a single database transaction (never allowing quantity below 0).
-- Run this in Supabase Dashboard -> SQL Editor AFTER 001_init.sql.

create or replace function public.mark_unit_sold(p_unit_id uuid)
returns table (
  unit_id uuid,
  laptop_id uuid,
  branch_id uuid,
  sold_at timestamptz,
  new_quantity int
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_unit public.laptop_units%rowtype;
  v_qty int;
begin
  -- Enforce role check inside the function as defense in depth.
  if auth.role() <> 'service_role' and not public.is_staff() then
    raise exception 'FORBIDDEN';
  end if;

  select * into v_unit
  from public.laptop_units
  where id = p_unit_id
  for update;

  if not found then
    raise exception 'UNIT_NOT_FOUND';
  end if;

  if v_unit.sold_at is not null then
    raise exception 'ALREADY_SOLD';
  end if;

  if v_unit.branch_id is null then
    raise exception 'BRANCH_REQUIRED';
  end if;

  perform pg_advisory_xact_lock(
    hashtext(v_unit.laptop_id::text || v_unit.branch_id::text)
  );

  select quantity into v_qty
  from public.laptop_stock
  where public.laptop_stock.laptop_id = v_unit.laptop_id
    and public.laptop_stock.branch_id = v_unit.branch_id
  for update;

  if not found or coalesce(v_qty, 0) <= 0 then
    raise exception 'OUT_OF_STOCK';
  end if;

  update public.laptop_units
  set sold_at = now()
  where id = p_unit_id
  returning public.laptop_units.sold_at into v_unit.sold_at;

  update public.laptop_stock
  set quantity = greatest(0, quantity - 1)
  where public.laptop_stock.laptop_id = v_unit.laptop_id
    and public.laptop_stock.branch_id = v_unit.branch_id
  returning quantity into v_qty;

  return query
  select v_unit.id, v_unit.laptop_id, v_unit.branch_id, v_unit.sold_at, v_qty;
end;
$$;

revoke execute on function public.mark_unit_sold(uuid) from public, anon;
grant execute on function public.mark_unit_sold(uuid) to authenticated, service_role;
