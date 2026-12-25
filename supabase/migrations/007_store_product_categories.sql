-- Add desktop PC, LED TV, and monitor categories using the existing product,
-- photo, stock, and lead IDs. Existing rows remain laptops by default.
-- Run after migrations 001 through 006.

alter table public.laptops
  add column if not exists product_category text not null default 'laptop',
  add column if not exists extra_specs jsonb not null default '{}'::jsonb;

alter table public.laptops
  drop constraint if exists laptops_product_category_check;

alter table public.laptops
  add constraint laptops_product_category_check
  check (product_category in ('laptop', 'desktop_pc', 'led_tv', 'monitor'));

alter table public.laptops
  drop constraint if exists laptops_extra_specs_object_check;

alter table public.laptops
  add constraint laptops_extra_specs_object_check
  check (jsonb_typeof(extra_specs) = 'object');

create index if not exists laptops_category_published_created_idx
  on public.laptops (product_category, is_published, created_at desc);
