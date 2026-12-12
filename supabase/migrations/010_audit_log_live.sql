-- PULIS — Station-wide Audit Log writers & sealing (010_audit_log_live.sql)
-- Issue #16:
-- 1. Drop direct browser INSERT on public.audit_log so DevTools cannot forge rows.
-- 2. Add private.write_audit(...) and call it inside all 15 live document, request,
--    and message RPCs using the action codes expected by AuditLogPage (auditLog.js).
-- 3. Add scoped public.log_event(...) for browser-only events (auth.login, auth.logout,
--    auth.password_changed, document.view, document.download).

-- ---------------------------------------------------------------------------
-- 1. Seal public.audit_log (append-only via server functions & service_role)
-- ---------------------------------------------------------------------------

drop policy if exists "audit_log_insert_active" on public.audit_log;
drop policy if exists "audit_log_read_oversight" on public.audit_log;

create policy "audit_log_read_oversight" on public.audit_log
  for select
  to authenticated
  using ((select private.current_user_role()) in ('admin', 'sysadmin', 'chief'));

-- ---------------------------------------------------------------------------
-- 2. Private audit helpers (not callable from browser / API)
-- ---------------------------------------------------------------------------

create or replace function private.req_code(p_req_no bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'REQ-' || lpad(p_req_no::text, 4, '0')
$$;

create or replace function private.write_audit(
  p_action text,
  p_entity text,
  p_entity_id uuid default null,
  p_detail jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_log (user_id, action, entity, entity_id, detail, ip, created_at)
  values (
    (select auth.uid()),
    p_action,
    p_entity,
    p_entity_id,
    coalesce(p_detail, '{}'::jsonb),
    '',
    clock_timestamp()
  )
$$;

revoke all on function private.req_code(bigint) from public, anon, authenticated;
revoke all on function private.write_audit(text, text, uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Scoped client event logger (sign-in/out, password change, view/download)
-- ---------------------------------------------------------------------------

create or replace function public.log_event(
  p_action text,
  p_entity_id uuid default null,
  p_detail jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_dept uuid := private.current_user_department_id();
  v_username text;
  v_dept_name text;
  v_doc record;
  v_original boolean := false;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;

  if p_action in ('auth.login', 'auth.logout', 'auth.password_changed') then
    select p.username, d.name
    into v_username, v_dept_name
    from public.profiles p
    left join public.departments d on d.id = p.department_id
    where p.id = v_uid;

    perform private.write_audit(
      p_action,
      'auth',
      case when p_action = 'auth.password_changed' then v_uid else null end,
      jsonb_strip_nulls(jsonb_build_object(
        'username', v_username,
        'department', v_dept_name,
        'source', 'client'
      ))
    );
    return;
  end if;

  if p_action in ('document.view', 'document.download') then
    if p_entity_id is null then
      raise exception 'Document ID is required.';
    end if;

    -- Re-check document visibility inside SECURITY DEFINER so callers cannot probe
    -- titles of documents outside their department scope.
    select d.id, d.doc_no, d.title, d.file_name
    into v_doc
    from public.documents d
    where d.id = p_entity_id
      and (
        v_role in ('admin', 'chief')
        or (
          v_role <> 'sysadmin'
          and (
            d.department_id = v_dept
            or private.is_dept_on_document_route(d.id)
            or exists (
              select 1 from public.document_requests req
              where req.released_document_id = d.id
                and req.department_id = v_dept
            )
            or exists (
              select 1
              from public.message_attachments ma
              join public.messages m on m.id = ma.message_id
              join public.message_threads mt on mt.id = m.thread_id
              where ma.document_id = d.id
                and v_dept in (mt.dept_a_id, mt.dept_b_id)
            )
            or private.is_doc_recipient(d.id)
          )
        )
      );

    if v_doc.id is null then
      raise exception 'Document not found or not accessible.';
    end if;

    if p_detail is not null and jsonb_typeof(p_detail) = 'object' and (p_detail->>'original') = 'true' then
      v_original := true;
    end if;

    perform private.write_audit(
      p_action,
      'document',
      v_doc.id,
      jsonb_strip_nulls(jsonb_build_object(
        'doc_code', private.doc_code(v_doc.doc_no),
        'title', v_doc.title,
        'file_name', nullif(v_doc.file_name, ''),
        'note', case when v_original then 'Unsigned original' else null end,
        'source', 'client'
      ))
    );
    return;
  end if;

  raise exception 'Unsupported audit event: %', coalesce(p_action, '');
end
$$;

revoke all on function public.log_event(text, uuid, jsonb) from public, anon;
grant execute on function public.log_event(text, uuid, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Wire private.write_audit(...) into existing Document RPCs (005 & 008)
-- ---------------------------------------------------------------------------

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
  v_doc_no bigint;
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
  returning id, doc_no into v_doc, v_doc_no;

  if not v_routed then
    perform private.add_history('document', v_doc, coalesce(nullif(trim(p_note), ''), 'Uploaded'));
    perform private.write_audit(
      'document.upload',
      'document',
      v_doc,
      jsonb_strip_nulls(jsonb_build_object(
        'doc_code', private.doc_code(v_doc_no),
        'title', trim(p_title),
        'ref_no', nullif(trim(coalesce(p_ref_no, '')), ''),
        'file_name', nullif(coalesce(p_file_name, ''), ''),
        'status', p_status,
        'department', (select name from public.departments where id = v_dept)
      ))
    );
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
  perform private.write_audit(
    'document.upload',
    'document',
    v_doc,
    jsonb_strip_nulls(jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', trim(p_title),
      'ref_no', nullif(trim(coalesce(p_ref_no, '')), ''),
      'file_name', nullif(coalesce(p_file_name, ''), ''),
      'status', 'on_route',
      'department', (select name from public.departments where id = v_dept),
      'to_departments', to_jsonb(p_path)
    ))
  );
  return v_doc;
end
$$;

create or replace function public.advance_document(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_doc_no bigint;
  v_title text;
  v_next text;
  v_note text;
begin
  if private.require_staff() <> 'admin' then
    raise exception 'Only the Admin Dept reviews documents.';
  end if;
  select status, doc_no, title into v_status, v_doc_no, v_title
  from public.documents where id = p_id for update;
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
  perform private.write_audit(
    'document.status_change',
    'document',
    p_id,
    jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', v_title,
      'from', v_status,
      'to', v_next
    )
  );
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
  v_doc_no bigint;
  v_title text;
begin
  if private.require_staff() <> 'admin' then
    raise exception 'Only the Admin Dept reviews documents.';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Say why it is declined.';
  end if;
  select status, doc_no, title into v_status, v_doc_no, v_title
  from public.documents where id = p_id for update;
  if v_status not in ('in_review', 'validating') then
    raise exception 'Only documents in review or validating can be declined.';
  end if;
  update public.documents set status = 'declined', decline_reason = trim(p_reason) where id = p_id;
  perform private.add_history('document', p_id, 'Declined: ' || trim(p_reason));
  perform private.write_audit(
    'document.status_change',
    'document',
    p_id,
    jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', v_title,
      'from', v_status,
      'to', 'declined',
      'reason', trim(p_reason)
    )
  );
end
$$;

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
  v_doc_no bigint;
  v_title text;
begin
  perform private.require_staff();
  v_dept := private.current_user_department_id();

  select d.status, d.doc_no, d.title, r.id into v_status, v_doc_no, v_title, v_route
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

  perform private.write_audit(
    case when v_name = 'Office of the Chief' then 'document.sign_off' else 'document.approve' end,
    'document',
    p_id,
    jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', v_title,
      'department', v_name
    )
  );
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
  v_doc_no bigint;
  v_title text;
  v_dept_name text;
begin
  perform private.require_staff();
  v_dept := private.current_user_department_id();
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Say what the sender needs to fix.';
  end if;

  select d.status, d.doc_no, d.title, r.id into v_status, v_doc_no, v_title, v_route
  from public.documents d
  join public.document_routes r on r.document_id = d.id
  where d.id = p_id
  for update of d;
  select id, department_id into v_stop, v_stop_dept
  from public.document_route_stops where route_id = v_route and state = 'current';
  if v_status is distinct from 'on_route' or v_stop_dept is distinct from v_dept then
    raise exception 'This document is not waiting for your department.';
  end if;

  select name into v_dept_name from public.departments where id = v_dept;
  update public.document_route_stops
  set state = 'returned', acted_by = auth.uid(), acted_at = now(), note = trim(p_reason)
  where id = v_stop;
  update public.documents set status = 'returned', decline_reason = trim(p_reason) where id = p_id;
  perform private.add_history(
    'document', p_id,
    'Returned by ' || private.stop_label(v_dept_name) || ': ' || trim(p_reason)
  );
  perform private.write_audit(
    'document.return',
    'document',
    p_id,
    jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', v_title,
      'department', v_dept_name,
      'reason', trim(p_reason)
    )
  );
end
$$;

create or replace function public.resend_document(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_status text;
  v_doc_no bigint;
  v_title text;
  v_route uuid;
begin
  perform private.require_staff();
  select d.department_id, d.status, d.doc_no, d.title, r.id into v_owner, v_status, v_doc_no, v_title, v_route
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
  perform private.write_audit(
    'document.resend',
    'document',
    p_id,
    jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', v_title
    )
  );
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
  v_doc_no bigint;
  v_title text;
begin
  perform private.require_staff();
  select department_id, status, doc_no, title into v_owner, v_status, v_doc_no, v_title
  from public.documents where id = p_id for update;
  if v_owner is distinct from private.current_user_department_id() then
    raise exception 'Only the department that sent it can mark it printed.';
  end if;
  if v_status <> 'ready' then
    raise exception 'Only a document that is ready to print can be marked printed.';
  end if;
  update public.documents set status = 'printed' where id = p_id;
  perform private.add_history('document', p_id, 'Printed');
  perform private.write_audit(
    'document.printed',
    'document',
    p_id,
    jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', v_title
    )
  );
