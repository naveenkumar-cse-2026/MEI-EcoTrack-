import { useCallback, useEffect, useState } from 'react';
import { Loader2, Shield, Users } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ADMIN_NAV } from '@/pages/AdminDashboardPage';
import { userService } from '@/services/userService';
import type { Profile, UserRole } from '@/types/domain';

export function AdminUsersPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const list = await userService.listAllProfiles();
      setProfiles(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  async function toggleActive(p: Profile) {
    setBusyId(p.id);
    try {
      await userService.setAccountActive(p.id, !p.isActive);
      await loadProfiles();
    } finally {
      setBusyId(null);
    }
  }

  async function changeRole(p: Profile, role: UserRole) {
    setBusyId(p.id);
    try {
      await userService.updateUserRole(p.id, role);
      await loadProfiles();
    } finally {
      setBusyId(null);
    }
  }

  const filtered =
    roleFilter === 'all' ? profiles : profiles.filter((p) => p.role === roleFilter);

  return (
    <AppShell
      role="admin"
      title="User Management"
      subtitle="Manage MEI student accounts, cleaning staff provisioning, and account status."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-6">
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2">
            {(['all', 'student', 'staff', 'admin'] as const).map((r) => (
              <Button
                key={r}
                size="sm"
                variant={roleFilter === r ? 'primary' : 'outline'}
                onClick={() => setRoleFilter(r)}
                className="capitalize"
              >
                {r}
              </Button>
            ))}
          </div>
          <span className="flex items-center gap-1.5 text-xs text-neutral-500">
            <Shield className="h-3.5 w-3.5 text-forest-700" />
            Protected by PostgreSQL RLS
          </span>
        </Card>

        <Card>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-neutral-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading users…
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No users found"
              description="Registered students and provisioned staff will appear here."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-neutral-900">
                        {p.fullName}
                      </span>
                      <Badge tone="forest" className="capitalize">
                        {p.role}
                      </Badge>
                      <Badge tone={p.isActive ? 'success' : 'danger'}>
                        {p.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-500">
                      {p.email}
                      {p.registerNumber ? ` · ${p.registerNumber}` : ''}
                      {p.department ? ` · ${p.department}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={p.role}
                      disabled={busyId === p.id}
                      onChange={(e) => void changeRole(p, e.target.value as UserRole)}
                      className="h-8 rounded-lg border border-neutral-200 bg-white px-2 text-xs"
                    >
                      <option value="student">student</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === p.id}
                      onClick={() => void toggleActive(p)}
                    >
                      {p.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
