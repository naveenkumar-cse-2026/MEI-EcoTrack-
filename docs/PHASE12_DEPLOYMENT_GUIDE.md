# MEI EcoTrack — Phase 12 GitHub & Vercel Deployment Guide

## 1. GitHub Repository Setup

Target repository: `https://github.com/naveenkumar-cse-2026/MEI-EcoTrack`

```bash
git init
git branch -M main
git add .
git commit -m "feat: complete MEI EcoTrack Phases 1-12"
git remote add origin https://github.com/naveenkumar-cse-2026/MEI-EcoTrack.git
git push -u origin main
```

## 2. Supabase Production Setup

1. Create a dedicated production Supabase project.
2. Run SQL migrations in **SQL Editor** in exact order:
   - `supabase/migrations/20261204000001_initial_schema.sql`
   - `supabase/migrations/20261204000002_auth_profiles_rls.sql`
   - `supabase/migrations/20261204000003_report_workflow_triggers.sql`
   - `supabase/migrations/20261204000004_rls_storage_realtime.sql`
   - `supabase/migrations/20261204000005_admin_notifications_trigger.sql`
3. Provision initial Admin & Cleaning Staff accounts via **Authentication → Users** + SQL `UPDATE public.profiles SET role = ...`.

## 3. Vercel Production Deployment

1. Import `MEI-EcoTrack` into Vercel from GitHub.
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Add Vercel Environment Variables:
   - `VITE_APP_NAME=MEI EcoTrack`
   - `VITE_INSTITUTION_NAME=Mahendra Educational Institutions (MEI)`
   - `VITE_APP_ENV=production`
   - `VITE_SUPABASE_URL=<your-production-supabase-url>`
   - `VITE_SUPABASE_ANON_KEY=<your-production-anon-key>`
4. `vercel.json` is preconfigured with SPA rewrites and security headers.
