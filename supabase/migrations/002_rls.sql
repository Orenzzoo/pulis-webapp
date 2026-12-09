-- PULIS — Row-Level Security policies (002_rls.sql)
-- Turns RLS ON for every public table and scopes access by active user role & department.
-- Run after 001_schema.sql in Supabase SQL Editor.
-- Note: 004_harden_functions.sql later moves the helper functions below into the `private` schema.

-- ---------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER avoids recursive RLS reads on profiles)
-- ---------------------------------------------------------------------------

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
    and is_active = true
$$;

create or replace function public.current_user_department_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select department_id
  from public.profiles
  where id = auth.uid()
    and is_active = true
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_active = true
  )
$$;

-- SECURITY DEFINER helpers break circular RLS checks between documents and document_routes.
create or replace function public.document_department_id(p_document_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select department_id
  from public.documents
  where id = p_document_id
$$;

create or replace function public.is_dept_on_document_route(p_document_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.document_routes r
    join public.document_route_stops s on s.route_id = r.id
    where r.document_id = p_document_id
      and s.department_id = public.current_user_department_id()
  )
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS on every table (default-deny until a policy matches)
-- ---------------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.batches enable row level security;
alter table public.personnel enable row level security;
alter table public.profiles enable row level security;
alter table public.daily_status enable row level security;
alter table public.documents enable row level security;
alter table public.document_requests enable row level security;
alter table public.record_history enable row level security;
alter table public.document_routes enable row level security;
alter table public.document_route_stops enable row level security;
alter table public.message_threads enable row level security;
alter table public.messages enable row level security;
alter table public.message_attachments enable row level security;
alter table public.thread_reads enable row level security;
alter table public.announcements enable row level security;
alter table public.announcement_audiences enable row level security;
alter table public.announcement_reads enable row level security;
alter table public.ops_sectors enable row level security;
alter table public.ops_interventions enable row level security;
alter table public.pcr_reports enable row level security;
alter table public.pcr_report_activities enable row level security;
alter table public.personnel_issues enable row level security;
alter table public.audit_log enable row level security;

-- ---------------------------------------------------------------------------
-- 1. Reference tables (departments, batches, ops_sectors)
-- ---------------------------------------------------------------------------

create policy "departments_read_active" on public.departments
  for select using (public.is_active_user());

create policy "departments_write_admin" on public.departments
  for all using (public.current_user_role() in ('admin', 'sysadmin'))
  with check (public.current_user_role() in ('admin', 'sysadmin'));

create policy "batches_read_active" on public.batches
  for select using (public.is_active_user());

create policy "batches_write_admin" on public.batches
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "ops_sectors_read_active" on public.ops_sectors
  for select using (public.is_active_user());

create policy "ops_sectors_write_ops_admin" on public.ops_sectors
  for all using (public.current_user_role() in ('operations', 'admin'))
  with check (public.current_user_role() in ('operations', 'admin'));

-- ---------------------------------------------------------------------------
-- 2. Profiles & Personnel & Daily Attendance
-- ---------------------------------------------------------------------------

-- Active users can read profile display metadata (no passwords live here).
create policy "profiles_read_active" on public.profiles
  for select using (public.is_active_user());

-- Admin and sysadmin manage accounts; regular users cannot escalate their own role.
create policy "profiles_manage_admin" on public.profiles
  for all using (public.current_user_role() in ('admin', 'sysadmin'))
  with check (public.current_user_role() in ('admin', 'sysadmin'));

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid() and public.is_active_user())
  with check (
    id = auth.uid()
    and role = public.current_user_role()
    and department_id = public.current_user_department_id()
    and is_active = true
  );

create policy "personnel_read_admin_chief" on public.personnel
  for select using (public.current_user_role() in ('admin', 'chief'));

create policy "personnel_write_admin" on public.personnel
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "daily_status_read_admin_chief" on public.daily_status
  for select using (public.current_user_role() in ('admin', 'chief'));

