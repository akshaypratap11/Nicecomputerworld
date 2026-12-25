-- ============================================================================
-- SAMPLE DATA ONLY — DO NOT USE AS REAL INVENTORY
-- Run in Supabase Dashboard -> SQL Editor AFTER running 001_init.sql.
-- Inserts 1 sample branch, 6 sample laptops, and matching sample stock rows.
-- No prices are stored anywhere per business rules.
-- ============================================================================

-- 1. Sample branch
insert into public.branches (id, name, address, phone, map_url, timings)
values (
  '11111111-1111-4111-8111-111111111101',
  '[SAMPLE] Main Showroom',
  '[Sample Address: Shop No. 1, Example Complex, City - 000000]',
  '+91 00000 00000',
  'https://maps.google.com/?q=India',
  'Mon–Sat: 10:30 AM – 8:30 PM | Sun: 11:00 AM – 6:00 PM'
)
on conflict (id) do nothing;

-- 2. Six sample laptops (clearly marked as sample data)
insert into public.laptops (
  id, slug, brand, model, processor, ram_gb, storage_gb, storage_type,
  screen_inch, graphics, os, battery, weight_kg, color, warranty,
  description, use_tags, is_coming_soon, is_published
)
values
  (
    '22222222-2222-4222-8222-222222222201',
    'sample-lenovo-thinkpad-e14-gen6',
    'Lenovo',
    '[SAMPLE] ThinkPad E14 Gen 6',
    'Intel Core Ultra 5 125U',
    16,
    512,
    'NVMe SSD',
    14.0,
    'Intel Graphics',
    'Windows 11 Pro',
    '57 Wh',
    1.44,
    'Graphite Black',
    '1 Year Onsite (Sample)',
    'SAMPLE DATA: Everyday office and coding laptop placeholder record.',
    array['office', 'coding', 'student'],
    false,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'sample-hp-pavilion-15-oled',
    'HP',
    '[SAMPLE] Pavilion 15',
    'AMD Ryzen 5 7530U',
    16,
    512,
    'NVMe SSD',
    15.6,
    'AMD Radeon Graphics',
    'Windows 11 Home',
    '41 Wh',
    1.75,
    'Natural Silver',
    '1 Year Carry-in (Sample)',
    'SAMPLE DATA: General home, study, and browser multitasking placeholder record.',
    array['student', 'home', 'office'],
    false,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'sample-dell-inspiron-14-5440',
    'Dell',
    '[SAMPLE] Inspiron 14 5440',
    'Intel Core 5 120U',
    16,
    512,
    'NVMe SSD',
    14.0,
    'Intel Graphics',
    'Windows 11 Home',
    '54 Wh',
    1.56,
    'Ice Blue',
    '1 Year Onsite (Sample)',
    'SAMPLE DATA: Compact college and travel notebook placeholder record.',
    array['student', 'travel', 'office'],
    false,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    'sample-apple-macbook-air-13-m3',
    'Apple',
    '[SAMPLE] MacBook Air 13 (M3)',
    'Apple M3 8-Core',
    16,
    512,
    'SSD',
    13.6,
    'Apple 10-Core GPU',
    'macOS',
    '52.6 Wh',
    1.24,
    'Midnight',
    '1 Year Limited (Sample)',
    'SAMPLE DATA: Lightweight ultrabook placeholder for design and development.',
    array['coding', 'design', 'travel'],
    false,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    'sample-asus-rog-zephyrus-g14',
    'ASUS',
    '[SAMPLE] ROG Zephyrus G14',
    'AMD Ryzen 9 8945HS',
    16,
    1024,
    'NVMe SSD',
    14.0,
    'NVIDIA GeForce RTX 4060',
    'Windows 11 Home',
    '73 Wh',
    1.50,
    'Eclipse Gray',
    '1 Year Onsite (Sample)',
    'SAMPLE DATA: Performance laptop placeholder for gaming and video editing.',
    array['gaming', 'editing', 'coding'],
    false,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    'sample-acer-swift-go-14-upcoming',
    'Acer',
    '[SAMPLE] Swift Go 14 (Upcoming)',
    'Intel Core Ultra 7 155H',
    16,
    1024,
    'NVMe SSD',
    14.0,
    'Intel Arc Graphics',
    'Windows 11 Home',
    '65 Wh',
    1.32,
    'Pure Silver',
    '1 Year Carry-in (Sample)',
    'SAMPLE DATA: Coming-soon model placeholder for stock alert testing.',
    array['office', 'travel', 'student'],
    true,
    true
  )
on conflict (slug) do nothing;

-- 3. Sample stock rows linked to the sample branch
insert into public.laptop_stock (laptop_id, branch_id, quantity)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 4),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 3),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 2),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111101', 1),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111101', 2),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111101', 0)
on conflict (laptop_id, branch_id) do nothing;


