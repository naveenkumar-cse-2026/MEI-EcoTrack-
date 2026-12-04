# MEI EcoTrack — Phase 11 Security Audit & E2E QA Checklist

## Security Controls Verified in Code

1. **No Secrets in Frontend:** Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are referenced. Zero `service_role` keys anywhere in `src/`.
2. **Strict Role Separation:**
   - Public registration (`handle_new_user()`) forces `role = 'student'`.
   - `guard_profile_update()` blocks non-admin users from altering `role` or `is_active`.
   - `ProtectedRoute` checks trusted `public.profiles.role` (never `user_metadata`).
3. **Database State Machine (`validate_report_update()`):**
   - Students cannot edit submitted reports or change `student_id`.
   - Staff can only transition assigned reports (`assigned → accepted → in_progress → completed`) and cannot verify/resolve their own work.
   - Only Admin can `verified`, `resolved`, or `rejected` (with mandatory `rejection_reason`).
4. **Private Storage Buckets:** `waste-before-photos`, `waste-after-photos`, and `user-avatars` are all `public = false`, restricted to JPEG/PNG/WebP with size limits and signed URLs.

## 16-Step Live E2E Verification Checklist (Run After Connecting Supabase)

- [ ] Step 1: Student registers, verifies email, and signs in.
- [ ] Step 2–4: Student captures/uploads photo, selects category & campus location, submits report (`MEI-YYYY-00001`, status `pending`).
- [ ] Step 5–7: Report appears in Admin Dashboard via Realtime; Admin sets priority and assigns Cleaning Staff.
- [ ] Step 8–12: Staff receives notification, accepts task, starts cleaning, uploads required after-photo, submits `completed`.
- [ ] Step 13–16: Admin verifies (`verified`) and resolves (`resolved`); Student receives notification; Analytics charts update.
- [ ] Negative Tests: Invalid login, expired session redirect, Student/Staff accessing `/admin/*` -> `/unauthorized`, GPS denied fallback, offline draft -> online sync.
