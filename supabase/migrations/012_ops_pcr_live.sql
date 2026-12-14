-- PULIS — Live Operations & PCR reports (012_ops_pcr_live.sql)
-- Issue #19 (Slice 2):
-- 1. Add display numbers (INT-0001, PCR-0001), actor-name snapshot, and lookup indexes.
-- 2. Align demo ops_sectors names with the short sector codes ('1'..'6') used by the UI.
-- 3. Seal direct browser writes via RLS; route every write through role-checked RPCs with audit_log.
-- 4. Insert PCR report + all activities atomically inside submit_pcr_report().
-- 5. Enable Supabase Realtime so Chief, Operations, and PCR views stay in sync.

-- ---------------------------------------------------------------------------
-- 1. Display numbers, snapshot name, and indexes
-- ---------------------------------------------------------------------------

alter table public.ops_interventions
  add column if not exists int_no bigint generated always as identity,
  add column if not exists logged_by_name text not null default '';

create unique index if not exists ops_interventions_int_no_key
  on public.ops_interventions(int_no);

create index if not exists idx_ops_interventions_sector
  on public.ops_interventions(sector_id);

alter table public.pcr_reports
  add column if not exists pcr_no bigint generated always as identity;

create unique index if not exists pcr_reports_pcr_no_key
  on public.pcr_reports(pcr_no);

create index if not exists idx_pcr_reports_date
  on public.pcr_reports(report_date desc, submitted_at desc);

create index if not exists idx_pcr_activities_report
  on public.pcr_report_activities(report_id, position);

-- ---------------------------------------------------------------------------
-- 2. Align seeded ops_sectors to short UI codes ('1'..'6')
-- ---------------------------------------------------------------------------

update public.ops_sectors
set name = '1'
where name = 'Sector 1 - Poblacion'
  and not exists (select 1 from public.ops_sectors where name = '1');

update public.ops_sectors
set name = '2'
where name = 'Sector 2 - Muzon'
  and not exists (select 1 from public.ops_sectors where name = '2');

update public.ops_sectors
set name = '3'
where name = 'Sector 3 - Tungkong Mangga'
  and not exists (select 1 from public.ops_sectors where name = '3');

update public.ops_sectors
set name = '4'
where name = 'Sector 4 - Sapang Palay'
  and not exists (select 1 from public.ops_sectors where name = '4');

insert into public.ops_sectors (name)
values ('1'), ('2'), ('3'), ('4'), ('5'), ('6')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Private code helpers
-- ---------------------------------------------------------------------------

