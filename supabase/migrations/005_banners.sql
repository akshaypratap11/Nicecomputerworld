-- 005_banners.sql
-- Admin-controlled home page banners table, RLS policies, grants,
-- and public "banners" storage bucket with owner-only write access.
-- Run this in Supabase Dashboard -> SQL Editor AFTER 001_init.sql and 004_profile_disabled.sql.

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  title text not null,
  link text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.banners enable row level security;

create policy "read active banners" on public.banners
  for select using (is_active or public.is_owner());

create policy "owner manages banners" on public.banners
  for all using (public.is_owner())
  with check (public.is_owner());

grant select on public.banners to anon;
grant select, insert, update, delete on public.banners to authenticated;
grant all on public.banners to service_role;

insert into storage.buckets (id, name, public)
values ('banners', 'banners', true)
on conflict (id) do nothing;

create policy "owner manages banner files" on storage.objects
  for all to authenticated
  using (bucket_id = 'banners' and public.is_owner())
  with check (bucket_id = 'banners' and public.is_owner());
