/**
 * MEI EcoTrack — Server-Side Admin & Cleaning Staff Provisioning Script
 *
 * SECURITY:
 * - Run ONLY from a trusted server/local terminal, NEVER from frontend code.
 * - Reads SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and optional initial passwords
 *   from environment variables. Never hardcodes credentials in source files.
 * - Forces must_change_password = true on both auth.users and public.profiles.
 *
 * Usage (PowerShell):
 *   $env:SUPABASE_URL="https://your-project.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
 *   $env:ADMIN_EMAIL="admin@mahendraa.info"
 *   $env:STAFF_EMAIL="staff1@mahendraa.info"
 *   $env:ADMIN_INITIAL_PASSWORD="<your-initial-password>"
 *   $env:STAFF_INITIAL_PASSWORD="<your-initial-password>"
 *   node scripts/provision-staff-admin.mjs
 */

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !serviceRoleKey) {
  console.error(
    'Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required.',
  );
  process.exit(1);
}

const adminClient = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function generateTempPassword() {
  return `MEI-${crypto.randomBytes(9).toString('base64url')}!9`;
}

async function upsertPrivilegedAccount({
  email,
  fullName,
  role,
  staffCode = null,
  initialPassword,
}) {
  const normalizedEmail = email.trim().toLowerCase();
  const passwordToSet = initialPassword?.trim() || generateTempPassword();

  const { data: listData, error: listErr } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) throw listErr;

  const existing = listData.users.find((u) => u.email?.toLowerCase() === normalizedEmail);
  let userId;

  if (existing) {
    const { data: updated, error: updErr } = await adminClient.auth.admin.updateUserById(
      existing.id,
      {
        password: passwordToSet,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          must_change_password: true,
        },
      },
    );
    if (updErr) throw updErr;
    userId = updated.user.id;
  } else {
    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email: normalizedEmail,
      password: passwordToSet,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        must_change_password: true,
      },
    });
    if (createErr) throw createErr;
    userId = created.user.id;
  }

  const { error: profErr } = await adminClient.from('profiles').upsert(
    {
      id: userId,
      full_name: fullName,
      email: normalizedEmail,
      role,
      staff_code: staffCode,
      is_active: true,
      must_change_password: true,
    },
    { onConflict: 'id' },
  );
  if (profErr) throw profErr;

  return {
    email: normalizedEmail,
    role,
    action: existing ? 'reset' : 'created',
    usedGeneratedPassword: !initialPassword?.trim(),
    generatedPassword: !initialPassword?.trim() ? passwordToSet : null,
  };
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@mahendraa.info';
  const staffEmail = process.env.STAFF_EMAIL || 'staff1@mahendraa.info';

  const adminResult = await upsertPrivilegedAccount({
    email: adminEmail,
    fullName: 'MEI Campus Administrator',
    role: 'admin',
    initialPassword: process.env.ADMIN_INITIAL_PASSWORD,
  });

  const staffResult = await upsertPrivilegedAccount({
    email: staffEmail,
    fullName: 'MEI Cleaning Staff 01',
    role: 'staff',
    staffCode: 'MEI-STAFF-001',
    initialPassword: process.env.STAFF_INITIAL_PASSWORD,
  });

  console.log('\nProvisioning complete (must_change_password = true):');
  console.log(
    `ADMIN (${adminResult.action}): ${adminResult.email}${
      adminResult.generatedPassword ? ` | tempPassword=${adminResult.generatedPassword}` : ''
    }`,
  );
  console.log(
    `STAFF (${staffResult.action}): ${staffResult.email}${
      staffResult.generatedPassword ? ` | tempPassword=${staffResult.generatedPassword}` : ''
    }`,
  );
}

main().catch((err) => {
  console.error('Provisioning failed:', err.message);
  process.exit(1);
});
