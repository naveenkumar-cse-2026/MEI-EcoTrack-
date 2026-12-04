import type { AuthError, Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile, UserRole } from '@/types/domain';

export interface StudentRegistrationInput {
  fullName: string;
  email: string;
  registerNumber: string;
  department: string;
  yearOfStudy: string;
  password: string;
}

export interface ProfileUpdateInput {
  fullName: string;
  department?: string;
  phoneNumber?: string;
  yearOfStudy?: string;
}

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department: string | null;
  register_number: string | null;
  year_of_study: string | null;
  phone_number: string | null;
  staff_code: string | null;
  avatar_url: string | null;
  is_active: boolean;
  must_change_password?: boolean;
  created_at: string;
  updated_at: string;
}

function mapProfileRow(row: ProfileRow): Profile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    department: row.department,
    registerNumber: row.register_number,
    yearOfStudy: row.year_of_study,
    phoneNumber: row.phone_number,
    staffCode: row.staff_code,
    avatarUrl: row.avatar_url,
    isActive: row.is_active,
    mustChangePassword: Boolean(row.must_change_password),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function formatAuthError(error: unknown): string {
  if (!isSupabaseConfigured || !supabase) {
    return 'Authentication service is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';
  }

  if (error && typeof error === 'object' && 'message' in error) {
    const msg = String((error as AuthError).message || '').toLowerCase();

    if (msg.includes('invalid login credentials')) {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (msg.includes('email not confirmed')) {
      return 'Account email is not yet confirmed on the authentication server. Run migration 000006 in Supabase SQL Editor and disable "Confirm email" in Supabase Auth Providers.';
    }
    if (msg.includes('user already registered')) {
      return 'An account with this email already exists. Try signing in or resetting your password.';
    }
    if (msg.includes('password should be at least')) {
      return 'Password does not meet the minimum security requirements.';
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    if (msg.includes('failed to fetch') || msg.includes('network')) {
      return 'Network error while contacting authentication server. Please check your connection.';
    }
  }

  return 'Unable to complete the authentication request. Please try again.';
}

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
    );
  }
  return supabase;
}

