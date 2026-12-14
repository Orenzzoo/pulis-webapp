-- PULIS — Live station announcements (011_announcements_live.sql)
-- Issue #19 (Slice 1):
-- 1. Add human-readable display codes (ANN-0001) and actor-name snapshots.
-- 2. Seal direct browser INSERTs on announcements, announcement_audiences, and announcement_reads;
--    every write goes through post_announcement() or mark_announcement_read() with audit logging.
-- 3. Enable Supabase Realtime so department banners and Chief read receipts update live.

-- ---------------------------------------------------------------------------
-- 1. Display numbers, snapshot names, and lookup indexes
-- ---------------------------------------------------------------------------

alter table public.announcements
  add column if not exists ann_no bigint generated always as identity,
  add column if not exists posted_by_name text not null default '';

create unique index if not exists announcements_ann_no_key
  on public.announcements(ann_no);

create index if not exists idx_announcements_posted_at
  on public.announcements(posted_at desc);

create index if not exists idx_announcement_audiences_dept
  on public.announcement_audiences(department_id);

alter table public.announcement_reads
  add column if not exists read_by_name text not null default '';

create index if not exists idx_announcement_reads_dept
  on public.announcement_reads(department_id);

-- ---------------------------------------------------------------------------
-- 2. Private code helper (not callable from browser / API)
-- ---------------------------------------------------------------------------

