-- PULIS — Initial mock seed data (seed.sql)
-- Mock/demo data only — never put real personnel names, badge numbers, or case details here.
-- Safe to re-run (uses ON CONFLICT DO NOTHING).

-- 9 official station departments + Office of the Chief
insert into public.departments (name, code, is_office)
values
  ('Admin Dept', 'admin', false),
  ('PCR Dept', 'pcr', false),
  ('Logistics Dept', 'logistics', false),
  ('Police Clearance Dept', 'police_clearance', false),
  ('TOC Dept', 'toc', false),
  ('Inves Dept', 'inves', false),
  ('HRAU Dept', 'hrau', false),
  ('WCPD Dept', 'wcpd', false),
  ('Operations Dept', 'operations', false),
  ('Office of the Chief', 'chief', true)
on conflict (code) do nothing;

-- Duty shift batches (Charlie wraps overnight: 22:00 -> 06:00)
insert into public.batches (code, name, start_hour, end_hour, color)
values
  ('alpha', 'Alpha Shift', 6, 14, '#2563eb'),
  ('bravo', 'Bravo Shift', 14, 22, '#0891b2'),
  ('charlie', 'Charlie Shift', 22, 6, '#4f46e5')
on conflict (code) do nothing;

-- Operations sectors (placeholder demo sectors)
insert into public.ops_sectors (name)
values
  ('Sector 1 - Poblacion'),
  ('Sector 2 - Muzon'),
  ('Sector 3 - Tungkong Mangga'),
  ('Sector 4 - Sapang Palay')
on conflict (name) do nothing;

-- Sample mock personnel (made-up names and badge numbers for demo testing)
insert into public.personnel (badge_no, rank, first_name, last_name, unit, department_id, batch_id, contact)
select
  v.badge_no,
  v.rank,
  v.first_name,
  v.last_name,
  v.unit,
  d.id,
  b.id,
  v.contact
from (
  values
    ('MOCK-001', 'PSSg', 'Admin', 'Staff', 'Admin Unit', 'admin', 'alpha', '09171234501'),
    ('MOCK-002', 'PMSg', 'Ops', 'Staff', 'Patrol Unit', 'operations', 'alpha', '09171234502'),
    ('MOCK-003', 'PCpl', 'PCR', 'Staff', 'Community Relations', 'pcr', 'alpha', '09171234503'),
    ('MOCK-004', 'PSMS', 'Carlo', 'Lim', 'Supply Unit', 'logistics', 'bravo', '09171234505'),
    ('MOCK-005', 'NUP', 'Joy', 'Rivera', 'Clearance Desk', 'police_clearance', 'alpha', '09171234506'),
    ('MOCK-006', 'Pat', 'Mark', 'Flores', 'Operations Center', 'toc', 'charlie', '09171234507'),
    ('MOCK-007', 'PSSg', 'Juan', 'Reyes', 'Investigation Unit', 'inves', 'bravo', '09171234508'),
    ('MOCK-008', 'PEMS', 'Ana', 'Aquino', 'Human Rights Desk', 'hrau', 'alpha', '09171234509'),
    ('MOCK-009', 'PCpl', 'Grace', 'Torres', 'WCPD Desk', 'wcpd', 'bravo', '09171234510')
) as v(badge_no, rank, first_name, last_name, unit, dept_code, batch_code, contact)
join public.departments d on d.code = v.dept_code
join public.batches b on b.code = v.batch_code
on conflict (badge_no) do nothing;

-- Note: Login accounts live in Supabase Auth (auth.users) and link to public.profiles(id).
-- Create initial demo users in Authentication -> Users (e.g. admin.staff@pulis.local),
-- then insert their matching row into public.profiles.
