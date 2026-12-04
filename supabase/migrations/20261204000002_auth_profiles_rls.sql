-- MEI EcoTrack — Migration 000002: Auth Profile Triggers, Role Guards & Profiles RLS
-- Non-destructive & idempotent for Supabase PostgreSQL

-- Generic updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Helper: read current authenticated user's trusted role without RLS recursion
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated;

-- Trigger: automatically create a Student profile on public signup.
-- SECURITY: Always force role = 'student' regardless of client-supplied metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    email,
    role,
    department,
    register_number,
    year_of_study,
    is_active
  )
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    'student',
    nullif(trim(new.raw_user_meta_data ->> 'department'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'register_number'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'year_of_study'), ''),
    true
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger: prevent non-admin role/active escalation and audit admin role changes
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() <> 'admin' then
    if new.role is distinct from old.role then
      raise exception 'Unauthorized: role cannot be modified by non-admin users';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Unauthorized: account status cannot be modified by non-admin users';
    end if;
  end if;

  if new.role is distinct from old.role then
    insert into public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      auth.uid(),
      'user_role_changed',
      'profile',
      new.id,
      jsonb_build_object('from_role', old.role, 'to_role', new.role)
    );
  end if;

  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.guard_profile_update() from public;

drop trigger if exists trg_profiles_prevent_escalation on public.profiles;
drop trigger if exists trg_profiles_guard_update on public.profiles;
create trigger trg_profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Profiles RLS Policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin"
  on public.profiles
  for select
  to authenticated
  using (public.current_user_role() = 'admin');

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles
  for update
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');
