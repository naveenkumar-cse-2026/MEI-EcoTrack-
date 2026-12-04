-- ============================================================================
-- MEI EcoTrack — ONE-SHOT SAFE REPAIR SCRIPT (Run in Supabase SQL Editor)
-- Fixes:
--   1. Error 42501: "new row violates row-level security policy for table profiles"
--   2. Missing student profiles for existing auth.users accounts
--   3. Unconfirmed email_confirmed_at in auth.users
--   4. Trigger & server-side RPC for automatic student profile provisioning
--
-- SAFE & NON-DESTRUCTIVE:
--   - Preserves all existing users, profiles, roles (admin/staff/student), and data
--   - Keeps RLS strictly enabled on public.profiles
--   - Prevents students from assigning themselves admin or staff roles
-- ============================================================================

-- 1. Confirm all existing unconfirmed users (no email verification links required)
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email_confirmed_at is null;

-- 2. Ensure required columns exist on public.profiles
alter table public.profiles
  add column if not exists year_of_study text,
  add column if not exists phone_number text,
  add column if not exists staff_code text,
  add column if not exists avatar_url text,
  add column if not exists must_change_password boolean not null default false;

-- 3. Backfill missing profiles for existing auth.users (assigns 'student' role only)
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
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(u.email, 'student@mei'), '@', 1)
  ),
  lower(u.email),
  'student',
  nullif(trim(u.raw_user_meta_data ->> 'department'), ''),
  nullif(trim(u.raw_user_meta_data ->> 'register_number'), ''),
  nullif(trim(u.raw_user_meta_data ->> 'year_of_study'), ''),
  true
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
  and u.email is not null
on conflict (id) do nothing;

-- 4. Trusted role helper (avoids RLS recursion)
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

-- 5. Automatic profile creation trigger on new auth.users signup (forces role = 'student')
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
    lower(new.email),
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

-- 6. Prevent non-admin role/active escalation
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

-- 7. Strict RLS Policies on public.profiles (keeps RLS enabled)
alter table public.profiles enable row level security;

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

drop policy if exists "profiles_insert_own_student" on public.profiles;
create policy "profiles_insert_own_student"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and role = 'student'
    and is_active = true
  );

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

-- 8. Server-side RPC for self-healing student profile provisioning
create or replace function public.ensure_student_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
  u_email text;
  u_meta jsonb;
  result_profile public.profiles;
begin
  uid := auth.uid();
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into result_profile from public.profiles where id = uid limit 1;
  if found then
    return result_profile;
  end if;

  select email, raw_user_meta_data
    into u_email, u_meta
  from auth.users
  where id = uid;

  if u_email is null then
    raise exception 'Authenticated user record not found';
  end if;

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
    uid,
    coalesce(nullif(trim(u_meta ->> 'full_name'), ''), split_part(u_email, '@', 1)),
    lower(u_email),
    'student',
    nullif(trim(u_meta ->> 'department'), ''),
    nullif(trim(u_meta ->> 'register_number'), ''),
    nullif(trim(u_meta ->> 'year_of_study'), ''),
    true
  )
  on conflict (id) do nothing;

  select * into result_profile from public.profiles where id = uid limit 1;
  return result_profile;
end;
$$;

revoke all on function public.ensure_student_profile() from public;
grant execute on function public.ensure_student_profile() to authenticated;