create policy "daily_status_write_admin" on public.daily_status
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "personnel_issues_read_admin_chief" on public.personnel_issues
  for select using (public.current_user_role() in ('admin', 'chief'));

create policy "personnel_issues_write_admin" on public.personnel_issues
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- 3. Documents, Requests, History & Routing
-- Note: sysadmin is excluded from operational files per team ruling #1.
-- ---------------------------------------------------------------------------

create policy "documents_read_scoped" on public.documents
  for select using (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and (
        department_id = public.current_user_department_id()
        or public.is_dept_on_document_route(documents.id)
        or exists (
          select 1
          from public.document_requests req
          where req.released_document_id = documents.id
            and req.department_id = public.current_user_department_id()
        )
      )
    )
  );

create policy "documents_insert_scoped" on public.documents
  for insert with check (
    public.current_user_role() = 'admin'
    or (
      public.is_active_user()
      and public.current_user_role() not in ('sysadmin', 'chief')
      and department_id = public.current_user_department_id()
    )
  );

create policy "documents_update_scoped" on public.documents
  for update using (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and department_id = public.current_user_department_id()
    )
  )
  with check (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and department_id = public.current_user_department_id()
    )
  );

create policy "document_requests_read_scoped" on public.document_requests
  for select using (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and department_id = public.current_user_department_id()
    )
  );

create policy "document_requests_insert_scoped" on public.document_requests
  for insert with check (
    public.current_user_role() = 'admin'
    or (
      public.is_active_user()
      and public.current_user_role() not in ('sysadmin', 'chief')
      and department_id = public.current_user_department_id()
    )
  );

create policy "document_requests_update_admin" on public.document_requests
  for update using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "record_history_read_scoped" on public.record_history
  for select using (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and (
        (entity_type = 'document' and exists (
          select 1 from public.documents d where d.id = record_history.entity_id
        ))
        or (entity_type = 'document_request' and exists (
          select 1 from public.document_requests r where r.id = record_history.entity_id
        ))
      )
    )
  );

create policy "record_history_insert_active" on public.record_history
  for insert with check (
    public.is_active_user()
    and public.current_user_role() <> 'sysadmin'
  );

create policy "document_routes_read_scoped" on public.document_routes
  for select using (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and (
        public.document_department_id(document_routes.document_id) = public.current_user_department_id()
        or public.is_dept_on_document_route(document_routes.document_id)
      )
    )
  );

create policy "document_routes_write_scoped" on public.document_routes
  for all using (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and public.document_department_id(document_routes.document_id) = public.current_user_department_id()
    )
  )
  with check (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and public.document_department_id(document_routes.document_id) = public.current_user_department_id()
    )
  );

create policy "document_route_stops_read_scoped" on public.document_route_stops
  for select using (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and (
        department_id = public.current_user_department_id()
        or exists (
          select 1
          from public.document_routes r
          where r.id = document_route_stops.route_id
            and public.document_department_id(r.document_id) = public.current_user_department_id()
        )
      )
    )
  );

