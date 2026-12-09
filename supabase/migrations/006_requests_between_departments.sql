-- PULIS — Requests between any departments (006_requests_between_departments.sql)
-- Run after 005_documents_live.sql in Supabase SQL Editor.
--
-- Until now every request went to the Admin Dept. Now a request names the department that is
-- asked (to_department_id) as well as the one asking (department_id). The asked department
-- prepares it and releases or declines it. Admin can still log walk-in requests (paper, phone,
-- in person) that came to Admin on another department's behalf.

-- ---------------------------------------------------------------------------
-- 1. Who is asked
-- ---------------------------------------------------------------------------
alter table public.document_requests
  add column if not exists to_department_id uuid references public.departments(id);

-- Every earlier request was to the Admin Dept.
update public.document_requests
set to_department_id = (select id from public.departments where name = 'Admin Dept')
where to_department_id is null;

alter table public.document_requests alter column to_department_id set not null;
create index if not exists document_requests_to_department_idx on public.document_requests (to_department_id);

-- ---------------------------------------------------------------------------
-- 2. Both departments see the request (Admin and the Chief see all, as before)
-- ---------------------------------------------------------------------------
drop policy if exists document_requests_read_scoped on public.document_requests;
create policy document_requests_read_scoped on public.document_requests
for select using (
  private.current_user_role() in ('admin', 'chief')
  or (
    private.current_user_role() <> 'sysadmin'
    and private.current_user_department_id() in (department_id, to_department_id)
  )
);

-- Requests change only through the functions below, which check who may act.
drop policy if exists document_requests_insert_scoped on public.document_requests;
drop policy if exists document_requests_update_admin on public.document_requests;

-- ---------------------------------------------------------------------------
-- 3. Functions
-- ---------------------------------------------------------------------------