end
$$;

create or replace function public.issue_document(
  p_type text,
  p_title text,
  p_ref_no text,
  p_notes text,
  p_file_path text,
  p_file_name text,
  p_mime text,
  p_size bigint,
  p_to text[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := private.require_staff();
  v_dept uuid := private.current_user_department_id();
  v_doc uuid;
  v_doc_no bigint;
  v_name text;
  v_to uuid;
  v_all int;
begin
  if v_role <> 'chief' then
    raise exception 'Only the Chief of Police issues memos and orders.';
  end if;
  if p_type not in ('memorandum', 'special_order', 'directive') then
    raise exception 'Issue a memorandum, a special order or a directive.';
  end if;
  if coalesce(trim(p_title), '') = '' then
    raise exception 'Give it a title.';
  end if;
  if coalesce(cardinality(p_to), 0) = 0 then
    raise exception 'Pick at least one department.';
  end if;
  if (select count(distinct n) from unnest(p_to) as n) <> cardinality(p_to) then
    raise exception 'A department is listed twice.';
  end if;
  if coalesce(p_file_path, '') = '' or split_part(p_file_path, '/', 1) <> v_dept::text then
    raise exception 'Upload the file again and retry.';
  end if;

  insert into public.documents (
    type, title, ref_no, notes, department_id, status, file_path, file_name, mime, size_bytes, uploaded_by
  )
  values (
    p_type, trim(p_title), coalesce(trim(p_ref_no), ''), coalesce(trim(p_notes), ''), v_dept, 'released',
    p_file_path, coalesce(p_file_name, ''), coalesce(p_mime, ''), greatest(coalesce(p_size, 0), 0), auth.uid()
  )
  returning id, doc_no into v_doc, v_doc_no;

  foreach v_name in array p_to loop
    select id into v_to from public.departments where name = v_name and not is_office;
    if v_to is null then
      raise exception 'Unknown department: %', v_name;
    end if;
    insert into public.document_recipients (document_id, department_id) values (v_doc, v_to);
  end loop;

  select count(*) into v_all from public.departments where not is_office;
  perform private.add_history(
    'document', v_doc,
    case
      when cardinality(p_to) = v_all then 'Issued to all departments'
      else 'Issued to ' || (select string_agg(n, ', ' order by o) from unnest(p_to) with ordinality as t(n, o))
    end
  );
  perform private.write_audit(
    'document.issue',
    'document',
    v_doc,
    jsonb_strip_nulls(jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', trim(p_title),
      'ref_no', nullif(trim(coalesce(p_ref_no, '')), ''),
      'to_departments', to_jsonb(p_to)
    ))
  );
  return v_doc;
end
$$;

create or replace function public.acknowledge_document(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dept uuid := private.current_user_department_id();
  v_name text;
  v_doc_no bigint;
  v_title text;
begin
  perform private.require_staff();
  update public.document_recipients
  set acknowledged_at = now(), acknowledged_by = auth.uid()
  where document_id = p_id and department_id = v_dept and acknowledged_at is null;
  if not found then
    if private.is_doc_recipient(p_id) then
      return;
    end if;
    raise exception 'This was not issued to your department.';
  end if;
  select name into v_name from public.departments where id = v_dept;
  select doc_no, title into v_doc_no, v_title from public.documents where id = p_id;
  perform private.add_history('document', p_id, 'Acknowledged by ' || v_name);
  update public.documents set updated_at = now() where id = p_id;
  perform private.write_audit(
    'document.acknowledge',
    'document',
    p_id,
    jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', v_title,
      'department', v_name
    )
  );
end
$$;

-- ---------------------------------------------------------------------------
-- 5. Wire private.write_audit(...) into existing Request RPCs (006)
-- ---------------------------------------------------------------------------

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
  v_req_no bigint;
begin
  if v_role = 'chief' then
    raise exception 'The Chief''s account cannot file document requests.';
  end if;

  select id into v_to from public.departments
  where name = coalesce(nullif(trim(p_to), ''), 'Admin Dept') and is_office = false;
  if v_to is null then
    raise exception 'Pick the department to ask.';
  end if;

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
  returning id, req_no into v_id, v_req_no;
  perform private.add_history('document_request', v_id, coalesce(nullif(trim(p_note), ''), 'Sent request'));
  perform private.write_audit(
    'request.create',
    'document_request',
    v_id,
    jsonb_build_object(
      'req_code', private.req_code(v_req_no),
      'title', trim(p_title),
      'department', (select name from public.departments where id = v_from),
      'to_department', (select name from public.departments where id = v_to)
    )
  );
  return v_id;
end
$$;

create or replace function public.start_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req_no bigint;
  v_title text;
begin
  if private.require_asked(p_id) <> 'pending' then
    raise exception 'This request has already moved on. Refresh to see its status.';
  end if;
  update public.document_requests
  set status = 'in_progress'
  where id = p_id
  returning req_no, item_requested into v_req_no, v_title;
  perform private.add_history('document_request', p_id, 'Started preparing');
  perform private.write_audit(
    'request.start',
    'document_request',
    p_id,
    jsonb_build_object(
      'req_code', private.req_code(v_req_no),
      'title', v_title
    )
  );
end
$$;

create or replace function public.release_request(p_id uuid, p_document_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doc_no bigint;
  v_doc_dept uuid;
  v_req_no bigint;
  v_title text;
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
  where id = p_id
  returning req_no, item_requested into v_req_no, v_title;
  perform private.add_history(
    'document_request', p_id,
    case when p_document_id is null then 'Released physically' else 'Released with ' || private.doc_code(v_doc_no) end
  );
  perform private.write_audit(
    'request.release',
    'document_request',
    p_id,
    jsonb_strip_nulls(jsonb_build_object(
      'req_code', private.req_code(v_req_no),
      'title', v_title,
      'doc_code', case when p_document_id is null then null else private.doc_code(v_doc_no) end,
      'note', case when p_document_id is null then 'Released physically' else null end
    ))
  );
end
$$;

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
  v_doc_no bigint;
  v_doc_title text := coalesce(nullif(trim(p_title), ''), 'Released document');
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
    p_type, v_doc_title, coalesce(trim(p_ref_no), ''), '', v_dept,
    'released', p_file_path, coalesce(p_file_name, ''), coalesce(p_mime, ''), greatest(coalesce(p_size, 0), 0), auth.uid()
  )
  returning id, doc_no into v_doc, v_doc_no;
  perform private.add_history('document', v_doc, 'Uploaded and released for ' || private.req_code(v_req_no));
  perform private.write_audit(
    'document.upload',
    'document',
    v_doc,
    jsonb_strip_nulls(jsonb_build_object(
      'doc_code', private.doc_code(v_doc_no),
      'title', v_doc_title,
      'file_name', nullif(coalesce(p_file_name, ''), ''),
      'req_code', private.req_code(v_req_no),
      'status', 'released',
      'department', (select name from public.departments where id = v_dept)
    ))
  );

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
declare
  v_req_no bigint;
  v_title text;
begin
  if private.require_asked(p_id) not in ('pending', 'in_progress') then
    raise exception 'This request is already closed.';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Say why it is declined.';
  end if;
  update public.document_requests
  set status = 'declined', decline_reason = trim(p_reason)
  where id = p_id
  returning req_no, item_requested into v_req_no, v_title;
  perform private.add_history('document_request', p_id, 'Declined: ' || trim(p_reason));
  perform private.write_audit(
    'request.decline',
    'document_request',
    p_id,
    jsonb_build_object(
      'req_code', private.req_code(v_req_no),
      'title', v_title,
      'reason', trim(p_reason)
    )
  );
end
$$;

-- ---------------------------------------------------------------------------
-- 6. Wire private.write_audit(...) into Messages RPC (007, metadata only)
-- ---------------------------------------------------------------------------

create or replace function public.send_message(
  p_to text,
  p_body text,
  p_documents uuid[] default '{}',
  p_files jsonb default '[]'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := private.require_staff();
  v_dept uuid := private.current_user_department_id();
  v_to uuid;
  v_to_name text;
  v_thread uuid;
  v_msg uuid;
  v_at timestamptz := clock_timestamp();
  v_doc uuid;
  v_file jsonb;
begin
  select id, name into v_to, v_to_name from public.departments where name = p_to;
  if v_to is null or v_to = v_dept then
    raise exception 'Pick a department to message.';
  end if;
  if coalesce(trim(p_body), '') = ''
     and coalesce(cardinality(p_documents), 0) = 0
     and coalesce(jsonb_array_length(p_files), 0) = 0 then
    raise exception 'Write a message or attach something.';
  end if;

  v_thread := private.thread_between(v_dept, v_to);
  insert into public.messages (thread_id, sender_dept_id, sender_user_id, sender_name, body, created_at)
  values (v_thread, v_dept, auth.uid(), private.current_actor_name(), coalesce(trim(p_body), ''), v_at)
  returning id into v_msg;

  foreach v_doc in array coalesce(p_documents, '{}') loop
    if v_role not in ('admin', 'chief') and not exists (
      select 1 from public.documents d
      where d.id = v_doc
        and (
          d.department_id = v_dept
          or exists (
            select 1 from public.document_requests r
            where r.released_document_id = d.id and r.department_id = v_dept
          )
        )
    ) then
      raise exception 'You can only share your department''s documents and ones released to you.';
    end if;
    insert into public.message_attachments (message_id, kind, document_id) values (v_msg, 'document', v_doc);
    perform private.add_history('document', v_doc, 'Shared with ' || v_to_name || ' in Messages');
  end loop;

  for v_file in select * from jsonb_array_elements(coalesce(p_files, '[]')) loop
    if split_part(v_file->>'path', '/', 1) <> v_dept::text then
      raise exception 'Attach the file again and retry.';
    end if;
    insert into public.message_attachments (message_id, kind, file_path, file_name, mime, size_bytes)
    values (
      v_msg, 'file', v_file->>'path', coalesce(v_file->>'name', ''), coalesce(v_file->>'mime', ''),
      greatest(coalesce((v_file->>'size')::bigint, 0), 0)
    );
  end loop;

  perform private.mark_read(v_thread, v_dept, v_at);
  -- Log metadata only (never message body text) to keep chat contents out of the station-wide log.
  perform private.write_audit(
    'message.send',
    'message',
    v_msg,
    jsonb_strip_nulls(jsonb_build_object(
      'department', (select name from public.departments where id = v_dept),
      'to_department', v_to_name,
      'documents_attached', nullif(coalesce(cardinality(p_documents), 0), 0),
      'files_attached', nullif(coalesce(jsonb_array_length(p_files), 0), 0)
    ))
  );
  return v_msg;
end
$$;
