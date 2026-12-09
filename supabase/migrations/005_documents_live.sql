-- PULIS — Live documents, requests and paths (005_documents_live.sql)
-- Run after 004_harden_functions.sql in Supabase SQL Editor.
--
-- Every change to a document or request goes through one of the functions below, so the rules
-- (who may do what, in which state) and the history entry are applied together on the server.
-- The client never writes these tables directly.

-- ---------------------------------------------------------------------------
-- 1. Short numbers people can read out loud (DOC-0001, REQ-0001)
-- ---------------------------------------------------------------------------

alter table public.documents add column if not exists doc_no bigint generated always as identity;
create unique index if not exists documents_doc_no_key on public.documents(doc_no);

alter table public.document_requests add column if not exists req_no bigint generated always as identity;
create unique index if not exists document_requests_req_no_key on public.document_requests(req_no);

-- ---------------------------------------------------------------------------
-- 2. Private helpers (not reachable through the API)
-- ---------------------------------------------------------------------------

-- "PSSg Admin Staff", the same format as displayName() in the client.
create or replace function private.current_actor_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select concat_ws(' ', nullif(rank, ''), first_name, last_name)
  from public.profiles
  where id = auth.uid() and is_active = true
$$;

-- clock_timestamp() so several entries written by one call keep their order.
create or replace function private.add_history(p_entity text, p_id uuid, p_action text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.record_history (entity_type, entity_id, action, actor_id, actor_name, created_at)
  values (p_entity, p_id, p_action, auth.uid(), coalesce(private.current_actor_name(), 'Unknown'), clock_timestamp())
$$;

create or replace function private.stop_label(p_dept_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_dept_name = 'Office of the Chief' then 'Chief of Police' else p_dept_name end
$$;

create or replace function private.doc_code(p_doc_no bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'DOC-' || lpad(p_doc_no::text, 4, '0')
$$;

-- Raises unless the caller is a signed-in, active, non-sysadmin user. Returns their role.
create or replace function private.require_staff()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role text := private.current_user_role();
begin
  if v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role = 'sysadmin' then
    raise exception 'System admin accounts do not handle documents.';
  end if;
  return v_role;
end
$$;

-- ---------------------------------------------------------------------------
-- 3. Documents
-- ---------------------------------------------------------------------------

-- Upload. The file is already in storage under "<department id>/...". p_path lists department
-- names in order (the Chief's office only as the last stop); empty means Admin review.
create or replace function public.create_document(
  p_type text,
  p_title text,
  p_ref_no text,
  p_notes text,
  p_file_path text,
  p_file_name text,
  p_mime text,
  p_size bigint,
  p_path text[] default '{}',
  p_status text default 'in_review',
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := private.require_staff();
  v_dept uuid := private.current_user_department_id();
  v_routed boolean := coalesce(cardinality(p_path), 0) > 0;
  v_doc uuid;
  v_route uuid;
  v_stop uuid;
  v_name text;
  v_pos int := 0;
begin
  if v_role = 'chief' then
    raise exception 'The Chief''s account signs documents but does not upload them.';
  end if;
  if coalesce(trim(p_title), '') = '' then
    raise exception 'Give the document a title.';
  end if;
  if p_status not in ('in_review', 'released') or (p_status = 'released' and v_role <> 'admin') then
    raise exception 'New documents start in review.';
  end if;
  if v_routed and p_status = 'released' then
    raise exception 'A released document cannot also go along a path.';
  end if;
  -- Only point at a file in your own department's folder, so nobody can attach another
  -- department's file to a document they can see.
  if coalesce(p_file_path, '') = '' or split_part(p_file_path, '/', 1) <> v_dept::text then
    raise exception 'Upload the file again and retry.';
  end if;

  insert into public.documents (
    type, title, ref_no, notes, department_id, status, file_path, file_name, mime, size_bytes, uploaded_by
  )
  values (
    p_type, trim(p_title), coalesce(trim(p_ref_no), ''), coalesce(trim(p_notes), ''), v_dept,
    case when v_routed then 'on_route' else p_status end,
    p_file_path, coalesce(p_file_name, ''), coalesce(p_mime, ''), greatest(coalesce(p_size, 0), 0), auth.uid()
  )
  returning id into v_doc;

  if not v_routed then
    perform private.add_history('document', v_doc, coalesce(nullif(trim(p_note), ''), 'Uploaded'));
    return v_doc;
  end if;

  if (select count(distinct n) from unnest(p_path) as n) <> cardinality(p_path) then
    raise exception 'A department can only be on the path once.';
  end if;

  insert into public.document_routes (document_id) values (v_doc) returning id into v_route;
  foreach v_name in array p_path loop
    v_pos := v_pos + 1;
    select id into v_stop from public.departments where name = v_name;
    if v_stop is null then
      raise exception 'Unknown department on the path: %', v_name;
    end if;
    if v_stop = v_dept then
      raise exception 'Your own department cannot be a stop on the path.';
    end if;
    if v_name = 'Office of the Chief' and v_pos <> cardinality(p_path) then
      raise exception 'The Chief of Police can only be the last stop.';
    end if;
    insert into public.document_route_stops (route_id, position, department_id, state)
    values (v_route, v_pos, v_stop, case when v_pos = 1 then 'current' else 'waiting' end);
  end loop;

  perform private.add_history(
    'document', v_doc,
    'Sent along a path: ' || (
      select string_agg(private.stop_label(n), ' → ' order by o) from unnest(p_path) with ordinality as t(n, o)
    )
  );
  return v_doc;
end
$$;

-- Admin review: in review -> validating -> approved -> released.
create or replace function public.advance_document(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_next text;
  v_note text;
begin
  if private.require_staff() <> 'admin' then
    raise exception 'Only the Admin Dept reviews documents.';
  end if;
  select status into v_status from public.documents where id = p_id for update;
  select t.next, t.note into v_next, v_note
  from (values
    ('in_review', 'validating', 'Started validation'),
    ('validating', 'approved', 'Approved'),
    ('approved', 'released', 'Released')
  ) as t(cur, next, note)
  where t.cur = v_status;
  if v_next is null then
    raise exception 'This document has already moved on. Refresh to see its status.';
  end if;
  update public.documents set status = v_next where id = p_id;
  perform private.add_history('document', p_id, v_note);
end
$$;

create or replace function public.decline_document(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if private.require_staff() <> 'admin' then
    raise exception 'Only the Admin Dept reviews documents.';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Say why it is declined.';
  end if;
  select status into v_status from public.documents where id = p_id for update;
  if v_status not in ('in_review', 'validating') then
    raise exception 'Only documents in review or validating can be declined.';
  end if;
  update public.documents set status = 'declined', decline_reason = trim(p_reason) where id = p_id;
  perform private.add_history('document', p_id, 'Declined: ' || trim(p_reason));
end
$$;

-- ---------------------------------------------------------------------------
-- 4. Document paths
-- ---------------------------------------------------------------------------

-- The current stop approves. The Chief's sign-off may come with the signed PDF (already in
-- storage under the Chief's folder): it replaces the file and the unsigned one is kept.
create or replace function public.approve_stop(
  p_id uuid,
  p_signed_path text default null,
  p_signed_name text default null,
  p_signed_size bigint default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dept uuid;
  v_route uuid;
  v_stop public.document_route_stops;
  v_name text;
  v_status text;
begin
  perform private.require_staff();
  v_dept := private.current_user_department_id();

  select d.status, r.id into v_status, v_route
  from public.documents d
  join public.document_routes r on r.document_id = d.id
  where d.id = p_id
  for update of d;

  select * into v_stop from public.document_route_stops where route_id = v_route and state = 'current';
  if v_status is distinct from 'on_route' or v_stop.department_id is distinct from v_dept then
    raise exception 'This document is not waiting for your department.';
  end if;
  select name into v_name from public.departments where id = v_dept;

  if p_signed_path is not null then
    if v_name <> 'Office of the Chief' then
      raise exception 'Only the Chief of Police signs documents.';
    end if;
    if split_part(p_signed_path, '/', 1) <> v_dept::text then
      raise exception 'Upload the signed file again and retry.';
    end if;
    update public.documents
    set original_file_path = file_path,
        file_path = p_signed_path,
        file_name = coalesce(p_signed_name, file_name),
        mime = 'application/pdf',
        size_bytes = coalesce(p_signed_size, size_bytes)
    where id = p_id;
  end if;

  update public.document_route_stops
  set state = 'approved', acted_by = auth.uid(), acted_at = now(), note = ''
  where id = v_stop.id;
  perform private.add_history(
    'document', p_id,
    case when v_name = 'Office of the Chief' then 'Signed off by the Chief of Police' else 'Approved for ' || v_name end
  );

  update public.document_route_stops set state = 'current'
  where route_id = v_route and position = v_stop.position + 1;
  if not found then
    update public.documents set status = 'ready' where id = p_id;
    perform private.add_history('document', p_id, 'All approved, back to sender to print');
  else
    update public.documents set updated_at = now() where id = p_id;
  end if;
end
$$;

create or replace function public.return_document(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dept uuid;
  v_route uuid;
  v_stop uuid;
  v_stop_dept uuid;
  v_status text;
begin
  perform private.require_staff();
  v_dept := private.current_user_department_id();
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Say what the sender needs to fix.';
  end if;

  select d.status, r.id into v_status, v_route
  from public.documents d
  join public.document_routes r on r.document_id = d.id
  where d.id = p_id
  for update of d;
  select id, department_id into v_stop, v_stop_dept
  from public.document_route_stops where route_id = v_route and state = 'current';
  if v_status is distinct from 'on_route' or v_stop_dept is distinct from v_dept then
    raise exception 'This document is not waiting for your department.';
  end if;

  update public.document_route_stops
  set state = 'returned', acted_by = auth.uid(), acted_at = now(), note = trim(p_reason)
  where id = v_stop;
  update public.documents set status = 'returned', decline_reason = trim(p_reason) where id = p_id;
  perform private.add_history(
    'document', p_id,
    'Returned by ' || private.stop_label((select name from public.departments where id = v_dept)) || ': ' || trim(p_reason)
  );
end
$$;

-- The sender fixed it: the path starts again from the first stop.
create or replace function public.resend_document(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_status text;
  v_route uuid;
begin
  perform private.require_staff();
  select d.department_id, d.status, r.id into v_owner, v_status, v_route
  from public.documents d
  join public.document_routes r on r.document_id = d.id
  where d.id = p_id
  for update of d;
  if v_owner is distinct from private.current_user_department_id() then
    raise exception 'Only the department that sent it can resend it.';
  end if;
  if v_status <> 'returned' then
    raise exception 'Only a returned document can be resent.';
  end if;

  update public.document_routes set round = round + 1 where id = v_route;
  update public.document_route_stops
  set state = case when position = 1 then 'current' else 'waiting' end,
      acted_by = null, acted_at = null, note = ''
  where route_id = v_route;
  update public.documents set status = 'on_route', decline_reason = '' where id = p_id;
  perform private.add_history('document', p_id, 'Resent from the first stop');
end
$$;

create or replace function public.mark_printed(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_status text;
begin
  perform private.require_staff();
  select department_id, status into v_owner, v_status from public.documents where id = p_id for update;
  if v_owner is distinct from private.current_user_department_id() then
    raise exception 'Only the department that sent it can mark it printed.';
  end if;
  if v_status <> 'ready' then
    raise exception 'Only a document that is ready to print can be marked printed.';
  end if;
  update public.documents set status = 'printed' where id = p_id;
  perform private.add_history('document', p_id, 'Printed');
end
$$;

-- ---------------------------------------------------------------------------
-- 5. Document requests
-- ---------------------------------------------------------------------------

-- Admin logs a request for any department (it came in on paper); departments file their own.
create or replace function public.create_request(
  p_department text,
  p_requester text,
  p_title text,
  p_purpose text,
  p_due date,
  p_urgent boolean,
  p_note text default 'Logged request'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := private.require_staff();
  v_dept uuid;
  v_id uuid;
begin
  if v_role = 'chief' then
    raise exception 'The Chief''s account cannot file document requests.';
  end if;
  if v_role = 'admin' then
    select id into v_dept from public.departments where name = p_department and is_office = false;
    if v_dept is null then
      raise exception 'Pick the department that asked for it.';
    end if;
  else
    v_dept := private.current_user_department_id();
  end if;
  if coalesce(trim(p_title), '') = '' then
    raise exception 'Say which document is needed.';
  end if;
  if coalesce(trim(p_requester), '') = '' then
    raise exception 'Say who asked for it.';
  end if;

  insert into public.document_requests (
    department_id, requester_name, item_requested, purpose, due_date, is_urgent, created_by
  )
  values (v_dept, trim(p_requester), trim(p_title), coalesce(trim(p_purpose), ''), p_due, coalesce(p_urgent, false), auth.uid())
  returning id into v_id;
  perform private.add_history('document_request', v_id, coalesce(nullif(trim(p_note), ''), 'Logged request'));
  return v_id;
end
$$;

create or replace function public.start_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.require_staff() <> 'admin' then
    raise exception 'Only the Admin Dept handles requests.';
  end if;
  update public.document_requests set status = 'in_progress' where id = p_id and status = 'pending';
  if not found then
    raise exception 'This request has already moved on. Refresh to see its status.';
  end if;
  perform private.add_history('document_request', p_id, 'Started preparing');
end
$$;

-- With a document (one Admin can see) or, when p_document_id is null, handed over on paper.
create or replace function public.release_request(p_id uuid, p_document_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doc_no bigint;
begin
  if private.require_staff() <> 'admin' then
    raise exception 'Only the Admin Dept handles requests.';
  end if;
  if p_document_id is not null then
    select doc_no into v_doc_no from public.documents where id = p_document_id;
    if v_doc_no is null then
      raise exception 'That document no longer exists.';
    end if;
  end if;
  update public.document_requests
  set status = 'released',
      released_document_id = p_document_id,
      released_physically = p_document_id is null
  where id = p_id and status in ('pending', 'in_progress');
  if not found then
    raise exception 'This request is already closed.';
  end if;
  perform private.add_history(
    'document_request', p_id,
    case when p_document_id is null then 'Released physically' else 'Released with ' || private.doc_code(v_doc_no) end
  );
end
$$;

create or replace function public.decline_request(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.require_staff() <> 'admin' then
    raise exception 'Only the Admin Dept handles requests.';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Say why it is declined.';
  end if;
  update public.document_requests
  set status = 'declined', decline_reason = trim(p_reason)
  where id = p_id and status in ('pending', 'in_progress');
  if not found then
    raise exception 'This request is already closed.';
  end if;
  perform private.add_history('document_request', p_id, 'Declined: ' || trim(p_reason));
end
$$;

-- Signed-in users only. (The Supabase advisor will list these as callable by signed-in users:
-- that is intended, each one checks the caller's role and department itself.)
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'create_document(text, text, text, text, text, text, text, bigint, text[], text, text)',
    'advance_document(uuid)',
    'decline_document(uuid, text)',
    'approve_stop(uuid, text, text, bigint)',
    'return_document(uuid, text)',
    'resend_document(uuid)',
    'mark_printed(uuid)',
    'create_request(text, text, text, text, date, boolean, text)',
    'start_request(uuid)',
    'release_request(uuid, uuid)',
    'decline_request(uuid, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- 6. Files: readable only by who can see the document
-- ---------------------------------------------------------------------------

drop policy if exists "documents_bucket_read" on storage.objects;
drop policy if exists "documents_bucket_insert" on storage.objects;

-- The subquery runs under the caller's own documents policy, so a file is readable exactly
-- when its document is: own department, on its path, released to your request, Admin, Chief.
-- The uploader can also read their own file, which storage needs while the upload finishes
-- (the document row is created right after).
create policy "documents_bucket_read" on storage.objects
  for select to authenticated using (
    bucket_id = 'documents'
    and (
      owner_id = (select auth.uid())::text
      or exists (
        select 1 from public.documents d
        where d.file_path = storage.objects.name or d.original_file_path = storage.objects.name
      )
    )
  );

-- Upload only into your own department's folder: "<department id>/<random>/<file name>".
create policy "documents_bucket_insert" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'documents'
    and private.is_active_user()
    and private.current_user_role() <> 'sysadmin'
    and (storage.foldername(name))[1] = private.current_user_department_id()::text
  );

-- ---------------------------------------------------------------------------
-- 7. Every department on a path sees the whole path, not only its own stop
-- ---------------------------------------------------------------------------

drop policy if exists "document_route_stops_read_scoped" on public.document_route_stops;
create policy "document_route_stops_read_scoped" on public.document_route_stops
  for select using (
    private.current_user_role() in ('admin', 'chief')
    or (
      private.current_user_role() <> 'sysadmin'
      and exists (
        select 1
        from public.document_routes r
        where r.id = document_route_stops.route_id
          and (
            private.document_department_id(r.document_id) = private.current_user_department_id()
            or private.is_dept_on_document_route(r.document_id)
          )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 8. Live updates: every change writes a history row, so the client listens to that one table
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'record_history'
  ) then
    alter publication supabase_realtime add table public.record_history;
  end if;
end
$$;
