-- The Chief of Police issues memos and orders to departments, apart from announcements.
-- An issued document goes out already released, to the departments the Chief picks; each of them
-- can see it and mark it acknowledged. Everything is logged in record_history.

-- ---------------------------------------------------------------------------
-- 1. Who a document was issued to, and who acknowledged it
-- ---------------------------------------------------------------------------

create table if not exists public.document_recipients (
  document_id uuid not null references public.documents(id) on delete cascade,
  department_id uuid not null references public.departments(id),
  acknowledged_at timestamptz,
  acknowledged_by uuid references public.profiles(id),
  primary key (document_id, department_id)
);

create index if not exists idx_document_recipients_department on public.document_recipients(department_id);

alter table public.document_recipients enable row level security;

-- Security definer, so the documents policy can ask it without the two policies calling each
-- other (which Postgres rejects as infinite recursion).
create or replace function private.is_doc_recipient(p_document uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.document_recipients r
    where r.document_id = p_document
      and r.department_id = private.current_user_department_id()
  )
$$;

revoke all on function private.is_doc_recipient(uuid) from public, anon;
grant execute on function private.is_doc_recipient(uuid) to authenticated;

-- Admin and the Chief see every recipient list; a department sees the list of anything issued
-- to it, so it knows who else got it. Writes only through the functions below.
drop policy if exists document_recipients_read_scoped on public.document_recipients;
create policy document_recipients_read_scoped on public.document_recipients
for select using (
  private.current_user_role() in ('admin', 'chief')
  or (private.current_user_role() <> 'sysadmin' and private.is_doc_recipient(document_id))
);

-- Documents: everything from 007, plus whatever was issued to your department.
drop policy if exists documents_read_scoped on public.documents;
create policy documents_read_scoped on public.documents
for select using (
  private.current_user_role() in ('admin', 'chief')
  or (
    private.current_user_role() <> 'sysadmin'
    and (
      department_id = private.current_user_department_id()
      or private.is_dept_on_document_route(id)
      or exists (
        select 1 from public.document_requests req
        where req.released_document_id = documents.id
          and req.department_id = private.current_user_department_id()
      )
      or exists (select 1 from public.message_attachments a where a.document_id = documents.id)
      or private.is_doc_recipient(id)
    )
  )
);

-- ---------------------------------------------------------------------------
-- 2. Issue a memo or order (Chief only)
-- ---------------------------------------------------------------------------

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
  returning id into v_doc;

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
  return v_doc;
end
$$;

-- ---------------------------------------------------------------------------
-- 3. A department acknowledges what was issued to it
-- ---------------------------------------------------------------------------

create or replace function public.acknowledge_document(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dept uuid := private.current_user_department_id();
  v_name text;
begin
  perform private.require_staff();
  update public.document_recipients
  set acknowledged_at = now(), acknowledged_by = auth.uid()
  where document_id = p_id and department_id = v_dept and acknowledged_at is null;
  if not found then
    if private.is_doc_recipient(p_id) then
      return; -- already acknowledged
    end if;
    raise exception 'This was not issued to your department.';
  end if;
  select name into v_name from public.departments where id = v_dept;
  perform private.add_history('document', p_id, 'Acknowledged by ' || v_name);
  update public.documents set updated_at = now() where id = p_id;
end
$$;

revoke all on function public.issue_document(text, text, text, text, text, text, text, bigint, text[]) from public, anon;
revoke all on function public.acknowledge_document(uuid) from public, anon;
grant execute on function public.issue_document(text, text, text, text, text, text, text, bigint, text[]) to authenticated;
grant execute on function public.acknowledge_document(uuid) to authenticated;