-- Raises unless the caller's department is the one asked. Returns the request's status.
create or replace function private.require_asked(p_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_to uuid;
  v_status text;
begin
  perform private.require_staff();
  select to_department_id, status into v_to, v_status from public.document_requests where id = p_id;
  if v_to is null then
    raise exception 'That request no longer exists.';
  end if;
  if v_to is distinct from private.current_user_department_id() then
    raise exception 'Only the department that was asked can handle this request.';
  end if;
  return v_status;
end
$$;

-- p_to: the department asked (default the Admin Dept). Departments ask for themselves. Admin
-- may log a walk-in request to Admin for another department (p_department), or ask another
-- department for itself.
drop function if exists public.create_request(text, text, text, text, date, boolean, text);
create or replace function public.create_request(
  p_department text,
  p_requester text,
  p_title text,
  p_purpose text,
  p_due date,
  p_urgent boolean,
  p_note text default 'Sent request',
  p_to text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := private.require_staff();
  v_own uuid := private.current_user_department_id();
  v_from uuid := v_own;
  v_to uuid;
  v_id uuid;
begin
  if v_role = 'chief' then
    raise exception 'The Chief''s account cannot file document requests.';
  end if;

  select id into v_to from public.departments
  where name = coalesce(nullif(trim(p_to), ''), 'Admin Dept') and is_office = false;
  if v_to is null then
    raise exception 'Pick the department to ask.';
  end if;

  -- A walk-in request logged by Admin: someone from another department asked Admin in person.
  if v_role = 'admin' and v_to = v_own and coalesce(trim(p_department), '') <> '' then
    select id into v_from from public.departments where name = trim(p_department) and is_office = false;
    if v_from is null then
      raise exception 'Pick the department that asked for it.';
    end if;
  end if;

  if v_from = v_to then
    raise exception 'Pick another department to ask.';
  end if;
  if coalesce(trim(p_title), '') = '' then
    raise exception 'Say which document is needed.';
  end if;
  if coalesce(trim(p_requester), '') = '' then
    raise exception 'Say who asked for it.';
  end if;

  insert into public.document_requests (
    department_id, to_department_id, requester_name, item_requested, purpose, due_date, is_urgent, created_by
  )
  values (
    v_from, v_to, trim(p_requester), trim(p_title), coalesce(trim(p_purpose), ''), p_due,
    coalesce(p_urgent, false), auth.uid()
  )
  returning id into v_id;
  perform private.add_history('document_request', v_id, coalesce(nullif(trim(p_note), ''), 'Sent request'));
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
  if private.require_asked(p_id) <> 'pending' then
    raise exception 'This request has already moved on. Refresh to see its status.';
  end if;
  update public.document_requests set status = 'in_progress' where id = p_id;
  perform private.add_history('document_request', p_id, 'Started preparing');
end
$$;

-- Release with one of the asked department's documents (Admin may use any document), or on
-- paper when p_document_id is null. The requester can then open that document and its file.
create or replace function public.release_request(p_id uuid, p_document_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doc_no bigint;
  v_doc_dept uuid;
begin
  if private.require_asked(p_id) not in ('pending', 'in_progress') then
    raise exception 'This request is already closed.';
  end if;
  if p_document_id is not null then
    select doc_no, department_id into v_doc_no, v_doc_dept from public.documents where id = p_document_id;
    if v_doc_no is null then
      raise exception 'That document no longer exists.';
    end if;
    if private.current_user_role() <> 'admin' and v_doc_dept <> private.current_user_department_id() then
      raise exception 'Release one of your own department''s documents.';
    end if;
  end if;
  update public.document_requests
  set status = 'released',
      released_document_id = p_document_id,
      released_physically = p_document_id is null
  where id = p_id;
  perform private.add_history(
    'document_request', p_id,
    case when p_document_id is null then 'Released physically' else 'Released with ' || private.doc_code(v_doc_no) end
  );
end
$$;

-- Upload a file and release it in one step. The file is already in storage under the asked
-- department's folder. The new document is released straight away (no Admin review): it was
-- made for this request.
create or replace function public.release_request_with_file(
  p_id uuid,
  p_type text,
  p_title text,
  p_ref_no text,
  p_file_path text,
  p_file_name text,
  p_mime text,
  p_size bigint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dept uuid := private.current_user_department_id();
  v_req_no bigint;
  v_doc uuid;
begin
  if private.require_asked(p_id) not in ('pending', 'in_progress') then
    raise exception 'This request is already closed.';
  end if;
  if coalesce(p_file_path, '') = '' or split_part(p_file_path, '/', 1) <> v_dept::text then
    raise exception 'Upload the file again and retry.';
  end if;
  select req_no into v_req_no from public.document_requests where id = p_id;

  insert into public.documents (
    type, title, ref_no, notes, department_id, status, file_path, file_name, mime, size_bytes, uploaded_by
  )
  values (
    p_type, coalesce(nullif(trim(p_title), ''), 'Released document'), coalesce(trim(p_ref_no), ''), '', v_dept,
    'released', p_file_path, coalesce(p_file_name, ''), coalesce(p_mime, ''), greatest(coalesce(p_size, 0), 0), auth.uid()
  )
  returning id into v_doc;
  perform private.add_history('document', v_doc, 'Uploaded and released for REQ-' || lpad(v_req_no::text, 4, '0'));

  perform public.release_request(p_id, v_doc);
  return v_doc;
end
$$;

create or replace function public.decline_request(p_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.require_asked(p_id) not in ('pending', 'in_progress') then
    raise exception 'This request is already closed.';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Say why it is declined.';
  end if;
  update public.document_requests set status = 'declined', decline_reason = trim(p_reason) where id = p_id;
  perform private.add_history('document_request', p_id, 'Declined: ' || trim(p_reason));
end
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'create_request(text, text, text, text, date, boolean, text, text)',
    'start_request(uuid)',
    'release_request(uuid, uuid)',
    'release_request_with_file(uuid, text, text, text, text, text, text, bigint)',
    'decline_request(uuid, text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
end
$$;
