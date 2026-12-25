-- 002_hold.sql
-- Atomic 24-hour in-store hold function using an advisory transaction lock.
-- Run this in Supabase Dashboard -> SQL Editor AFTER 001_init.sql.
-- Note: Fixed `returns id into new_id` -> `returning id into new_id` for valid PostgreSQL syntax.

create function create_hold(p_name text, p_phone text,
  p_laptop uuid, p_branch uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare qty int; held int; new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext(p_laptop::text || p_branch::text));
  select quantity into qty from public.laptop_stock
    where laptop_id = p_laptop and branch_id = p_branch;
  select count(*) into held from public.leads
    where type = 'hold' and laptop_id = p_laptop and branch_id = p_branch
      and status in ('new','contacted','visit') and hold_expires_at > now();
  if coalesce(qty, 0) <= held then
    raise exception 'NOT_AVAILABLE';
  end if;
  if exists (select 1 from public.leads where type = 'hold'
      and laptop_id = p_laptop and phone = p_phone
      and status in ('new','contacted','visit') and hold_expires_at > now()) then
    raise exception 'ALREADY_HELD';
  end if;
  insert into public.leads (type, name, phone, laptop_id, branch_id,
    hold_expires_at)
  values ('hold', p_name, p_phone, p_laptop, p_branch,
    now() + interval '24 hours')
  returning id into new_id;
  return new_id;
end; $$;

revoke execute on function create_hold(text,text,uuid,uuid)
  from public, anon, authenticated;
grant execute on function create_hold(text,text,uuid,uuid) to service_role;
