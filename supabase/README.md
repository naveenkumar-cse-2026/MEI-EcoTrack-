# MEI EcoTrack — Supabase Database Migrations (Phase 3)

These migrations are **non-destructive** and **idempotent**. Never reset an existing production database.

## 1. Tables (10)
1. `profiles`
2. `buildings`
3. `campus_zones`
4. `reports`
5. `report_images`
6. `staff_assignments`
7. `report_status_history`
8. `notifications`
9. `report_comments`
10. `activity_logs`

## 2. Private Storage Buckets (3)
1. `waste-before-photos` (10 MB max, JPEG/PNG/WebP)
2. `waste-after-photos` (10 MB max, JPEG/PNG/WebP)
3. `user-avatars` (5 MB max, JPEG/PNG/WebP)

## 3. Execution Order (Supabase SQL Editor)

1. `20261204000001_initial_schema.sql`
2. `20261204000002_auth_profiles_rls.sql`
3. `20261204000003_report_workflow_triggers.sql`
4. `20261204000004_rls_storage_realtime.sql`

## 4. Provisioning Admin & Cleaning Staff

Public signup always forces `role = 'student'`. Provision Staff and Admin accounts by creating the user in **Authentication → Users** and promoting via **SQL Editor**:

```sql
update public.profiles set role = 'admin' where email = 'admin@mahendra.info';
update public.profiles set role = 'staff', staff_code = 'MEI-STAFF-001' where email = 'staff1@mahendra.info';
```

## 5. Rollback Guidance

- **Policies / Triggers:** Drop specific policies or triggers (`DROP POLICY IF EXISTS ...`, `DROP TRIGGER IF EXISTS ...`) without dropping tables or data.
- **Realtime:** `ALTER PUBLICATION supabase_realtime DROP TABLE public.<table>;`
- **Never run `DROP TABLE ... CASCADE` on production data.**
