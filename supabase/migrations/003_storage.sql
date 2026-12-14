-- PULIS — Supabase Storage buckets & policies (003_storage.sql)
-- Private buckets only: files are never publicly readable without a valid session.
-- Run after 002_rls.sql in Supabase SQL Editor.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'documents',
    'documents',
    false,
    26214400, -- 25 MB
    array[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'message-attachments',
    'message-attachments',
    false,
    26214400, -- 25 MB
    array[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  )
on conflict (id) do nothing;

-- Operational staff (everyone except sysadmin) can upload and read private files.
-- No DELETE policy: files are archived, never erased (team ruling #5).

create policy "documents_bucket_read" on storage.objects
  for select using (
    bucket_id = 'documents'
    and public.is_active_user()
    and public.current_user_role() <> 'sysadmin'
  );

create policy "documents_bucket_insert" on storage.objects
  for insert with check (
    bucket_id = 'documents'
    and public.is_active_user()
    and public.current_user_role() <> 'sysadmin'
  );

create policy "message_attachments_bucket_read" on storage.objects
  for select using (
    bucket_id = 'message-attachments'
    and public.is_active_user()
    and public.current_user_role() <> 'sysadmin'
  );

create policy "message_attachments_bucket_insert" on storage.objects
  for insert with check (
    bucket_id = 'message-attachments'
    and public.is_active_user()
    and public.current_user_role() <> 'sysadmin'
  );
