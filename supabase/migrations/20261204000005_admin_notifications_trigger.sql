-- MEI EcoTrack — Migration 000005: Admin Realtime Notification Triggers
-- Non-destructive & idempotent for Supabase PostgreSQL

create or replace function public.notify_admins_on_report_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  admin_record record;
  notif_title text;
  notif_msg text;
begin
  if tg_op = 'INSERT' then
    notif_title := 'New Report ' || new.report_number;
    notif_msg := 'A new waste report requires review.';
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status
    and new.status in ('accepted', 'in_progress', 'completed') then
    notif_title := 'Task ' || new.report_number || ' · ' || replace(new.status, '_', ' ');
    notif_msg := case
      when new.status = 'completed' then 'Cleaning completed and awaiting Admin verification.'
      else 'Cleaning staff updated status to ' || replace(new.status, '_', ' ') || '.'
    end;
  else
    return new;
  end if;

  for admin_record in
    select id from public.profiles where role = 'admin' and is_active = true
  loop
    insert into public.notifications (user_id, title, message, notification_type, related_report_id)
    values (admin_record.id, notif_title, notif_msg, 'admin_alert', new.id);
  end loop;

  return new;
end;
$$;

revoke all on function public.notify_admins_on_report_events() from public;

drop trigger if exists trg_notify_admins_report_events on public.reports;
create trigger trg_notify_admins_report_events
  after insert or update on public.reports
  for each row execute function public.notify_admins_on_report_events();
