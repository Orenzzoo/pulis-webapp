-- PULIS — Live admin attendance and personnel issues (014_attendance_issues_live.sql)
-- 1. Add actor-name snapshots, display code for personnel_issues (ISS-001), and lookup indexes.
-- 2. Seal direct browser writes on daily_status and personnel_issues via RLS;
--    route attendance writes through Admin-only RPCs with audit_log entries.
-- 3. Enable Supabase Realtime on daily_status and personnel_issues for Admin and Chief.

-- ---------------------------------------------------------------------------
-- 1. Snapshot columns, display codes, and indexes
-- ---------------------------------------------------------------------------

alter table public.daily_status
  add column if not exists marked_by_name text not null default '';

create index if not exists idx_daily_status_date
  on public.daily_status(date desc);

alter table public.personnel_issues
  add column if not exists issue_no bigint generated always as identity,
  add column if not exists filed_by_name text not null default '';

create unique index if not exists personnel_issues_issue_no_key
  on public.personnel_issues(issue_no);

create index if not exists idx_personnel_issues_open
  on public.personnel_issues(status, filed_at desc);

-- ---------------------------------------------------------------------------
-- 2. Private display code helper
-- ---------------------------------------------------------------------------

create or replace function private.issue_code(p_issue_no bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'ISS-' || lpad(p_issue_no::text, 3, '0')
$$;

revoke all on function private.issue_code(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Read-only RLS policies (Admin + Chief read; writes via RPCs only)
-- ---------------------------------------------------------------------------

drop policy if exists "daily_status_read_admin_chief" on public.daily_status;
drop policy if exists "daily_status_write_admin" on public.daily_status;
drop policy if exists "daily_status_read" on public.daily_status;
drop policy if exists "personnel_issues_read_admin_chief" on public.personnel_issues;
drop policy if exists "personnel_issues_write_admin" on public.personnel_issues;
drop policy if exists "personnel_issues_read" on public.personnel_issues;

create policy "daily_status_read" on public.daily_status
  for select
  to authenticated
  using ((select private.current_user_role()) in ('admin', 'chief'));

create policy "personnel_issues_read" on public.personnel_issues
  for select
  to authenticated
  using ((select private.current_user_role()) in ('admin', 'chief'));

-- ---------------------------------------------------------------------------
-- 4. Admin-only attendance write RPCs
-- ---------------------------------------------------------------------------

create or replace function public.mark_attendance(
  p_date date,
  p_personnel_id uuid,
  p_status text default null,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_actor text := coalesce(nullif(private.current_actor_name(), ''), 'Admin Staff');
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_badge_no text;
  v_person_name text;
  v_existing_status text;
  v_existing_note text;
  v_status text;
  v_note text;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'admin' then
    raise exception 'Only Admin can mark attendance.';
  end if;
  if p_date is null then
    raise exception 'Pick a date.';
  end if;
  if p_date > v_today then
    raise exception 'You cannot mark attendance for a future date.';
  end if;
  if p_personnel_id is null then
    raise exception 'Personnel member is required.';
  end if;

  select badge_no, trim(concat_ws(' ', rank, first_name, last_name))
  into v_badge_no, v_person_name
  from public.personnel
  where id = p_personnel_id and is_active = true;

  if not found then
    raise exception 'Personnel member not found.';
  end if;

  if p_status is not null and p_status not in ('on_duty', 'absent', 'awol', 'on_leave', 'off_duty') then
    raise exception 'Invalid attendance status.';
  end if;

  select status, note
  into v_existing_status, v_existing_note
  from public.daily_status
  where personnel_id = p_personnel_id and date = p_date;

  v_status := coalesce(p_status, v_existing_status);
  if v_status is null then
    raise exception 'Pick a status before adding a note.';
  end if;

  v_note := case
    when p_note is null then coalesce(v_existing_note, '')
    else left(trim(p_note), 120)
  end;

  insert into public.daily_status (
    personnel_id, date, status, note, updated_by, marked_by_name, marked_at
  )
  values (
    p_personnel_id, p_date, v_status, v_note, v_uid, v_actor, now()
  )
  on conflict (personnel_id, date) do update
    set
      status = excluded.status,
      note = excluded.note,
      updated_by = excluded.updated_by,
      marked_by_name = excluded.marked_by_name,
      marked_at = excluded.marked_at;

  perform private.write_audit(
    'attendance.mark',
    'personnel',
    p_personnel_id,
    jsonb_build_object(
      'code', v_badge_no,
      'target_name', v_person_name,
      'date', p_date::text,
      'status', v_status,
      'note', v_note
    )
  );
end
$$;

create or replace function public.mark_all_on_duty(
  p_date date,
  p_personnel_ids uuid[]
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_actor text := coalesce(nullif(private.current_actor_name(), ''), 'Admin Staff');
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_inserted integer := 0;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'admin' then
    raise exception 'Only Admin can mark attendance.';
  end if;
  if p_date is null then
    raise exception 'Pick a date.';
  end if;
  if p_date > v_today then
    raise exception 'You cannot mark attendance for a future date.';
  end if;
  if p_personnel_ids is null or array_length(p_personnel_ids, 1) is null then
    return 0;
  end if;

  insert into public.daily_status (
    personnel_id, date, status, note, updated_by, marked_by_name, marked_at
  )
  select
    p.id, p_date, 'on_duty', '', v_uid, v_actor, now()
  from public.personnel p
  where p.id = any(p_personnel_ids)
    and p.is_active = true
  on conflict (personnel_id, date) do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted > 0 then
    perform private.write_audit(
      'attendance.mark_all',
      'daily_status',
      null,
      jsonb_build_object(
        'date', p_date::text,
        'status', 'on_duty',
        'marked_count', v_inserted
      )
    );
  end if;

  return v_inserted;
end
$$;

revoke execute on function public.mark_attendance(date, uuid, text, text) from public, anon;
grant execute on function public.mark_attendance(date, uuid, text, text) to authenticated;

revoke execute on function public.mark_all_on_duty(date, uuid[]) from public, anon;
grant execute on function public.mark_all_on_duty(date, uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Live updates
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'daily_status'
  ) then
    alter publication supabase_realtime add table public.daily_status;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'personnel_issues'
  ) then
    alter publication supabase_realtime add table public.personnel_issues;
  end if;
end
$$;
