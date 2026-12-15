-- PULIS — Private Chief sign-off signatures (015_user_signatures.sql)
-- 1. Store Chief's reusable sign-off signature PNG in a private own-row table
--    (never on public.profiles, which every active user can read).
-- 2. Seal direct browser writes via RLS: SELECT is restricted to own row for role = 'chief';
--    writes go through public.save_user_signature() with audit_log tracking.

create table if not exists public.user_signatures (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  signature_data text not null check (
    signature_data like 'data:image/png;base64,%'
    and char_length(signature_data) <= 524288
  ),
  updated_at timestamptz not null default now()
);

alter table public.user_signatures enable row level security;

drop policy if exists "user_signatures_read_own_chief" on public.user_signatures;
create policy "user_signatures_read_own_chief" on public.user_signatures
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    and (select private.current_user_role()) = 'chief'
  );

create or replace function public.save_user_signature(p_signature_data text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := private.current_user_role();
  v_username text;
  v_dept_name text;
begin
  if v_uid is null or v_role is null then
    raise exception 'Sign in again to continue.';
  end if;
  if v_role <> 'chief' then
    raise exception 'Only the Chief of Police can save a signature.';
  end if;
  if p_signature_data is null or p_signature_data not like 'data:image/png;base64,%' then
    raise exception 'Draw a valid PNG signature first.';
  end if;
  if char_length(p_signature_data) > 524288 then
    raise exception 'Signature image is too large. Clear and redraw it.';
  end if;

  insert into public.user_signatures (user_id, signature_data, updated_at)
  values (v_uid, p_signature_data, now())
  on conflict (user_id) do update
    set signature_data = excluded.signature_data,
        updated_at = now();

  select p.username, d.name
  into v_username, v_dept_name
  from public.profiles p
  left join public.departments d on d.id = p.department_id
  where p.id = v_uid;

  perform private.write_audit(
    'profile.signature_saved',
    'profile',
    v_uid,
    jsonb_strip_nulls(jsonb_build_object(
      'username', v_username,
      'department', v_dept_name
    ))
  );
end
$$;

revoke all on function public.save_user_signature(text) from public, anon;
grant execute on function public.save_user_signature(text) to authenticated;
