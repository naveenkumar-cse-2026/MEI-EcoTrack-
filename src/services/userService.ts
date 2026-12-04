import { supabase } from '@/lib/supabase';
import type { Profile, UserRole } from '@/types/domain';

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
  created_at: string;
  updated_at: string;
}

function mapRow(r: ProfileRow): Profile {
  return {
    id: r.id,
    fullName: r.full_name,
    email: r.email,
    role: r.role,
    department: r.department,
    registerNumber: r.register_number,
    yearOfStudy: r.year_of_study,
    phoneNumber: r.phone_number,
    staffCode: r.staff_code,
    avatarUrl: r.avatar_url,
    isActive: r.is_active,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

export const userService = {
  async listAllProfiles(): Promise<Profile[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .returns<ProfileRow[]>();
    if (error) throw error;
    return (data ?? []).map(mapRow);
  },

  async countByRole(): Promise<{ students: number; staff: number }> {
    if (!supabase) return { students: 0, staff: 0 };
    const [{ count: students }, { count: staff }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'student'),
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'staff'),
    ]);
    return { students: students ?? 0, staff: staff ?? 0 };
  },

  async setAccountActive(userId: string, isActive: boolean): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from('profiles')
      .update({ is_active: isActive })
      .eq('id', userId);
    if (error) throw error;
  },

  async updateUserRole(userId: string, role: UserRole, staffCode?: string): Promise<void> {
    const client = requireSupabase();
    const payload: Record<string, unknown> = { role };
    if (staffCode !== undefined) {
      payload.staff_code = staffCode.trim() || null;
    }
    const { error } = await client.from('profiles').update(payload).eq('id', userId);
    if (error) throw error;
  },
};
