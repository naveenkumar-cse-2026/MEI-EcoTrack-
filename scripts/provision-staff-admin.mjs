/**
 * MEI EcoTrack — Server-Side Admin & Cleaning Staff Provisioning Script
 *
 * SECURITY:
 * - Run ONLY from a trusted local/server terminal, NEVER from frontend code.
 * - Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from environment variables.
 * - Generates strong temporary passwords via crypto.randomBytes.
 *
 * Usage (PowerShell):
 *   $env:SUPABASE_URL="https://your-project.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
 *   node scripts/provision-staff-admin.mjs
 */

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !serviceRoleKey) {
  console.error('Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required.');
  process.exit(1);
}

const adminClient = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function generateTempPassword() {
  return `MEI-${crypto.randomBytes(9).toString('base64url')}!9`;
}

async function upsertPrivilegedAccount({ email, fullName, role, staffCode = null }) {
  const normalizedEmail = email.trim().toLowerCase();
  const tempPassword = generateTempPassword();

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
        password: tempPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      },
    );
    if (updErr) throw updErr;
    userId = updated.user.id;
  } else {
    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email: normalizedEmail,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName },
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
    },
    { onConflict: 'id' },
  );
  if (profErr) throw profErr;

  return { email: normalizedEmail, tempPassword, role, action: existing ? 'reset' : 'created' };
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@mahendra.info';
  const staffEmail = process.env.STAFF_EMAIL || 'staff1@mahendra.info';

  const adminResult = await upsertPrivilegedAccount({
    email: adminEmail,
    fullName: 'MEI Campus Administrator',
    role: 'admin',
  });

  const staffResult = await upsertPrivilegedAccount({
    email: staffEmail,
    fullName: 'MEI Cleaning Staff 01',
    role: 'staff',
    staffCode: 'MEI-STAFF-001',
  });

  console.log('\nProvisioned accounts (save these temporary passwords securely and change after first login):');
  console.log(`ADMIN (${adminResult.action}): email=${adminResult.email} | tempPassword=${adminResult.tempPassword}`);
  console.log(`STAFF (${staffResult.action}): email=${staffResult.email} | tempPassword=${staffResult.tempPassword}`);
}

main().catch((err) => {
  console.error('Provisioning failed:', err.message);
  process.exit(1);
});
