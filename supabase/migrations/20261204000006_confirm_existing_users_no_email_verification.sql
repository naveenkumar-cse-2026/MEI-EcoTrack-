-- MEI EcoTrack — Migration 000006: Confirm Existing Unverified Accounts
-- Non-destructive: preserves all existing users, profiles, and application data.
--
-- IMPORTANT SUPABASE DASHBOARD SETTING:
-- Also disable "Confirm email" under:
-- Supabase Dashboard -> Authentication -> Providers -> Email -> Confirm email = OFF
-- so new student registrations immediately receive an authenticated session.

update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email_confirmed_at is null;
