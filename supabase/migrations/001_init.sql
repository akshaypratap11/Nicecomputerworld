-- 001_init.sql
-- Initial schema, RLS policies, grants, and storage bucket for the laptop store.
-- Run this once in the Supabase Dashboard -> SQL Editor.

create type user_role as enum ('owner','staff');
create type lead_type as enum ('enquiry','hold','visit','exchange','bulk','service','stock_alert');
create type lead_status as enum ('new','contacted','visit','bought','closed');

create table branches (
  id uuid primary key default gen_random_uuid(),
  name text not null, address text not null, phone text,
  map_url text, timings text
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, role user_role not null default 'staff'
);

create table laptops (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  brand text not null, model text not null,
  processor text, ram_gb int, storage_gb int, storage_type text,
  screen_inch numeric(4,1), graphics text, os text,
  battery text, weight_kg numeric(4,2), color text,
  warranty text, description text,
  use_tags text[] not null default '{}',
  is_coming_soon boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table laptop_photos (
  id uuid primary key default gen_random_uuid(),
  laptop_id uuid not null references laptops(id) on delete cascade,
  path text not null, is_main boolean not null default false,
  sort_order int not null default 0
);

create table laptop_stock (
  laptop_id uuid references laptops(id) on delete cascade,
  branch_id uuid references branches(id) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  primary key (laptop_id, branch_id)
);

create table laptop_units (
  id uuid primary key default gen_random_uuid(),
  laptop_id uuid not null references laptops(id) on delete cascade,
  branch_id uuid references branches(id),
  serial_no text unique not null,
  sold_at timestamptz, warranty_until date
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  type lead_type not null, status lead_status not null default 'new',
  name text not null, phone text not null,
  laptop_id uuid references laptops(id) on delete set null,
  branch_id uuid references branches(id),
  budget text, message text,
  details jsonb not null default '{}',
  visit_at timestamptz, hold_expires_at timestamptz,
  follow_up_on date, staff_note text,
  created_at timestamptz not null default now()
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  laptop_id uuid references laptops(id) on delete cascade,
  name text not null, rating int not null check (rating between 1 and 5),
  body text, is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create function is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

create function is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'owner');
$$;

alter table branches enable row level security;
alter table profiles enable row level security;
alter table laptops enable row level security;
alter table laptop_photos enable row level security;
alter table laptop_stock enable row level security;
alter table laptop_units enable row level security;
alter table leads enable row level security;
alter table reviews enable row level security;

create policy "read branches" on branches for select using (true);
create policy "owner branches" on branches for all using (is_owner());
create policy "read own profile" on profiles for select using (id = auth.uid());
create policy "owner profiles" on profiles for all using (is_owner());
create policy "read laptops" on laptops for select using (is_published or is_staff());
create policy "owner laptops" on laptops for all using (is_owner());
create policy "read photos" on laptop_photos for select
  using (exists (select 1 from laptops l where l.id = laptop_id));
create policy "owner photos" on laptop_photos for all using (is_owner());
create policy "read stock" on laptop_stock for select
  using (exists (select 1 from laptops l where l.id = laptop_id));
create policy "staff stock" on laptop_stock for all using (is_staff());
create policy "staff units" on laptop_units for all using (is_staff());
create policy "staff read leads" on leads for select using (is_staff());
create policy "staff update leads" on leads for update using (is_staff());
create policy "owner leads" on leads for all using (is_owner());
create policy "read reviews" on reviews for select using (is_approved or is_staff());
create policy "owner reviews" on reviews for all using (is_owner());

grant select on branches, laptops, laptop_photos, laptop_stock, reviews to anon;
grant select, insert, update, delete on branches, profiles, laptops,
  laptop_photos, laptop_stock, laptop_units, leads, reviews to authenticated;
grant all on branches, profiles, laptops, laptop_photos, laptop_stock,
  laptop_units, leads, reviews to service_role;

insert into storage.buckets (id, name, public)
values ('laptop-photos', 'laptop-photos', true);

create policy "owner manages laptop photos" on storage.objects for all
  to authenticated
  using (bucket_id = 'laptop-photos' and public.is_owner())
  with check (bucket_id = 'laptop-photos' and public.is_owner());
