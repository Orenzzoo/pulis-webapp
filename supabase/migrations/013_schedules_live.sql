-- PULIS — Live duty schedules (013_schedules_live.sql)
-- 1. Create duty_schedules, duty_schedule_shifts, and duty_schedule_assignments tables
--    with non-overlapping date range enforcement and one-shift-per-day uniqueness.
-- 2. Widen public.personnel SELECT RLS so Operations can build schedules with live personnel.
-- 3. Seal direct writes on schedule tables; route create/update/delete through Operations-only
--    RPCs that record audit_log entries atomically.
-- 4. Enable Supabase Realtime so Operations, Admin, and Chief views stay in sync.

-- ---------------------------------------------------------------------------
-- 1. Tables, constraints, and indexes
-- ---------------------------------------------------------------------------

create table if not exists public.duty_schedules (
  id uuid primary key default gen_random_uuid(),
  sched_no bigint generated always as identity,
  title text not null check (trim(title) <> ''),
  start_date date not null,
  end_date date not null,
  updated_by uuid references public.profiles(id),
  updated_by_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date),
  check ((end_date - start_date) between 14 and 30),
  constraint duty_schedules_no_overlap exclude using gist (
    daterange(start_date, end_date, '[]') with &&
  )
);

create unique index if not exists duty_schedules_sched_no_key
  on public.duty_schedules(sched_no);

create index if not exists idx_duty_schedules_start
  on public.duty_schedules(start_date asc);

create table if not exists public.duty_schedule_shifts (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.duty_schedules(id) on delete cascade,
  code text not null check (trim(code) <> '' and char_length(code) <= 40),
  name text not null check (trim(name) <> ''),
  start_hour smallint not null check (start_hour between 0 and 23),
  end_hour smallint not null check (end_hour between 0 and 23),
  color text not null default '#1d4ed8' check (color ~ '^#[0-9a-fA-F]{6}$'),
  position smallint not null check (position > 0),
  unique (schedule_id, code),
  unique (schedule_id, position)
);

create index if not exists idx_duty_schedule_shifts_schedule
  on public.duty_schedule_shifts(schedule_id, position);

create table if not exists public.duty_schedule_assignments (
  schedule_id uuid not null references public.duty_schedules(id) on delete cascade,
  duty_date date not null,
  shift_code text not null,
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  primary key (schedule_id, duty_date, personnel_id),
  foreign key (schedule_id, shift_code)
    references public.duty_schedule_shifts(schedule_id, code)
    on delete cascade
);

create index if not exists idx_duty_schedule_assignments_lookup
  on public.duty_schedule_assignments(schedule_id, duty_date, shift_code);

create index if not exists idx_duty_schedule_assignments_personnel
  on public.duty_schedule_assignments(personnel_id);

-- ---------------------------------------------------------------------------
-- 2. Private display code helper
-- ---------------------------------------------------------------------------

