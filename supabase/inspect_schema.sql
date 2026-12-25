-- Read-only schema audit for the NCworld Supabase project.
-- Run in Supabase Dashboard -> SQL Editor. This does not read customer rows
-- and does not modify schema, policies, storage, or data.

-- 1) Existing application tables and their columns/types/defaults/nullability.
select
  table_name,
  ordinal_position,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'branches', 'profiles', 'laptops', 'laptop_photos', 'laptop_stock',
    'laptop_units', 'leads', 'reviews', 'banners'
  )
order by table_name, ordinal_position;

-- 2) Primary and foreign key definitions.
select
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name as referenced_table,
  ccu.column_name as referenced_column
from information_schema.table_constraints as tc
left join information_schema.key_column_usage as kcu
  on tc.constraint_schema = kcu.constraint_schema
  and tc.constraint_name = kcu.constraint_name
left join information_schema.constraint_column_usage as ccu
  on tc.constraint_schema = ccu.constraint_schema
  and tc.constraint_name = ccu.constraint_name
where tc.constraint_schema = 'public'
  and tc.table_name in (
    'branches', 'profiles', 'laptops', 'laptop_photos', 'laptop_stock',
    'laptop_units', 'leads', 'reviews', 'banners'
  )
  and tc.constraint_type in ('PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE')
order by tc.table_name, tc.constraint_type, tc.constraint_name;

-- 3) RLS enabled state and policies on application tables.
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  p.policyname,
  p.permissive,
  p.roles,
  p.cmd,
  p.qual,
  p.with_check
from pg_class as c
join pg_namespace as n on n.oid = c.relnamespace
left join pg_policies as p
  on p.schemaname = n.nspname and p.tablename = c.relname
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in (
    'branches', 'profiles', 'laptops', 'laptop_photos', 'laptop_stock',
    'laptop_units', 'leads', 'reviews', 'banners'
  )
order by c.relname, p.policyname;

-- 4) Application enum values.
select
  t.typname as enum_name,
  e.enumsortorder,
  e.enumlabel as enum_value
from pg_type as t
join pg_enum as e on e.enumtypid = t.oid
join pg_namespace as n on n.oid = t.typnamespace
where n.nspname = 'public'
  and t.typname in ('user_role', 'lead_type', 'lead_status')
order by t.typname, e.enumsortorder;

-- 5) Application RPCs and storage buckets.
select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as arguments,
  pg_get_function_result(p.oid) as result_type
from pg_proc as p
join pg_namespace as n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('is_staff', 'is_owner', 'create_hold', 'mark_unit_sold')
order by p.proname;

select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('laptop-photos', 'banners')
order by id;