create or replace function private.int_code(p_int_no bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'INT-' || lpad(p_int_no::text, 4, '0')
$$;

create or replace function private.pcr_code(p_pcr_no bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'PCR-' || lpad(p_pcr_no::text, 4, '0')
$$;

revoke all on function private.int_code(bigint) from public, anon, authenticated;
revoke all on function private.pcr_code(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Read-only RLS policies (writes go through the RPCs below)
-- ---------------------------------------------------------------------------

drop policy if exists "ops_sectors_read_active" on public.ops_sectors;
drop policy if exists "ops_sectors_write_ops_admin" on public.ops_sectors;
drop policy if exists "ops_interventions_read" on public.ops_interventions;
drop policy if exists "ops_interventions_write_ops" on public.ops_interventions;
drop policy if exists "pcr_reports_read" on public.pcr_reports;
drop policy if exists "pcr_reports_write_pcr" on public.pcr_reports;
drop policy if exists "pcr_report_activities_read" on public.pcr_report_activities;
drop policy if exists "pcr_report_activities_write_pcr" on public.pcr_report_activities;

create policy "ops_sectors_read_active" on public.ops_sectors
  for select
  to authenticated
  using ((select private.is_active_user()));

create policy "ops_interventions_read" on public.ops_interventions
  for select
  to authenticated
  using ((select private.current_user_role()) in ('operations', 'admin', 'chief'));

create policy "pcr_reports_read" on public.pcr_reports
  for select
  to authenticated
  using ((select private.current_user_role()) in ('pcr', 'admin', 'chief'));

create policy "pcr_report_activities_read" on public.pcr_report_activities
  for select
  to authenticated
  using ((select private.current_user_role()) in ('pcr', 'admin', 'chief'));

-- ---------------------------------------------------------------------------
-- 5. Operations RPCs
-- ---------------------------------------------------------------------------

create or replace function public.add_ops_sector(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_name text := upper(trim(regexp_replace(trim(coalesce(p_name, '')), '^sector\s*', '', 'i')));
  v_id uuid;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role not in ('operations', 'admin') then
    raise exception 'Only Operations or Admin can add sectors.';
  end if;
  if v_name = '' then
    raise exception 'Enter a sector number.';
  end if;
  if v_name !~ '^[A-Z0-9-]{1,6}$' then
    raise exception 'Sector code must be 1 to 6 letters, numbers, or dashes.';
  end if;
  if exists (select 1 from public.ops_sectors where name = v_name) then
    raise exception 'Sector % already exists.', v_name;
  end if;

  insert into public.ops_sectors (name)
  values (v_name)
  returning id into v_id;

  perform private.write_audit(
    'sector.add',
    'ops_sector',
    v_id,
    jsonb_build_object('sector', v_name)
  );

  return v_id;
end
$$;

create or replace function public.log_intervention(
  p_start_at timestamptz,
  p_sector text,
  p_sub_sector text default '',
  p_activity text default '',
  p_location text default '',
  p_commander text default '',
  p_team_leader text default '',
  p_duty_group text default '',
  p_patrollers text[] default '{}'::text[],
  p_mobile text default '',
  p_information text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_actor text := coalesce(private.current_actor_name(), 'Ops Staff');
  v_sector_name text := upper(trim(regexp_replace(trim(coalesce(p_sector, '')), '^sector\s*', '', 'i')));
  v_sector_id uuid;
  v_sub text := upper(trim(coalesce(p_sub_sector, '')));
  v_activity text := trim(coalesce(p_activity, ''));
  v_location text := trim(coalesce(p_location, ''));
  v_commander text := trim(coalesce(p_commander, ''));
  v_leader text := trim(coalesce(p_team_leader, ''));
  v_group text := trim(coalesce(p_duty_group, ''));
  v_mobile text := trim(coalesce(p_mobile, ''));
  v_info text := trim(coalesce(p_information, ''));
  v_patrollers text[];
  v_id uuid;
  v_int_no bigint;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'operations' then
    raise exception 'Only Operations can log intervention reports.';
  end if;
  if p_start_at is null then
    raise exception 'Start date and time are required.';
  end if;

  select id into v_sector_id
  from public.ops_sectors
  where name = v_sector_name;
  if v_sector_id is null then
    raise exception 'Pick an existing sector first.';
  end if;

  if char_length(v_sub) > 4 then
    raise exception 'Sub-sector must be 4 characters or fewer.';
  end if;
  if v_activity = '' then
    raise exception 'Activity is required.';
  end if;
  if v_location = '' then
    raise exception 'Location is required.';
  end if;
  if v_commander = '' then
    raise exception 'Sector commander / supervisor is required.';
  end if;
  if v_leader = '' then
    raise exception 'Team leader is required.';
  end if;

  select array_agg(trim(p))
  into v_patrollers
  from unnest(coalesce(p_patrollers, '{}'::text[])) as p
  where trim(coalesce(p, '')) <> '';

  if v_patrollers is null or array_length(v_patrollers, 1) is null then
    raise exception 'Add at least one patroller.';
  end if;

  insert into public.ops_interventions (
    start_at, sector_id, sub_sector, activity, location,
    commander, team_leader, duty_group, patrollers, mobile,
    information, logged_by, logged_by_name
  )
  values (
    p_start_at, v_sector_id, v_sub, v_activity, v_location,
    v_commander, v_leader, v_group, v_patrollers, v_mobile,
    v_info, v_uid, v_actor
  )
  returning id, int_no into v_id, v_int_no;

  perform private.write_audit(
    'intervention.log',
    'ops_intervention',
    v_id,
    jsonb_build_object(
      'code', private.int_code(v_int_no),
      'title', v_activity,
      'sector', 'Sector ' || v_sector_name || v_sub,
      'location', v_location
    )
  );

  return v_id;
end
$$;

create or replace function public.logout_intervention(
  p_intervention_id uuid,
  p_end_at timestamptz,
  p_remarks text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_remarks text := trim(coalesce(p_remarks, ''));
  v_row record;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'operations' then
    raise exception 'Only Operations can log out intervention teams.';
  end if;
  if p_intervention_id is null then
    raise exception 'Intervention ID is required.';
  end if;
  if p_end_at is null then
    raise exception 'Enter the time the team got back.';
  end if;

  select id, int_no, start_at, end_at, activity
  into v_row
  from public.ops_interventions
  where id = p_intervention_id
  for update;

  if not found then
    raise exception 'Intervention report not found.';
  end if;
  if v_row.end_at is not null then
    raise exception 'This team has already logged out.';
  end if;
  if p_end_at <= v_row.start_at then
    raise exception 'Time back must be after the time out.';
  end if;

  update public.ops_interventions
  set end_at = p_end_at,
      remarks = v_remarks
  where id = v_row.id;

  perform private.write_audit(
    'intervention.logout',
    'ops_intervention',
    v_row.id,
    jsonb_strip_nulls(jsonb_build_object(
      'code', private.int_code(v_row.int_no),
      'title', v_row.activity,
      'note', nullif(v_remarks, '')
    ))
  );
end
$$;

-- ---------------------------------------------------------------------------
-- 6. PCR RPC (atomic report + activities insert)
-- ---------------------------------------------------------------------------

create or replace function public.submit_pcr_report(
  p_report_date date,
  p_prepared_by text,
  p_noted_by text default '',
  p_activities jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_prepared text := trim(coalesce(p_prepared_by, ''));
  v_noted text := trim(coalesce(p_noted_by, ''));
  v_count integer;
  v_id uuid;
  v_pcr_no bigint;
  v_idx integer;
  v_act jsonb;
  v_type text;
  v_topic text;
  v_venue text;
  v_time text;
  v_participants text;
  v_details text;
  v_personnel text[];
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'pcr' then
    raise exception 'Only PCR staff can submit PCR daily activity reports.';
  end if;
  if p_report_date is null then
    raise exception 'Report date is required.';
  end if;
  if v_prepared = '' then
    raise exception 'Prepared by is required.';
  end if;
  if p_activities is null or jsonb_typeof(p_activities) <> 'array' then
    raise exception 'Add at least one activity.';
  end if;

  v_count := jsonb_array_length(p_activities);
  if v_count < 1 then
    raise exception 'Add at least one activity.';
  end if;

  insert into public.pcr_reports (report_date, prepared_by, noted_by, submitted_by, submitted_at)
  values (p_report_date, v_prepared, v_noted, v_uid, clock_timestamp())
  returning id, pcr_no into v_id, v_pcr_no;

  for v_idx in 0..(v_count - 1) loop
    v_act := p_activities -> v_idx;
    if v_act is null or jsonb_typeof(v_act) <> 'object' then
      raise exception 'Activity % is invalid.', v_idx + 1;
    end if;

    v_type := trim(coalesce(v_act->>'type', ''));
    v_topic := trim(coalesce(v_act->>'topic', ''));
    v_venue := trim(coalesce(v_act->>'venue', ''));
    v_time := trim(coalesce(v_act->>'time', ''));
    v_participants := trim(coalesce(v_act->>'participants', ''));
    v_details := trim(coalesce(v_act->>'details', ''));

    if v_type = '' then
      raise exception 'Activity % needs a type.', v_idx + 1;
    end if;
    if v_topic = '' then
      raise exception 'Activity % needs a topic.', v_idx + 1;
    end if;
    if v_venue = '' then
      raise exception 'Activity % needs a venue.', v_idx + 1;
    end if;

    if jsonb_typeof(v_act->'personnel') = 'array' then
      select coalesce(array_agg(trim(val)), '{}'::text[])
      into v_personnel
      from jsonb_array_elements_text(v_act->'personnel') as val
      where trim(coalesce(val, '')) <> '';
    else
      v_personnel := '{}'::text[];
    end if;

    insert into public.pcr_report_activities (
      report_id, position, activity_time, type, topic, venue, participants, personnel, details
    )
    values (
      v_id, v_idx + 1, v_time, v_type, v_topic, v_venue, v_participants, v_personnel, v_details
    );
  end loop;

  perform private.write_audit(
    'pcr.submit',
    'pcr_report',
    v_id,
    jsonb_build_object(
      'code', private.pcr_code(v_pcr_no),
      'report_date', p_report_date::text,
      'activities', v_count
    )
  );

  return v_id;
end
$$;

revoke execute on function public.add_ops_sector(text) from public, anon;
grant execute on function public.add_ops_sector(text) to authenticated;

revoke execute on function public.log_intervention(timestamptz, text, text, text, text, text, text, text, text[], text, text) from public, anon;
grant execute on function public.log_intervention(timestamptz, text, text, text, text, text, text, text, text[], text, text) to authenticated;

revoke execute on function public.logout_intervention(uuid, timestamptz, text) from public, anon;
grant execute on function public.logout_intervention(uuid, timestamptz, text) to authenticated;

revoke execute on function public.submit_pcr_report(date, text, text, jsonb) from public, anon;
grant execute on function public.submit_pcr_report(date, text, text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Live updates
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ops_sectors'
  ) then
    alter publication supabase_realtime add table public.ops_sectors;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ops_interventions'
  ) then
    alter publication supabase_realtime add table public.ops_interventions;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pcr_reports'
  ) then
    alter publication supabase_realtime add table public.pcr_reports;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pcr_report_activities'
  ) then
    alter publication supabase_realtime add table public.pcr_report_activities;
  end if;
end
$$;
