-- PULIS — Live messages (007_messages_live.sql)
-- Run after 006_requests_between_departments.sql in Supabase SQL Editor.
--
-- One conversation per pair of departments (the Chief's office included). Everyone in either
-- department reads and writes it. Messages are sent through send_message(), which checks the
-- sender, attaches files and documents, and logs every shared document in its history.

-- ---------------------------------------------------------------------------
-- 1. Who sent it, as shown in the chat ("PSSg Admin Staff")
-- ---------------------------------------------------------------------------
alter table public.messages add column if not exists sender_name text not null default '';
create index if not exists messages_thread_created_idx on public.messages (thread_id, created_at);

-- ---------------------------------------------------------------------------
-- 2. Read access. Writes only go through the functions below.
-- ---------------------------------------------------------------------------
drop policy if exists message_threads_scoped on public.message_threads;
create policy message_threads_read_scoped on public.message_threads
for select using (
  private.is_active_user()
  and private.current_user_role() <> 'sysadmin'
  and private.current_user_department_id() in (dept_a_id, dept_b_id)
);

drop policy if exists messages_insert_scoped on public.messages;
drop policy if exists message_attachments_insert_scoped on public.message_attachments;

-- Both sides see when the other last read the conversation ("Seen").
drop policy if exists thread_reads_scoped on public.thread_reads;
create policy thread_reads_read_scoped on public.thread_reads
for select using (exists (select 1 from public.message_threads t where t.id = thread_reads.thread_id));

-- A document shared in a conversation can be opened by both departments in it.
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
    )
  )
);

-- ---------------------------------------------------------------------------
-- 3. Attached files: readable only by the two departments in the conversation
-- ---------------------------------------------------------------------------
drop policy if exists message_attachments_bucket_read on storage.objects;
create policy message_attachments_bucket_read on storage.objects
for select to authenticated using (
  bucket_id = 'message-attachments'
  and (
    owner_id = (select auth.uid())::text
    or exists (select 1 from public.message_attachments a where a.file_path = storage.objects.name)
  )
);

-- Upload only into your own department's folder: "<department id>/<random>/<file name>".
drop policy if exists message_attachments_bucket_insert on storage.objects;
create policy message_attachments_bucket_insert on storage.objects
for insert to authenticated with check (
  bucket_id = 'message-attachments'
  and private.is_active_user()
  and private.current_user_role() <> 'sysadmin'
  and (storage.foldername(name))[1] = private.current_user_department_id()::text
);

-- ---------------------------------------------------------------------------
-- 4. Functions
-- ---------------------------------------------------------------------------

-- The conversation between two departments, created on first use.
create or replace function private.thread_between(p_a uuid, p_b uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.message_threads (dept_a_id, dept_b_id)
  values (least(p_a, p_b), greatest(p_a, p_b))
  on conflict (dept_a_id, dept_b_id) do nothing;
  select id into v_id from public.message_threads
  where dept_a_id = least(p_a, p_b) and dept_b_id = greatest(p_a, p_b);
  return v_id;
end
$$;

-- Marks the conversation read for the caller's department up to p_at.
create or replace function private.mark_read(p_thread uuid, p_dept uuid, p_at timestamptz)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.thread_reads (thread_id, department_id, last_read_at)
  values (p_thread, p_dept, p_at)
  on conflict (thread_id, department_id)
  do update set last_read_at = greatest(public.thread_reads.last_read_at, excluded.last_read_at);
$$;

-- p_documents: documents to share (uuids). Admin and the Chief can share any document; other
-- departments their own uploads and documents released to their requests.
-- p_files: [{ "path": "<own department id>/...", "name": "...", "mime": "...", "size": 123 }],
-- already uploaded to the message-attachments bucket.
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

  -- Sending counts as reading: the sender's side is caught up.
  perform private.mark_read(v_thread, v_dept, v_at);
  return v_msg;
end
$$;

-- Opening a conversation marks what the other department sent as read.
create or replace function public.mark_thread_read(p_with text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dept uuid;
  v_other uuid;
  v_thread uuid;
begin
  perform private.require_staff();
  v_dept := private.current_user_department_id();
  select id into v_other from public.departments where name = p_with;
  select id into v_thread from public.message_threads
  where dept_a_id = least(v_dept, v_other) and dept_b_id = greatest(v_dept, v_other);
  if v_thread is not null then
    perform private.mark_read(v_thread, v_dept, clock_timestamp());
  end if;
end
$$;

revoke execute on function public.send_message(text, text, uuid[], jsonb) from public, anon;
grant execute on function public.send_message(text, text, uuid[], jsonb) to authenticated;
revoke execute on function public.mark_thread_read(text) from public, anon;
grant execute on function public.mark_thread_read(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Live updates: new messages and "Seen"
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'thread_reads') then
    alter publication supabase_realtime add table public.thread_reads;
  end if;
end
$$;
