-- PULIS — Initial PostgreSQL / Supabase schema (001_schema.sql)
-- Covers all live client stores plus admin attendance and account management.
-- Paste into Supabase SQL Editor and run once on a fresh project.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Organization & Accounts
-- ---------------------------------------------------------------------------

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,
  is_office boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  start_hour smallint not null check (start_hour between 0 and 23),
  end_hour smallint not null check (end_hour between 0 and 23),
  color text not null default '#2563eb'
);

create table if not exists public.personnel (
  id uuid primary key default gen_random_uuid(),
  badge_no text not null unique,
  rank text not null,
  first_name text not null,
  last_name text not null,
  unit text not null default '',
  department_id uuid not null references public.departments(id),
  batch_id uuid references public.batches(id),
  contact text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Linked 1:1 to Supabase Auth (auth.users). Passwords stay in auth.users.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  rank text not null default '',
  first_name text not null,
  last_name text not null,
  email text not null unique,
  mobile text not null default '',
  department_id uuid not null references public.departments(id),
  personnel_id uuid references public.personnel(id),
  role text not null check (
    role in (
      'admin', 'pcr', 'logistics', 'police_clearance', 'toc',
      'inves', 'hrau', 'wcpd', 'operations', 'chief', 'sysadmin'
    )
  ),
  is_active boolean not null default true,
  must_reset boolean not null default false,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_status (
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  date date not null,
  status text not null check (status in ('on_duty', 'absent', 'awol', 'on_leave', 'off_duty')),
  note text not null default '',
  updated_by uuid references public.profiles(id),
  marked_at timestamptz not null default now(),
  primary key (personnel_id, date)
);

-- ---------------------------------------------------------------------------
-- 2. Documents, Requests, History & Routing
-- ---------------------------------------------------------------------------

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  type text not null check (
    type in ('memorandum', 'directive', 'special_order', 'personnel_record', 'report', 'issue_document')
  ),
  title text not null,
  ref_no text not null default '',
  doc_date date not null default current_date,
  department_id uuid not null references public.departments(id),
  personnel_id uuid references public.personnel(id),
  status text not null default 'in_review' check (
    status in (
      'in_review', 'validating', 'approved', 'declined', 'released',
      'on_route', 'returned', 'ready', 'printed'
    )
  ),
  decline_reason text not null default '',
  notes text not null default '',
  file_path text not null default '',
  original_file_path text,
  file_name text not null default '',
  mime text not null default '',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  uploaded_by uuid references public.profiles(id),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(ref_no, '') || ' ' || coalesce(notes, ''))
  ) stored
);

create index if not exists idx_documents_department on public.documents(department_id);
create index if not exists idx_documents_status on public.documents(status);
create index if not exists idx_documents_search on public.documents using gin(search);

create table if not exists public.document_requests (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id),
  requester_name text not null,
  item_requested text not null,
  purpose text not null default '',
  due_date date,
  is_urgent boolean not null default false,
  status text not null default 'pending' check (
    status in ('pending', 'in_progress', 'released', 'declined')
  ),
  decline_reason text not null default '',
  released_document_id uuid references public.documents(id),
  released_physically boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_document_requests_department on public.document_requests(department_id);
create index if not exists idx_document_requests_status on public.document_requests(status);

create table if not exists public.record_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('document', 'document_request')),
  entity_id uuid not null,
  action text not null,
  actor_id uuid references public.profiles(id),
  actor_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_record_history_entity on public.record_history(entity_type, entity_id);