export const authService = {
  async getSession(): Promise<Session | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    if (!supabase) {
      return { unsubscribe: () => {} };
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return { unsubscribe: () => data.subscription.unsubscribe() };
  },

  async fetchTrustedProfile(userId: string): Promise<Profile | null> {
    const client = requireClient();
    const { data, error } = await client
      .from('profiles')
      .select(
        'id, full_name, email, role, department, register_number, year_of_study, phone_number, staff_code, avatar_url, is_active, must_change_password, created_at, updated_at',
      )
      .eq('id', userId)
      .maybeSingle<ProfileRow>();

    if (error) throw error;
    if (!data) return null;
    return mapProfileRow(data);
  },

  async ensureStudentProfile(user: User): Promise<Profile> {
    const client = requireClient();

    // 1. Check existing profile first
    const existing = await this.fetchTrustedProfile(user.id);
    if (existing) {
      return existing;
    }

    // 2. Attempt server-side RPC provisioning (Migration 000007)
    const { data: rpcData, error: rpcError } = await client
      .rpc('ensure_student_profile')
      .maybeSingle<ProfileRow>();

    if (!rpcError && rpcData) {
      return mapProfileRow(rpcData);
    }

    // 3. Fallback: direct authenticated student-only insert (enforced by RLS)
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const email = (user.email ?? '').trim().toLowerCase();
    const fullName =
      typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim()
        : email.split('@')[0] || 'Student';

    const { data: inserted, error: insertError } = await client
      .from('profiles')
      .insert({
        id: user.id,
        full_name: fullName,
        email,
        role: 'student',
        department:
          typeof meta.department === 'string' && meta.department.trim()
            ? meta.department.trim()
            : null,
        register_number:
          typeof meta.register_number === 'string' && meta.register_number.trim()
            ? meta.register_number.trim().toUpperCase()
            : null,
        year_of_study:
          typeof meta.year_of_study === 'string' && meta.year_of_study.trim()
            ? meta.year_of_study.trim()
            : null,
        is_active: true,
      })
      .select(
        'id, full_name, email, role, department, register_number, year_of_study, phone_number, staff_code, avatar_url, is_active, must_change_password, created_at, updated_at',
      )
      .single<ProfileRow>();

    if (insertError) {
      // Handle race condition if trigger/concurrent call just created it
      const retry = await this.fetchTrustedProfile(user.id);
      if (retry) return retry;

      throw new Error(
        `Profile provisioning failed (${insertError.code ?? 'DB'}): ${insertError.message}`,
      );
    }

    return mapProfileRow(inserted);
  },

  async signIn(
    email: string,
    password: string,
  ): Promise<{ user: User; session: Session; profile: Profile }> {
    const client = requireClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user || !data.session) {
      throw error ?? new Error('Invalid login credentials');
    }

    let profile: Profile;
    try {
      profile = await this.ensureStudentProfile(data.user);
    } catch (provErr) {
      await client.auth.signOut();
      throw provErr;
    }

    if (!profile.isActive) {
      await client.auth.signOut();
      throw new Error('Your account is currently deactivated. Contact an administrator.');
    }

    return { user: data.user, session: data.session, profile };
  },

  async registerStudent(input: StudentRegistrationInput): Promise<{
    session: Session | null;
    profile: Profile | null;
  }> {
    const client = requireClient();
    const normalizedEmail = input.email.trim().toLowerCase();

    const { data, error } = await client.auth.signUp({
      email: normalizedEmail,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          register_number: input.registerNumber.trim().toUpperCase(),
          department: input.department.trim(),
          year_of_study: input.yearOfStudy.trim(),
        },
      },
    });

    if (error) throw error;

    // Supabase returns identities = [] if email is already registered
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('User already registered');
    }

    if (!data.session) {
      // Fallback: if Confirm Email is disabled, signUp returns a session directly.
      // If null, attempt immediate password sign-in or surface clear server config error.
      const { data: signInData, error: signInErr } = await client.auth.signInWithPassword({
        email: normalizedEmail,
        password: input.password,
      });
      if (signInErr || !signInData.session || !signInData.user) {
        throw new Error(
          'Registration created the account, but Supabase "Confirm email" is still enabled. Disable "Confirm email" under Authentication -> Providers -> Email in Supabase Dashboard.',
        );
      }
      const profile = await this.ensureStudentProfile(signInData.user);
      return { session: signInData.session, profile };
    }

    const profile = data.user ? await this.ensureStudentProfile(data.user) : null;
    return { session: data.session, profile };
  },

  async requestPasswordReset(email: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  },

  async updatePassword(newPassword: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw error;
  },

  async changePasswordWithCurrent(input: {
    userId: string;
    email: string;
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    const client = requireClient();

    if (input.currentPassword === input.newPassword) {
      throw new Error('New password must be different from your current password.');
    }

    // Verify current password against Supabase Auth
    const { error: verifyError } = await client.auth.signInWithPassword({
      email: input.email.trim().toLowerCase(),
      password: input.currentPassword,
    });
    if (verifyError) {
      throw new Error('Current password is incorrect.');
    }

    // Update password in Supabase Auth (keeps user signed in)
    const { error: updateErr } = await client.auth.updateUser({
      password: input.newPassword,
      data: { must_change_password: false },
    });
    if (updateErr) throw updateErr;

    // Clear must_change_password flag on profile
    await client
      .from('profiles')
      .update({ must_change_password: false })
      .eq('id', input.userId);
  },

  async updateOwnProfile(userId: string, input: ProfileUpdateInput): Promise<Profile> {
    const client = requireClient();
    const { data, error } = await client
      .from('profiles')
      .update({
        full_name: input.fullName.trim(),
        department: input.department?.trim() || null,
        phone_number: input.phoneNumber?.trim() || null,
        year_of_study: input.yearOfStudy?.trim() || null,
      })
      .eq('id', userId)
      .select(
        'id, full_name, email, role, department, register_number, year_of_study, phone_number, staff_code, avatar_url, is_active, must_change_password, created_at, updated_at',
      )
      .single<ProfileRow>();

    if (error) throw error;
    return mapProfileRow(data);
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
};

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'staff':
      return '/staff/dashboard';
    case 'student':
    default:
      return '/student/dashboard';
  }
}
