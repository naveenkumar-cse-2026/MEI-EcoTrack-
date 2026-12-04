-- MEI EcoTrack — Migration 000007: Fix Student Profile Provisioning & Backfill Existing Accounts
-- Non-destructive & idempotent: preserves all existing users, profiles, roles, and data.

-- 1. Backfill missing profiles for any existing auth.users accounts (assigns 'student' role only)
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

-- 2. Re-verify handle_new_user() trigger on auth.users for all future registrations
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

-- 3. Allow authenticated users to safely insert ONLY their own 'student' profile if missing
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

-- 4. Server-side RPC to safely provision a missing student profile from auth.users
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