create table if not exists public.document_routes (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null unique references public.documents(id) on delete cascade,
  round integer not null default 1 check (round >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_route_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.document_routes(id) on delete cascade,
  position smallint not null check (position >= 1),
  department_id uuid not null references public.departments(id),
  state text not null default 'waiting' check (state in ('waiting', 'current', 'approved', 'returned')),
  acted_by uuid references public.profiles(id),
  acted_at timestamptz,
  note text not null default '',
  unique (route_id, position)
);

create index if not exists idx_route_stops_department on public.document_route_stops(department_id);

-- ---------------------------------------------------------------------------
-- 3. Department Messaging
-- ---------------------------------------------------------------------------

create table if not exists public.message_threads (
  id uuid primary key default gen_random_uuid(),
  dept_a_id uuid not null references public.departments(id),
  dept_b_id uuid not null references public.departments(id),
  created_at timestamptz not null default now(),
  -- Always store the smaller UUID in dept_a_id so each pair has at most one thread.
  check (dept_a_id < dept_b_id),
  unique (dept_a_id, dept_b_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.message_threads(id) on delete cascade,
  sender_dept_id uuid not null references public.departments(id),
  sender_user_id uuid references public.profiles(id),
  body text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_thread on public.messages(thread_id, created_at);

create table if not exists public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  kind text not null check (kind in ('document', 'file')),
  document_id uuid references public.documents(id),
  file_path text,
  file_name text,
  mime text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0)
);

create table if not exists public.thread_reads (
  thread_id uuid not null references public.message_threads(id) on delete cascade,
  department_id uuid not null references public.departments(id),
  last_read_at timestamptz not null default now(),
  primary key (thread_id, department_id)
);

-- ---------------------------------------------------------------------------
-- 4. Station Announcements
-- ---------------------------------------------------------------------------

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  priority text not null default 'normal' check (priority in ('normal', 'urgent')),
  audience_all boolean not null default true,
  posted_by uuid references public.profiles(id),
  posted_at timestamptz not null default now()
);

create table if not exists public.announcement_audiences (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  department_id uuid not null references public.departments(id),
  primary key (announcement_id, department_id)
);

create table if not exists public.announcement_reads (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  department_id uuid not null references public.departments(id),
  read_by uuid references public.profiles(id),
  read_at timestamptz not null default now(),
  primary key (announcement_id, department_id)
);

-- ---------------------------------------------------------------------------
-- 5. Operations & PCR Reports, Personnel Issues, Audit Log
-- ---------------------------------------------------------------------------

create table if not exists public.ops_sectors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table if not exists public.ops_interventions (
  id uuid primary key default gen_random_uuid(),
  start_at timestamptz not null,
  end_at timestamptz,
  sector_id uuid not null references public.ops_sectors(id),
  sub_sector text not null default '',
  activity text not null,
  location text not null default '',
  commander text not null default '',
  team_leader text not null default '',
  duty_group text not null default '',
  patrollers text[] not null default '{}',
  mobile text not null default '',
  remarks text not null default '',
  information text not null default '',
  logged_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_ops_interventions_start on public.ops_interventions(start_at desc);

create table if not exists public.pcr_reports (
  id uuid primary key default gen_random_uuid(),
  report_date date not null,
  prepared_by text not null,
  noted_by text not null default '',
  submitted_by uuid references public.profiles(id),
  submitted_at timestamptz not null default now()
);

create table if not exists public.pcr_report_activities (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.pcr_reports(id) on delete cascade,
  position smallint not null check (position >= 1),
  activity_time text not null default '',
  type text not null,
  topic text not null default '',
  venue text not null default '',
  participants text not null default '',
  personnel text[] not null default '{}',
  details text not null default '',
  unique (report_id, position)
);

create table if not exists public.personnel_issues (
  id uuid primary key default gen_random_uuid(),
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  type text not null check (type in ('awol', 'leave', 'incident', 'violation', 'other')),
  title text not null,
  document_id uuid references public.documents(id),
  status text not null default 'open' check (status in ('open', 'resolved')),
  filed_by uuid references public.profiles(id),
  filed_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  action text not null,
  entity text not null,
  entity_id uuid,
  detail jsonb not null default '{}'::jsonb,
  ip text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_log_created on public.audit_log(created_at desc);
create index if not exists idx_audit_log_user on public.audit_log(user_id);

-- ---------------------------------------------------------------------------
-- 6. Auto-update updated_at triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_documents_updated_at on public.documents;
create trigger trg_documents_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

drop trigger if exists trg_document_requests_updated_at on public.document_requests;
create trigger trg_document_requests_updated_at
  before update on public.document_requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_document_routes_updated_at on public.document_routes;
create trigger trg_document_routes_updated_at
  before update on public.document_routes
  for each row execute function public.set_updated_at();
