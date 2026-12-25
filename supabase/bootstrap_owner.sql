-- Create/restore the initial NCworld owner profile after creating this
-- account in Supabase Dashboard -> Authentication -> Users.
-- Run in Dashboard -> SQL Editor. Safe to re-run for the configured owner.
-- This does not create an Auth user or store any password.

insert into public.profiles (id, full_name, role, is_disabled)
select id, 'NCworld Owner', 'owner'::public.user_role, false
from auth.users
where lower(email) = lower('aliasif88667@gmail.com')
on conflict (id) do update
set role = excluded.role,
    is_disabled = false,
    full_name = coalesce(public.profiles.full_name, excluded.full_name);

-- Confirm that exactly one configured owner profile exists:
select count(*) as owner_profile_count
from public.profiles as p
join auth.users as u on u.id = p.id
where lower(u.email) = lower('aliasif88667@gmail.com')
  and p.role = 'owner'::public.user_role
  and p.is_disabled = false;
## Error Type
Build Error

## Error Message
Unexpected token `.`. Expected identifier, string literal, numeric literal or [ for the computed key

## Build Output
./lib/data/catalog.ts:161:3
Error: Unexpected token `.`. Expected identifier, string literal, numeric literal or [ for the computed key
  159 |     if (facetError) {
  160 |       return {
> 161 |   .eq("product_category", "laptop")
      |   ^
  162 |         laptops: [],
  163 |         totalCount: 0,
  164 |         totalPages: 0,

Parsing ecmascript source code failed

Import trace:
  Server Component:
    ./lib/data/catalog.ts
    ./app/(site)/laptops/page.tsx

Next.js version: 16.5.3 (Turbopack)
