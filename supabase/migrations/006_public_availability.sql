-- Public availability without exposing exact stock or private lead counts.
-- Run after 001_init.sql, 002_hold.sql, and 004_profile_disabled.sql.

-- Do not allow the anonymous API role to query exact stock quantities.
revoke select on public.laptop_stock from public, anon;
grant select on public.laptop_stock to authenticated;

-- Public photo reads must not reveal uploads belonging to unpublished laptops.
drop policy if exists "read photos" on public.laptop_photos;
drop policy if exists "read published photos" on public.laptop_photos;
create policy "read published photos" on public.laptop_photos
  for select using (
    exists (
      select 1
      from public.laptops as l
      where l.id = laptop_id
        and (l.is_published = true or public.is_staff())
    )
  );

-- Replace the former anonymous stock-row policy with a boolean-only RPC.
drop policy if exists "read stock" on public.laptop_stock;

create or replace function public.get_public_laptop_availability(
  p_laptop_ids uuid[] default null
)
returns table (
  laptop_id uuid,
  branch_id uuid,
  is_available boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    l.id as laptop_id,
    b.id as branch_id,
    coalesce(s.quantity, 0) > count(h.id) as is_available
  from public.laptops as l
  left join public.branches as b
    on b.name not ilike '[SAMPLE]%'
    and b.address not ilike '[Sample Address]%'
  left join public.laptop_stock as s
    on s.laptop_id = l.id
    and s.branch_id = b.id
  left join public.leads as h
    on h.laptop_id = l.id
    and h.branch_id = b.id
    and h.type = 'hold'
    and h.status in ('new', 'contacted', 'visit')
    and h.hold_expires_at > now()
  where l.is_published = true
    and l.model not ilike '[SAMPLE]%'
    and (p_laptop_ids is null or l.id = any(p_laptop_ids))
  group by l.id, b.id, s.quantity;
$$;

revoke all on function public.get_public_laptop_availability(uuid[])
  from public, anon, authenticated;
grant execute on function public.get_public_laptop_availability(uuid[])
  to anon, authenticated;
