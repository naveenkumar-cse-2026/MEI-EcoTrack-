import { useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, Loader2, LogOut, ShieldCheck, User } from 'lucide-react';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { AppShell, type NavItem } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import { authService, formatAuthError } from '@/services/authService';

interface ProfilePageProps {
  navItems: NavItem[];
}

export function ProfilePage({ navItems }: ProfilePageProps) {
  const { profile, refreshProfile, signOut } = useAuth();
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [department, setDepartment] = useState(profile?.department ?? '');
  const [phone, setPhone] = useState(profile?.phoneNumber ?? '');
  const [yearOfStudy, setYearOfStudy] = useState(profile?.yearOfStudy ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!profile) return null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!profile || saving) return;

    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await authService.updateOwnProfile(profile.id, {
        fullName,
        department,
        phoneNumber: phone,
        yearOfStudy,
      });
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      role={profile.role}
      title="My Profile"
      subtitle="Manage your personal account details and active session."
      navItems={navItems}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-forest-700">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-neutral-900">{profile.fullName}</h2>
                <p className="text-xs text-neutral-500">{profile.email}</p>
              </div>
            </div>
            <Badge tone="forest" className="capitalize">
              {profile.role}
            </Badge>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {error}
            </div>
          )}

          {saved && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              Profile updated successfully.
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optional"
                  className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none"
                />
              </div>
            </div>

            {profile.role === 'student' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">
                    Year of Study
                  </label>
                  <input
                    type="text"
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-forest-700">
              <ShieldCheck className="h-5 w-5" />
              <h3 className="text-sm font-semibold text-neutral-900">Account Security</h3>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-neutral-500">Role</dt>
                <dd className="font-medium capitalize text-neutral-900">{profile.role}</dd>
              </div>
              {profile.registerNumber && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Register No.</dt>
                  <dd className="font-medium text-neutral-900">{profile.registerNumber}</dd>
                </div>
              )}
              {profile.staffCode && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Staff Code</dt>
                  <dd className="font-medium text-neutral-900">{profile.staffCode}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-neutral-500">Status</dt>
                <dd className="font-medium text-emerald-700">
                  {profile.isActive ? 'Active' : 'Inactive'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 border-t border-neutral-100 pt-4">
            <Button
              variant="outline"
              className="w-full"
              icon={<LogOut className="h-4 w-4" />}
              onClick={() => void signOut()}
            >
              Sign Out
            </Button>
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center gap-2 text-forest-700">
            <KeyRound className="h-4 w-4" />
            <div>
              <h3 className="text-base font-semibold text-neutral-900">Change Password</h3>
              <p className="text-xs text-neutral-500">
                Verify your current password to set a new password via Supabase Auth.
              </p>
            </div>
          </div>
          <ChangePasswordForm />
        </Card>
      </div>
    </AppShell>
  );
}
