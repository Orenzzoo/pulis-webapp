-- PULIS — Harden helper functions (004_harden_functions.sql)
-- Run after 003_storage.sql in Supabase SQL Editor.
--
-- Fixes Supabase security advisor warnings:
-- 1. The RLS helper functions from 002_rls.sql lived in `public`, so anyone (even signed out)
--    could call them through /rest/v1/rpc/... and, for example, learn which department owns a
--    document. They move to a `private` schema the API does not expose. Policies point at the
--    functions themselves (not their names), so every policy keeps working unchanged.
-- 2. set_updated_at() had no fixed search_path.

create schema if not exists private;

-- Policies run as the caller, so signed-in and signed-out users still need to reach the schema.
-- This does not expose it: only schemas listed in the API settings are reachable over REST.
grant usage on schema private to anon, authenticated, service_role;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'current_user_role()',
    'current_user_department_id()',
    'is_active_user()',
    'document_department_id(uuid)',
    'is_dept_on_document_route(uuid)'
  ] loop
    -- Skip any function already moved, so the file can be run twice.
    if to_regprocedure('public.' || fn) is not null then
      execute format('alter function public.%s set schema private', fn);
    end if;
  end loop;
end
$$;

-- This one called current_user_department_id() by its public name; point it at the new home.
-- create or replace keeps the same function, so the policies that use it are unaffected.
create or replace function private.is_dept_on_document_route(p_document_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.document_routes r
    join public.document_route_stops s on s.route_id = r.id
    where r.document_id = p_document_id
      and s.department_id = private.current_user_department_id()
  )
$$;

-- The other helpers already name every table with its schema, so an empty search_path is safe.
alter function private.current_user_role() set search_path = '';
alter function private.current_user_department_id() set search_path = '';
alter function private.is_active_user() set search_path = '';
alter function private.document_department_id(uuid) set search_path = '';

alter function public.set_updated_at() set search_path = '';
