-- MEI EcoTrack — Migration 000004: Complete RLS Policies, 3 Private Storage Buckets & Realtime
-- Non-destructive & idempotent for Supabase PostgreSQL

-- Helper: check if current authenticated staff is actively assigned to a report
create or replace function public.is_staff_assigned_to_report(target_report_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_assignments sa
    where sa.report_id = target_report_id
      and sa.staff_id = auth.uid()
      and sa.assignment_status <> 'cancelled'
  );
$$;

revoke all on function public.is_staff_assigned_to_report(uuid) from public;
grant execute on function public.is_staff_assigned_to_report(uuid) to authenticated;

-- ============================================================================
-- 1. BUILDINGS & CAMPUS ZONES POLICIES
-- ============================================================================
drop policy if exists "buildings_select_active_or_admin" on public.buildings;
create policy "buildings_select_active_or_admin"
  on public.buildings
  for select
  to authenticated
  using (is_active = true or public.current_user_role() = 'admin');

drop policy if exists "buildings_admin_insert" on public.buildings;
create policy "buildings_admin_insert"
  on public.buildings
  for insert
  to authenticated
  with check (public.current_user_role() = 'admin');

drop policy if exists "buildings_admin_update" on public.buildings;
create policy "buildings_admin_update"
  on public.buildings
  for update
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

drop policy if exists "buildings_admin_delete" on public.buildings;
create policy "buildings_admin_delete"
  on public.buildings
  for delete
  to authenticated
  using (public.current_user_role() = 'admin');

drop policy if exists "campus_zones_select_active_or_admin" on public.campus_zones;
create policy "campus_zones_select_active_or_admin"
  on public.campus_zones
  for select
  to authenticated
  using (is_active = true or public.current_user_role() = 'admin');

drop policy if exists "campus_zones_admin_insert" on public.campus_zones;
create policy "campus_zones_admin_insert"
  on public.campus_zones
  for insert
  to authenticated
  with check (public.current_user_role() = 'admin');

drop policy if exists "campus_zones_admin_update" on public.campus_zones;
create policy "campus_zones_admin_update"
  on public.campus_zones
  for update
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

drop policy if exists "campus_zones_admin_delete" on public.campus_zones;
create policy "campus_zones_admin_delete"
  on public.campus_zones
  for delete
  to authenticated
  using (public.current_user_role() = 'admin');

-- ============================================================================
-- 2. REPORTS POLICIES
-- ============================================================================
drop policy if exists "reports_select_by_role" on public.reports;
create policy "reports_select_by_role"
  on public.reports
  for select
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or student_id = auth.uid()
    or (
      public.current_user_role() = 'staff'
      and public.is_staff_assigned_to_report(id)
    )
  );

drop policy if exists "reports_insert_student_or_admin" on public.reports;
create policy "reports_insert_student_or_admin"
  on public.reports
  for insert
  to authenticated
  with check (
    student_id = auth.uid()
    and status = 'pending'
    and public.current_user_role() in ('student', 'admin')
  );

drop policy if exists "reports_update_staff_or_admin" on public.reports;
create policy "reports_update_staff_or_admin"
  on public.reports
  for update
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'staff'
      and public.is_staff_assigned_to_report(id)
    )
  )
  with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'staff'
      and public.is_staff_assigned_to_report(id)
    )
  );

drop policy if exists "reports_delete_admin" on public.reports;
create policy "reports_delete_admin"
  on public.reports
  for delete
  to authenticated
  using (public.current_user_role() = 'admin');

-- ============================================================================
-- 3. REPORT IMAGES POLICIES
-- ============================================================================
drop policy if exists "report_images_select_authorized" on public.report_images;
create policy "report_images_select_authorized"
  on public.report_images
  for select
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or uploaded_by = auth.uid()
    or exists (
      select 1 from public.reports r
      where r.id = report_images.report_id
        and (r.student_id = auth.uid() or public.is_staff_assigned_to_report(r.id))
    )
  );

