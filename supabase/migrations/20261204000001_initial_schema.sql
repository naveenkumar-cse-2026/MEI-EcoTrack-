-- MEI EcoTrack — Migration 000001: Core 10-Table Database Schema
-- Non-destructive & idempotent for Supabase PostgreSQL
-- Institution: Mahendra Educational Institutions (MEI), Tamil Nadu, India

create extension if not exists "pgcrypto";

-- 1. PROFILES (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  register_number text,
  department text,
  year_of_study text,
  phone_number text,
  staff_code text,
  role text not null default 'student' check (role in ('student', 'staff', 'admin')),
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. BUILDINGS (Admin-configured campus buildings; no invented coordinates)
create table if not exists public.buildings (
  id uuid primary key default gen_random_uuid(),
  building_name text not null,
  building_code text not null unique,
  description text,
  latitude double precision,
  longitude double precision,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. CAMPUS ZONES (configurable sub-locations inside or around campus buildings)
create table if not exists public.campus_zones (
  id uuid primary key default gen_random_uuid(),
  building_id uuid references public.buildings (id) on delete set null,
  zone_name text not null,
  zone_type text not null check (
    zone_type in (
      'academic_block', 'department', 'classroom', 'laboratory',
      'library', 'canteen', 'hostel', 'parking_area',
      'garden', 'sports_ground', 'washroom', 'waste_collection_point',
      'campus_area'
    )
  ),
  description text,
  latitude double precision,
  longitude double precision,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. REPORTS (central waste reporting table)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  report_number text not null unique,
  student_id uuid not null references public.profiles (id) on delete restrict,
  building_id uuid references public.buildings (id) on delete set null,
  zone_id uuid references public.campus_zones (id) on delete set null,
  waste_category text not null check (
    waste_category in (
      'plastic', 'food', 'paper', 'garden',
      'construction', 'mixed', 'overflowing_dustbin', 'other'
    )
  ),
  description text not null,
  latitude double precision,
  longitude double precision,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'pending' check (
    status in (
      'pending', 'under_review', 'assigned', 'accepted',
      'in_progress', 'completed', 'verified', 'resolved', 'rejected'
    )
  ),
  rejection_reason text,
  submitted_at timestamptz not null default now(),
  assigned_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  verified_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_rejection_reason_required check (
    status <> 'rejected' or (rejection_reason is not null and length(trim(rejection_reason)) > 0)
  )
);

-- 5. REPORT IMAGES (private storage paths only; never public URLs)
create table if not exists public.report_images (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  uploaded_by uuid not null references public.profiles (id) on delete restrict,
  image_type text not null check (image_type in ('before', 'after')),
  storage_path text not null,
  original_filename text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  file_size integer not null check (file_size > 0 and file_size <= 10485760),
  created_at timestamptz not null default now()
);

-- 6. STAFF ASSIGNMENTS
create table if not exists public.staff_assignments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  staff_id uuid not null references public.profiles (id) on delete restrict,
  assigned_by uuid not null references public.profiles (id) on delete restrict,
  assignment_status text not null default 'assigned' check (
    assignment_status in ('assigned', 'accepted', 'in_progress', 'completed', 'cancelled')
  ),
  assigned_at timestamptz not null default now(),
  accepted_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  remarks text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. REPORT STATUS HISTORY (immutable audit trail of status transitions)
create table if not exists public.report_status_history (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid not null references public.profiles (id) on delete restrict,
  remarks text,
  created_at timestamptz not null default now()
);

-- 8. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  message text not null,
  notification_type text not null default 'info',
  related_report_id uuid references public.reports (id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. REPORT COMMENTS
create table if not exists public.report_comments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete restrict,
  comment text not null,
  created_at timestamptz not null default now()
);

-- 10. ACTIVITY LOGS
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- INDEXES
create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_active on public.profiles (is_active);
create index if not exists idx_buildings_active on public.buildings (is_active);
create index if not exists idx_campus_zones_building on public.campus_zones (building_id);
create index if not exists idx_campus_zones_type on public.campus_zones (zone_type);
create index if not exists idx_reports_student on public.reports (student_id);
create index if not exists idx_reports_building on public.reports (building_id);
create index if not exists idx_reports_zone on public.reports (zone_id);
create index if not exists idx_reports_status on public.reports (status);
create index if not exists idx_reports_priority on public.reports (priority);
create index if not exists idx_reports_submitted_at on public.reports (submitted_at desc);
create index if not exists idx_report_images_report on public.report_images (report_id);
create index if not exists idx_assignments_staff on public.staff_assignments (staff_id, assignment_status);
create index if not exists idx_assignments_report on public.staff_assignments (report_id);
create index if not exists idx_status_history_report on public.report_status_history (report_id, created_at desc);
create index if not exists idx_notifications_user_unread on public.notifications (user_id, is_read, created_at desc);
create index if not exists idx_report_comments_report on public.report_comments (report_id, created_at asc);
create index if not exists idx_activity_logs_created_at on public.activity_logs (created_at desc);
create index if not exists idx_activity_logs_entity on public.activity_logs (entity_type, entity_id);

-- ENABLE ROW LEVEL SECURITY ON ALL 10 TABLES
alter table public.profiles enable row level security;
alter table public.buildings enable row level security;
alter table public.campus_zones enable row level security;
alter table public.reports enable row level security;
alter table public.report_images enable row level security;
alter table public.staff_assignments enable row level security;
alter table public.report_status_history enable row level security;
alter table public.notifications enable row level security;
alter table public.report_comments enable row level security;
alter table public.activity_logs enable row level security;