create policy "document_route_stops_write_scoped" on public.document_route_stops
  for all using (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and (
        department_id = public.current_user_department_id()
        or exists (
          select 1
          from public.document_routes r
          where r.id = document_route_stops.route_id
            and public.document_department_id(r.document_id) = public.current_user_department_id()
        )
      )
    )
  )
  with check (
    public.current_user_role() in ('admin', 'chief')
    or (
      public.current_user_role() <> 'sysadmin'
      and (
        department_id = public.current_user_department_id()
        or exists (
          select 1
          from public.document_routes r
          where r.id = document_route_stops.route_id
            and public.document_department_id(r.document_id) = public.current_user_department_id()
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 4. Department Messaging
-- ---------------------------------------------------------------------------

create policy "message_threads_scoped" on public.message_threads
  for all using (
    public.is_active_user()
    and public.current_user_role() <> 'sysadmin'
    and (
      dept_a_id = public.current_user_department_id()
      or dept_b_id = public.current_user_department_id()
    )
  )
  with check (
    public.is_active_user()
    and public.current_user_role() <> 'sysadmin'
    and (
      dept_a_id = public.current_user_department_id()
      or dept_b_id = public.current_user_department_id()
    )
  );

create policy "messages_read_scoped" on public.messages
  for select using (
    exists (
      select 1 from public.message_threads t where t.id = messages.thread_id
    )
  );

create policy "messages_insert_scoped" on public.messages
  for insert with check (
    sender_dept_id = public.current_user_department_id()
    and exists (
      select 1 from public.message_threads t where t.id = messages.thread_id
    )
  );

create policy "message_attachments_read_scoped" on public.message_attachments
  for select using (
    exists (
      select 1 from public.messages m where m.id = message_attachments.message_id
    )
  );

create policy "message_attachments_insert_scoped" on public.message_attachments
  for insert with check (
    exists (
      select 1
      from public.messages m
      where m.id = message_attachments.message_id
        and m.sender_dept_id = public.current_user_department_id()
    )
  );

create policy "thread_reads_scoped" on public.thread_reads
  for all using (
    public.is_active_user()
    and department_id = public.current_user_department_id()
  )
  with check (
    public.is_active_user()
    and department_id = public.current_user_department_id()
  );

-- ---------------------------------------------------------------------------
-- 5. Announcements
-- ---------------------------------------------------------------------------

create policy "announcements_read_scoped" on public.announcements
  for select using (
    public.is_active_user()
    and (
      public.current_user_role() in ('chief', 'admin')
      or audience_all = true
      or exists (
        select 1
        from public.announcement_audiences aa
        where aa.announcement_id = announcements.id
          and aa.department_id = public.current_user_department_id()
      )
    )
  );

create policy "announcements_write_chief" on public.announcements
  for insert with check (public.current_user_role() = 'chief');

create policy "announcement_audiences_read_active" on public.announcement_audiences
  for select using (public.is_active_user());

create policy "announcement_audiences_write_chief" on public.announcement_audiences
  for insert with check (public.current_user_role() = 'chief');

create policy "announcement_reads_read_scoped" on public.announcement_reads
  for select using (
    public.current_user_role() in ('chief', 'admin')
    or department_id = public.current_user_department_id()
  );

create policy "announcement_reads_insert_own_dept" on public.announcement_reads
  for insert with check (
    public.is_active_user()
    and department_id = public.current_user_department_id()
  );

-- ---------------------------------------------------------------------------
-- 6. Operations & PCR Reports
-- ---------------------------------------------------------------------------

create policy "ops_interventions_read" on public.ops_interventions
  for select using (public.current_user_role() in ('operations', 'admin', 'chief'));

create policy "ops_interventions_write_ops" on public.ops_interventions
  for all using (public.current_user_role() = 'operations')
  with check (public.current_user_role() = 'operations');

create policy "pcr_reports_read" on public.pcr_reports
  for select using (public.current_user_role() in ('pcr', 'admin', 'chief'));

create policy "pcr_reports_write_pcr" on public.pcr_reports
  for all using (public.current_user_role() = 'pcr')
  with check (public.current_user_role() = 'pcr');

create policy "pcr_report_activities_read" on public.pcr_report_activities
  for select using (public.current_user_role() in ('pcr', 'admin', 'chief'));

create policy "pcr_report_activities_write_pcr" on public.pcr_report_activities
  for all using (public.current_user_role() = 'pcr')
  with check (public.current_user_role() = 'pcr');

-- ---------------------------------------------------------------------------
-- 7. Audit Log (append-only; no UPDATE or DELETE policy)
-- ---------------------------------------------------------------------------

create policy "audit_log_read_oversight" on public.audit_log
  for select using (public.current_user_role() in ('admin', 'sysadmin', 'chief'));

create policy "audit_log_insert_active" on public.audit_log
  for insert with check (public.is_active_user());
