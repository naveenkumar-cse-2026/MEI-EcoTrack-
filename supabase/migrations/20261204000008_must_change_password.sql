-- MEI EcoTrack — Migration 000008: Mandatory First-Login Password Change Support
-- Non-destructive & idempotent

alter table public.profiles
  add column if not exists must_change_password boolean not null default false;

-- Update ensure_student_profile / handle_new_user remain untouched (students default to false).
-- Admin/Staff provisioned with temporary passwords have must_change_password = true
-- and can clear it on their own profile only after updating their password.