drop policy if exists "report_images_insert_authorized" on public.report_images;
create policy "report_images_insert_authorized"
  on public.report_images
  for insert
  to authenticated
  with check (
    uploaded_by = auth.uid()
    and (
      public.current_user_role() = 'admin'
      or (
        image_type = 'before'
        and exists (
          select 1 from public.reports r
          where r.id = report_images.report_id and r.student_id = auth.uid()
        )
      )
      or (
        image_type = 'after'
        and public.current_user_role() = 'staff'
        and public.is_staff_assigned_to_report(report_id)
      )
    )
  );

-- ============================================================================
-- 4. REPORT STATUS HISTORY POLICIES (Immutable to ordinary users)
-- ============================================================================
drop policy if exists "status_history_select_authorized" on public.report_status_history;
create policy "status_history_select_authorized"
  on public.report_status_history
  for select
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.reports r
      where r.id = report_status_history.report_id
        and (r.student_id = auth.uid() or public.is_staff_assigned_to_report(r.id))
    )
  );

-- ============================================================================
-- 5. STAFF ASSIGNMENTS POLICIES, GUARD & NOTIFICATION TRIGGER
-- ============================================================================
create or replace function public.guard_staff_assignment_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() <> 'admin' then
    if new.report_id is distinct from old.report_id
      or new.staff_id is distinct from old.staff_id
      or new.assigned_by is distinct from old.assigned_by
      or new.assigned_at is distinct from old.assigned_at then
      raise exception 'Unauthorized: staff cannot modify assignment ownership';
    end if;
    if new.assignment_status = 'cancelled' then
      raise exception 'Unauthorized: only admin can cancel assignments';
    end if;
  end if;

  if new.assignment_status is distinct from old.assignment_status then
    if new.assignment_status = 'accepted' and new.accepted_at is null then
      new.accepted_at = now();
    elsif new.assignment_status = 'in_progress' and new.started_at is null then
      new.started_at = now();
    elsif new.assignment_status = 'completed' and new.completed_at is null then
      new.completed_at = now();
    end if;
  end if;

  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.guard_staff_assignment_update() from public;

drop trigger if exists trg_staff_assignments_guard on public.staff_assignments;
create trigger trg_staff_assignments_guard
  before update on public.staff_assignments
  for each row execute function public.guard_staff_assignment_update();

create or replace function public.on_staff_assignment_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    new.assigned_by,
    'staff_assigned',
    'staff_assignment',
    new.id,
    jsonb_build_object('report_id', new.report_id, 'staff_id', new.staff_id)
  );

  insert into public.notifications (user_id, title, message, notification_type, related_report_id)
  values (
    new.staff_id,
    'New Cleaning Task Assigned',
    'You have been assigned a new campus waste report. Open Tasks to review location and photo.',
    'task_assigned',
    new.report_id
  );

  return new;
end;
$$;

revoke all on function public.on_staff_assignment_created() from public;

drop trigger if exists trg_staff_assignment_created on public.staff_assignments;
create trigger trg_staff_assignment_created
  after insert on public.staff_assignments
  for each row execute function public.on_staff_assignment_created();

drop policy if exists "assignments_select_staff_or_admin" on public.staff_assignments;
create policy "assignments_select_staff_or_admin"
  on public.staff_assignments
  for select
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or staff_id = auth.uid()
  );

drop policy if exists "assignments_insert_admin" on public.staff_assignments;
create policy "assignments_insert_admin"
  on public.staff_assignments
  for insert
  to authenticated
  with check (public.current_user_role() = 'admin');

drop policy if exists "assignments_update_staff_or_admin" on public.staff_assignments;
create policy "assignments_update_staff_or_admin"
  on public.staff_assignments
  for update
  to authenticated
  using (public.current_user_role() = 'admin' or staff_id = auth.uid())
  with check (public.current_user_role() = 'admin' or staff_id = auth.uid());