create or replace function private.sched_code(p_sched_no bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'SCH-' || lpad(p_sched_no::text, 3, '0')
$$;

revoke all on function private.sched_code(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Row-Level Security (read-only for Operations, Admin, Chief; RPC-only writes)
-- ---------------------------------------------------------------------------

alter table public.duty_schedules enable row level security;
alter table public.duty_schedule_shifts enable row level security;
alter table public.duty_schedule_assignments enable row level security;

drop policy if exists "personnel_read_admin_chief" on public.personnel;
drop policy if exists "personnel_read_schedule_roles" on public.personnel;

create policy "personnel_read_schedule_roles" on public.personnel
  for select
  to authenticated
  using ((select private.current_user_role()) in ('admin', 'chief', 'operations'));

drop policy if exists "duty_schedules_read" on public.duty_schedules;
drop policy if exists "duty_schedule_shifts_read" on public.duty_schedule_shifts;
drop policy if exists "duty_schedule_assignments_read" on public.duty_schedule_assignments;

create policy "duty_schedules_read" on public.duty_schedules
  for select
  to authenticated
  using ((select private.current_user_role()) in ('operations', 'admin', 'chief'));

create policy "duty_schedule_shifts_read" on public.duty_schedule_shifts
  for select
  to authenticated
  using ((select private.current_user_role()) in ('operations', 'admin', 'chief'));

create policy "duty_schedule_assignments_read" on public.duty_schedule_assignments
  for select
  to authenticated
  using ((select private.current_user_role()) in ('operations', 'admin', 'chief'));

-- ---------------------------------------------------------------------------
-- 4. Operations-only write RPCs
-- ---------------------------------------------------------------------------

create or replace function public.save_duty_schedule(
  p_id uuid default null,
  p_title text default '',
  p_start_date date default null,
  p_end_date date default null,
  p_shifts jsonb default '[]'::jsonb,
  p_days jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_actor text := coalesce(nullif(private.current_actor_name(), ''), 'Ops Staff');
  v_day_count integer;
  v_overlap text;
  v_title text;
  v_id uuid;
  v_sched_no bigint;
  v_shift_count integer;
  v_idx integer;
  v_shift jsonb;
  v_code text;
  v_name text;
  v_start_hour integer;
  v_end_hour integer;
  v_color text;
  v_date_key text;
  v_day_val jsonb;
  v_duty_date date;
  v_shift_key text;
  v_crew_val jsonb;
  v_person_text text;
  v_person_id uuid;
  v_mode text := case when p_id is null then 'create' else 'update' end;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'operations' then
    raise exception 'Only Operations can edit duty schedules.';
  end if;
  if p_start_date is null or p_end_date is null then
    raise exception 'Pick the first and last day.';
  end if;
  if p_end_date < p_start_date then
    raise exception 'The last day is before the first day.';
  end if;

  v_day_count := (p_end_date - p_start_date) + 1;
  if v_day_count < 15 then
    raise exception 'A schedule covers at least 15 days (this is %).', v_day_count;
  end if;
  if v_day_count > 31 then
    raise exception 'A schedule covers at most one month, 31 days (this is %).', v_day_count;
  end if;

  select title
  into v_overlap
  from public.duty_schedules
  where (p_id is null or id <> p_id)
    and daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]')
  limit 1;

  if v_overlap is not null then
    raise exception 'Dates overlap existing schedule "%".', v_overlap;
  end if;

  if p_shifts is null or jsonb_typeof(p_shifts) <> 'array' then
    raise exception 'Add at least one shift.';
  end if;
  v_shift_count := jsonb_array_length(p_shifts);
  if v_shift_count < 1 then
    raise exception 'Add at least one shift.';
  end if;

  if p_days is not null and jsonb_typeof(p_days) <> 'object' then
    raise exception 'Invalid schedule days format.';
  end if;

  v_title := trim(coalesce(p_title, ''));
  if v_title = '' then
    v_title := 'Duty schedule ' || to_char(p_start_date, 'Mon FMDD') || '–' || to_char(p_end_date, 'Mon FMDD, YYYY');
  end if;

  if p_id is null then
    insert into public.duty_schedules (
      title, start_date, end_date, updated_by, updated_by_name
    )
    values (
      v_title, p_start_date, p_end_date, v_uid, v_actor
    )
    returning id, sched_no into v_id, v_sched_no;
  else
    update public.duty_schedules
    set
      title = v_title,
      start_date = p_start_date,
      end_date = p_end_date,
      updated_by = v_uid,
      updated_by_name = v_actor,
      updated_at = now()
    where id = p_id
    returning id, sched_no into v_id, v_sched_no;

    if v_id is null then
      raise exception 'Duty schedule not found.';
    end if;

    delete from public.duty_schedule_assignments where schedule_id = v_id;
    delete from public.duty_schedule_shifts where schedule_id = v_id;
  end if;

  for v_idx in 0..(v_shift_count - 1) loop
    v_shift := p_shifts->v_idx;
    if jsonb_typeof(v_shift) <> 'object' then
      raise exception 'Each shift must be an object.';
    end if;

    v_code := trim(coalesce(v_shift->>'id', ''));
    v_name := trim(coalesce(v_shift->>'name', ''));
    if v_code = '' or char_length(v_code) > 40 then
      raise exception 'Each shift needs a valid code.';
    end if;
    if v_name = '' then
      raise exception 'Every shift needs a name.';
    end if;

    begin
      v_start_hour := (v_shift->>'start')::integer;
      v_end_hour := (v_shift->>'end')::integer;
    exception when others then
      raise exception 'Shift hours must be numbers from 0 to 23.';
    end;

    if v_start_hour is null or v_start_hour < 0 or v_start_hour > 23
       or v_end_hour is null or v_end_hour < 0 or v_end_hour > 23 then
      raise exception 'Shift hours must be between 0 and 23.';
    end if;

    v_color := trim(coalesce(v_shift->>'color', '#1d4ed8'));
    if v_color !~ '^#[0-9a-fA-F]{6}$' then
      v_color := '#1d4ed8';
    end if;

    begin
      insert into public.duty_schedule_shifts (
        schedule_id, code, name, start_hour, end_hour, color, position
      )
      values (
        v_id, v_code, v_name, v_start_hour::smallint, v_end_hour::smallint, v_color, (v_idx + 1)::smallint
      );
    exception when unique_violation then
      raise exception 'Duplicate shift code "%".', v_code;
    end;
  end loop;

  if p_days is not null then
    for v_date_key, v_day_val in select * from jsonb_each(p_days) loop
      if v_date_key !~ '^\d{4}-\d{2}-\d{2}$' then
        raise exception 'Invalid schedule date "%".', v_date_key;
      end if;
      v_duty_date := v_date_key::date;
      if v_duty_date < p_start_date or v_duty_date > p_end_date then
        raise exception 'Date % is outside the schedule range.', v_date_key;
      end if;
      if jsonb_typeof(v_day_val) <> 'object' then
        raise exception 'Invalid day entry for %.', v_date_key;
      end if;

      for v_shift_key, v_crew_val in select * from jsonb_each(v_day_val) loop
        if not exists (
          select 1
          from public.duty_schedule_shifts
          where schedule_id = v_id and code = v_shift_key
        ) then
          continue;
        end if;
        if jsonb_typeof(v_crew_val) <> 'array' then
          raise exception 'Invalid shift crew list on %.', v_date_key;
        end if;

        for v_person_text in select jsonb_array_elements_text(v_crew_val) loop
          begin
            v_person_id := v_person_text::uuid;
          exception when others then
            raise exception 'Unknown personnel ID "%".', v_person_text;
          end;

          if not exists (
            select 1 from public.personnel where id = v_person_id and is_active = true
          ) then
            raise exception 'Unknown or inactive personnel member in schedule.';
          end if;

          begin
            insert into public.duty_schedule_assignments (
              schedule_id, duty_date, shift_code, personnel_id
            )
            values (
              v_id, v_duty_date, v_shift_key, v_person_id
            );
          exception when unique_violation then
            raise exception 'A person cannot be assigned to two shifts on %.', v_date_key;
          end;
        end loop;
      end loop;
    end loop;
  end if;

  perform private.write_audit(
    'schedule.save',
    'duty_schedule',
    v_id,
    jsonb_build_object(
      'code', private.sched_code(v_sched_no),
      'title', v_title,
      'range', p_start_date::text || ' to ' || p_end_date::text,
      'mode', v_mode,
      'shifts', v_shift_count
    )
  );

  return v_id;
end
$$;

create or replace function public.delete_duty_schedule(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_sched_no bigint;
  v_title text;
  v_start date;
  v_end date;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'operations' then
    raise exception 'Only Operations can delete duty schedules.';
  end if;

  select sched_no, title, start_date, end_date
  into v_sched_no, v_title, v_start, v_end
  from public.duty_schedules
  where id = p_id;

  if not found then
    raise exception 'Duty schedule not found.';
  end if;

  delete from public.duty_schedules where id = p_id;

  perform private.write_audit(
    'schedule.delete',
    'duty_schedule',
    p_id,
    jsonb_build_object(
      'code', private.sched_code(v_sched_no),
      'title', v_title,
      'range', v_start::text || ' to ' || v_end::text
    )
  );
end
$$;

revoke execute on function public.save_duty_schedule(uuid, text, date, date, jsonb, jsonb) from public, anon;
grant execute on function public.save_duty_schedule(uuid, text, date, date, jsonb, jsonb) to authenticated;

revoke execute on function public.delete_duty_schedule(uuid) from public, anon;
grant execute on function public.delete_duty_schedule(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Live updates
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'duty_schedules'
  ) then
    alter publication supabase_realtime add table public.duty_schedules;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'duty_schedule_shifts'
  ) then
    alter publication supabase_realtime add table public.duty_schedule_shifts;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'duty_schedule_assignments'
  ) then
    alter publication supabase_realtime add table public.duty_schedule_assignments;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'personnel'
  ) then
    alter publication supabase_realtime add table public.personnel;
  end if;
end
$$;
