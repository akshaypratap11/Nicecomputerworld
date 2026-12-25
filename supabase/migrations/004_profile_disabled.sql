-- 004_profile_disabled.sql
-- Adds is_disabled flag to profiles so owners can disable staff accounts
-- without deleting audit history, and ensures disabled accounts cannot
-- satisfy is_staff() or is_owner() RLS checks.
-- Run this in Supabase Dashboard -> SQL Editor AFTER 001_init.sql.

alter table public.profiles
  add column if not exists is_disabled boolean not null default false;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_disabled = false
  );
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner' and is_disabled = false
  );
$$;