drop policy if exists "assignments_delete_admin" on public.staff_assignments;
create policy "assignments_delete_admin"
  on public.staff_assignments
  for delete
  to authenticated
  using (public.current_user_role() = 'admin');

-- ============================================================================
-- 6. NOTIFICATIONS POLICIES
-- ============================================================================
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "notifications_insert_admin" on public.notifications;
create policy "notifications_insert_admin"
  on public.notifications
  for insert
  to authenticated
  with check (public.current_user_role() = 'admin');

-- ============================================================================
-- 7. REPORT COMMENTS POLICIES
-- ============================================================================
drop policy if exists "comments_select_authorized" on public.report_comments;
create policy "comments_select_authorized"
  on public.report_comments
  for select
  to authenticated
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.reports r
      where r.id = report_comments.report_id
        and (r.student_id = auth.uid() or public.is_staff_assigned_to_report(r.id))
    )
  );

drop policy if exists "comments_insert_authorized" on public.report_comments;
create policy "comments_insert_authorized"
  on public.report_comments
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      public.current_user_role() = 'admin'
      or exists (
        select 1 from public.reports r
        where r.id = report_comments.report_id
          and (r.student_id = auth.uid() or public.is_staff_assigned_to_report(r.id))
      )
    )
  );

-- ============================================================================
-- 8. ACTIVITY LOGS POLICIES (Admin Audit Read Only; immutable to all clients)
-- ============================================================================
drop policy if exists "activity_logs_select_admin" on public.activity_logs;
create policy "activity_logs_select_admin"
  on public.activity_logs
  for select
  to authenticated
  using (public.current_user_role() = 'admin');

-- ============================================================================
-- 9. THREE PRIVATE STORAGE BUCKETS & OBJECT POLICIES
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('waste-before-photos', 'waste-before-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('waste-after-photos',  'waste-after-photos',  false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('user-avatars',        'user-avatars',        false, 5242880,  array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Path convention: <uploader_uuid>/<report_uuid_or_avatar>/<filename>

-- Bucket 1: waste-before-photos (Students upload own; Admin/owner/assigned staff read)
drop policy if exists "before_photos_upload" on storage.objects;
create policy "before_photos_upload"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'waste-before-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.current_user_role() in ('student', 'admin')
  );

drop policy if exists "before_photos_read" on storage.objects;
create policy "before_photos_read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'waste-before-photos'
    and (
      public.current_user_role() = 'admin'
      or (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.report_images ri
        join public.reports r on r.id = ri.report_id
        where ri.storage_path = storage.objects.name
          and (r.student_id = auth.uid() or public.is_staff_assigned_to_report(r.id))
      )
    )
  );

-- Bucket 2: waste-after-photos (Staff/Admin upload; Admin/owner/assigned staff read)
drop policy if exists "after_photos_upload" on storage.objects;
create policy "after_photos_upload"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'waste-after-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.current_user_role() in ('staff', 'admin')
  );

drop policy if exists "after_photos_read" on storage.objects;
create policy "after_photos_read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'waste-after-photos'
    and (
      public.current_user_role() = 'admin'
      or (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.report_images ri
        join public.reports r on r.id = ri.report_id
        where ri.storage_path = storage.objects.name
          and (r.student_id = auth.uid() or public.is_staff_assigned_to_report(r.id))
      )
    )
  );

-- Bucket 3: user-avatars (Authenticated user uploads/reads own avatar; Admin reads all)
drop policy if exists "avatars_upload_own" on storage.objects;
create policy "avatars_upload_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'user-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_read_own_or_admin" on storage.objects;
create policy "avatars_read_own_or_admin"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'user-avatars'
    and (
      public.current_user_role() = 'admin'
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- ============================================================================
-- 10. SUPABASE REALTIME PUBLICATION
-- ============================================================================
do $$
declare
  tbl text;
begin
  foreach tbl in array array['reports', 'staff_assignments', 'notifications', 'report_status_history']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