create or replace function private.ann_code(p_ann_no bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'ANN-' || lpad(p_ann_no::text, 4, '0')
$$;

revoke all on function private.ann_code(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Read-only RLS policies (writes go through the RPCs below)
-- ---------------------------------------------------------------------------

drop policy if exists "announcements_read_scoped" on public.announcements;
drop policy if exists "announcements_write_chief" on public.announcements;
drop policy if exists "announcement_audiences_read_active" on public.announcement_audiences;
drop policy if exists "announcement_audiences_read_scoped" on public.announcement_audiences;
drop policy if exists "announcement_audiences_write_chief" on public.announcement_audiences;
drop policy if exists "announcement_reads_read_scoped" on public.announcement_reads;
drop policy if exists "announcement_reads_insert_own_dept" on public.announcement_reads;

create policy "announcements_read_scoped" on public.announcements
  for select
  to authenticated
  using (
    (select private.is_active_user())
    and (select private.current_user_role()) <> 'sysadmin'
    and (
      (select private.current_user_role()) in ('chief', 'admin')
      or audience_all = true
      or exists (
        select 1
        from public.announcement_audiences aa
        where aa.announcement_id = announcements.id
          and aa.department_id = (select private.current_user_department_id())
      )
    )
  );

create policy "announcement_audiences_read_scoped" on public.announcement_audiences
  for select
  to authenticated
  using (
    (select private.is_active_user())
    and (select private.current_user_role()) <> 'sysadmin'
    and (
      (select private.current_user_role()) in ('chief', 'admin')
      or department_id = (select private.current_user_department_id())
    )
  );

create policy "announcement_reads_read_scoped" on public.announcement_reads
  for select
  to authenticated
  using (
    (select private.is_active_user())
    and (select private.current_user_role()) <> 'sysadmin'
    and (
      (select private.current_user_role()) in ('chief', 'admin')
      or department_id = (select private.current_user_department_id())
    )
  );

-- ---------------------------------------------------------------------------
-- 4. RPCs
-- ---------------------------------------------------------------------------

create or replace function public.post_announcement(
  p_title text,
  p_body text,
  p_priority text default 'normal',
  p_audience_all boolean default true,
  p_departments text[] default '{}'::text[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_actor text := coalesce(private.current_actor_name(), 'Chief of Police');
  v_title text := trim(coalesce(p_title, ''));
  v_body text := trim(coalesce(p_body, ''));
  v_priority text := lower(trim(coalesce(p_priority, 'normal')));
  v_all boolean := coalesce(p_audience_all, true);
  v_req_names text[];
  v_dept_ids uuid[];
  v_dept_names text[];
  v_id uuid;
  v_ann_no bigint;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'chief' then
    raise exception 'Only the Chief of Police can post announcements.';
  end if;
  if v_title = '' then
    raise exception 'Give the announcement a title.';
  end if;
  if char_length(v_title) > 120 then
    raise exception 'Announcement title must be 120 characters or fewer.';
  end if;
  if v_body = '' then
    raise exception 'Write the announcement message.';
  end if;
  if v_priority not in ('normal', 'urgent') then
    raise exception 'Priority must be normal or urgent.';
  end if;

  if not v_all then
    select array_agg(distinct trim(d))
    into v_req_names
    from unnest(coalesce(p_departments, '{}'::text[])) as d
    where trim(coalesce(d, '')) <> '';

    if v_req_names is null or array_length(v_req_names, 1) is null then
      raise exception 'Pick at least one department.';
    end if;

    select array_agg(d.id order by d.name), array_agg(d.name order by d.name)
    into v_dept_ids, v_dept_names
    from public.departments d
    where d.is_office = false
      and d.name = any(v_req_names);

    if v_dept_ids is null or array_length(v_dept_ids, 1) <> array_length(v_req_names, 1) then
      raise exception 'One or more selected departments do not exist.';
    end if;
  end if;

  insert into public.announcements (title, body, priority, audience_all, posted_by, posted_by_name)
  values (v_title, v_body, v_priority, v_all, v_uid, v_actor)
  returning id, ann_no into v_id, v_ann_no;

  if not v_all then
    insert into public.announcement_audiences (announcement_id, department_id)
    select v_id, dept_id
    from unnest(v_dept_ids) as dept_id
    on conflict (announcement_id, department_id) do nothing;
  end if;

  perform private.write_audit(
    'announcement.post',
    'announcement',
    v_id,
    jsonb_build_object(
      'code', private.ann_code(v_ann_no),
      'title', v_title,
      'priority', v_priority,
      'to_departments', case when v_all then to_jsonb(array['All departments']) else to_jsonb(v_dept_names) end
    )
  );

  return v_id;
end
$$;

create or replace function public.mark_announcement_read(p_announcement_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_dept uuid := private.current_user_department_id();
  v_actor text := coalesce(private.current_actor_name(), 'Unknown');
  v_dept_name text;
  v_ann record;
begin
  if v_uid is null or v_role is null or v_dept is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role in ('chief', 'sysadmin') then
    raise exception 'Only department staff can mark announcements as read.';
  end if;
  if p_announcement_id is null then
    raise exception 'Announcement ID is required.';
  end if;

  select a.id, a.ann_no, a.title, a.audience_all
  into v_ann
  from public.announcements a
  where a.id = p_announcement_id
    and (
      a.audience_all = true
      or exists (
        select 1
        from public.announcement_audiences aa
        where aa.announcement_id = a.id
          and aa.department_id = v_dept
      )
    );

  if not found then
    raise exception 'Announcement not found for your department.';
  end if;

  insert into public.announcement_reads (announcement_id, department_id, read_by, read_by_name, read_at)
  values (p_announcement_id, v_dept, v_uid, v_actor, clock_timestamp())
  on conflict (announcement_id, department_id) do nothing;

  if found then
    select name into v_dept_name from public.departments where id = v_dept;
    perform private.write_audit(
      'announcement.read',
      'announcement',
      p_announcement_id,
      jsonb_build_object(
        'code', private.ann_code(v_ann.ann_no),
        'title', v_ann.title,
        'department', coalesce(v_dept_name, '')
      )
    );
  end if;
end
$$;

revoke execute on function public.post_announcement(text, text, text, boolean, text[]) from public, anon;
grant execute on function public.post_announcement(text, text, text, boolean, text[]) to authenticated;

revoke execute on function public.mark_announcement_read(uuid) from public, anon;
grant execute on function public.mark_announcement_read(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Live updates: new announcements and department read receipts
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcements'
  ) then
    alter publication supabase_realtime add table public.announcements;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcement_audiences'
  ) then
    alter publication supabase_realtime add table public.announcement_audiences;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'announcement_reads'
  ) then
    alter publication supabase_realtime add table public.announcement_reads;
  end if;
end
$$;
