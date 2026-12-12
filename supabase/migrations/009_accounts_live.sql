-- PULIS — Live account provisioning hardening (009_accounts_live.sql)
-- Issue #15: route all admin account writes through the `manage-accounts` Edge Function
-- (which syncs auth.users + public.profiles + audit_log) instead of direct browser writes.
--
-- Keeps self-service reads and safe self-updates working for SessionProvider:
-- - `last_login_at` on sign-in
-- - `must_reset = false` after first-login password change
-- - contact info / display name edits (username stays locked so profiles.username never
--   drifts from auth.users.email)

-- ---------------------------------------------------------------------------
-- 1. Helper for locking self-updates on username (non-exposed `private` schema)
-- ---------------------------------------------------------------------------

create or replace function private.current_user_username()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select username
  from public.profiles
  where id = (select auth.uid())
    and is_active = true
$$;

revoke all on function private.current_user_username() from public, anon;
grant execute on function private.current_user_username() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Tighten public.profiles RLS policies
-- ---------------------------------------------------------------------------

-- Remove direct browser admin writes: create/edit/reset/disable must go through
-- the `manage-accounts` Edge Function so auth.users and audit_log stay in sync.
drop policy if exists "profiles_manage_admin" on public.profiles;

drop policy if exists "profiles_read_active" on public.profiles;
create policy "profiles_read_active" on public.profiles
  for select
  to authenticated
  using ((select private.is_active_user()));

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles
  for update
  to authenticated
  using (
    id = (select auth.uid())
    and (select private.is_active_user())
  )
  with check (
    id = (select auth.uid())
    and username = (select private.current_user_username())
    and role = (select private.current_user_role())
    and department_id = (select private.current_user_department_id())
    and is_active = true
  );

-- ---------------------------------------------------------------------------
-- 3. Supporting indexes for accounts and audit_log lookups
-- ---------------------------------------------------------------------------

create index if not exists idx_profiles_department on public.profiles(department_id);
create index if not exists idx_profiles_personnel on public.profiles(personnel_id)
  where personnel_id is not null;
create index if not exists idx_audit_log_entity on public.audit_log(entity, entity_id, created_at desc);
create index if not exists idx_audit_log_action_created on public.audit_log(action text_pattern_ops, created_at desc);
