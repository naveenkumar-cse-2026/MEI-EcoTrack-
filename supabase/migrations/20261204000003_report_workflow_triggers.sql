-- MEI EcoTrack — Migration 000003: Report Numbering, Status Workflow, Notifications & Audit Triggers
-- Non-destructive & idempotent for Supabase PostgreSQL

-- 1. updated_at triggers for buildings and campus_zones
drop trigger if exists trg_buildings_updated_at on public.buildings;
create trigger trg_buildings_updated_at
  before update on public.buildings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_campus_zones_updated_at on public.campus_zones;
create trigger trg_campus_zones_updated_at
  before update on public.campus_zones
  for each row execute function public.set_updated_at();

-- 2. Unique human-readable report_number generator (MEI-YYYY-00001)
create sequence if not exists public.report_number_seq start 1;

create or replace function public.generate_report_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  seq_val bigint;
begin
  if new.report_number is null or length(trim(new.report_number)) = 0 then
    seq_val := nextval('public.report_number_seq');
    new.report_number := 'MEI-' || to_char(now(), 'YYYY') || '-' || lpad(seq_val::text, 5, '0');
  end if;
  return new;
end;
$$;

revoke all on function public.generate_report_number() from public;

drop trigger if exists trg_reports_generate_number on public.reports;
create trigger trg_reports_generate_number
  before insert on public.reports
  for each row execute function public.generate_report_number();

-- 3. Validate report status transitions, role permissions, and milestone timestamps
create or replace function public.validate_report_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_role text;
  is_assigned_staff boolean;
begin
  if auth.uid() is null then
    new.updated_at = now();
    return new;
  end if;

  actor_role := public.current_user_role();

  -- Students cannot modify reports or change ownership after submission
  if actor_role = 'student' then
    raise exception 'Unauthorized: students cannot modify submitted reports';
  end if;

  if new.student_id is distinct from old.student_id then
    raise exception 'Unauthorized: report ownership cannot be changed';
  end if;

  -- Cleaning staff can only transition assigned reports: assigned -> accepted -> in_progress -> completed
  if actor_role = 'staff' then
    select exists (
      select 1 from public.staff_assignments sa
      where sa.report_id = old.id
        and sa.staff_id = auth.uid()
        and sa.assignment_status <> 'cancelled'
    ) into is_assigned_staff;

    if not is_assigned_staff then
      raise exception 'Unauthorized: report is not assigned to you';
    end if;

    if new.building_id is distinct from old.building_id
      or new.zone_id is distinct from old.zone_id
      or new.waste_category is distinct from old.waste_category
      or new.description is distinct from old.description
      or new.priority is distinct from old.priority
      or new.rejection_reason is distinct from old.rejection_reason then
      raise exception 'Unauthorized: staff can only update cleaning status';
    end if;

    if new.status is distinct from old.status then
      if not (
        (old.status = 'assigned' and new.status = 'accepted') or
        (old.status = 'accepted' and new.status = 'in_progress') or
        (old.status = 'in_progress' and new.status = 'completed')
      ) then
        raise exception 'Invalid status transition for staff: % -> %', old.status, new.status;
      end if;
    end if;
  end if;

  -- Admin transitions: enforce valid verification/resolution sequence
  if actor_role = 'admin' and new.status is distinct from old.status then
    if new.status in ('verified', 'resolved') and old.status not in ('completed', 'verified') then
      raise exception 'Invalid status transition: work must be completed before %', new.status;
    end if;
  end if;

  -- Automatically maintain lifecycle timestamps
  if new.status is distinct from old.status then
    if new.status = 'assigned' and new.assigned_at is null then
      new.assigned_at = now();
    elsif new.status = 'in_progress' and new.started_at is null then
      new.started_at = now();
    elsif new.status = 'completed' and new.completed_at is null then
      new.completed_at = now();
    elsif new.status = 'verified' and new.verified_at is null then
      new.verified_at = now();
    elsif new.status = 'resolved' and new.resolved_at is null then
      new.resolved_at = now();
    end if;
  end if;

  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.validate_report_update() from public;

drop trigger if exists trg_reports_validate_update on public.reports;
create trigger trg_reports_validate_update
  before update on public.reports
  for each row execute function public.validate_report_update();

-- 4. Automatically record status history, audit logs, and student notifications
create or replace function public.log_report_status_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid;
begin
  actor := coalesce(auth.uid(), new.student_id);

  if tg_op = 'INSERT' then
    insert into public.report_status_history (report_id, previous_status, new_status, changed_by, remarks)
    values (new.id, null, new.status, actor, 'Report submitted');

  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    insert into public.report_status_history (report_id, previous_status, new_status, changed_by, remarks)
    values (
      new.id,
      old.status,
      new.status,
      actor,
      case when new.status = 'rejected' then new.rejection_reason else null end
    );

    insert into public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
    values (
      actor,
      case
        when new.status = 'verified' then 'report_verified'
        when new.status = 'rejected' then 'report_rejected'
        else 'report_status_changed'
      end,
      'report',
      new.id,
      jsonb_build_object(
        'report_number', new.report_number,
        'previous_status', old.status,
        'new_status', new.status
      )
    );

    -- Notify reporting student on key lifecycle milestones
    if new.status in ('assigned', 'in_progress', 'completed', 'verified', 'resolved', 'rejected') then
      insert into public.notifications (user_id, title, message, notification_type, related_report_id)
      values (
        new.student_id,
        'Report ' || new.report_number || ' Updated',
        'Status changed from ' || replace(old.status, '_', ' ') || ' to ' || replace(new.status, '_', ' ') || '.',
        'report_status',
        new.id
      );
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.log_report_status_history() from public;

drop trigger if exists trg_reports_log_history on public.reports;
create trigger trg_reports_log_history
  after insert or update on public.reports
  for each row execute function public.log_report_status_history();

-- 5. Audit building & campus_zone modifications by Admin
create or replace function public.audit_location_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    lower(tg_op) || '_' || tg_table_name,
    tg_table_name,
    coalesce(new.id, old.id),
    case
      when tg_op = 'DELETE' then jsonb_build_object('deleted', true)
      else jsonb_build_object('is_active', new.is_active)
    end
  );
  return coalesce(new, old);
end;
$$;

revoke all on function public.audit_location_changes() from public;

drop trigger if exists trg_buildings_audit on public.buildings;
create trigger trg_buildings_audit
  after insert or update or delete on public.buildings
  for each row execute function public.audit_location_changes();

drop trigger if exists trg_campus_zones_audit on public.campus_zones;
create trigger trg_campus_zones_audit
  after insert or update or delete on public.campus_zones
  for each row execute function public.audit_location_changes();
