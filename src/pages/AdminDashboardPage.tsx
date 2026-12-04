import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  LayoutDashboard,
  MapPin,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import { AppShell, type NavItem } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import {
  REPORT_STATUS_LABEL,
  STATUS_BADGE_TONE,
  WASTE_CATEGORY_LABEL,
} from '@/lib/constants';
import { reportService, type ReportWithRelations } from '@/services/reportService';
import { userService } from '@/services/userService';

export const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Reports', to: '/admin/reports', icon: <FileText className="h-4 w-4" /> },
  { label: 'Map', to: '/admin/map', icon: <MapPin className="h-4 w-4" /> },
  { label: 'Analytics', to: '/admin/analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { label: 'Users', to: '/admin/users', icon: <Users className="h-4 w-4" /> },
  { label: 'Settings', to: '/admin/settings', icon: <Settings className="h-4 w-4" /> },
  { label: 'Profile', to: '/admin/profile', icon: <User className="h-4 w-4" /> },
];

export function AdminDashboardPage() {
  const [reports, setReports] = useState<ReportWithRelations[]>([]);
  const [userCounts, setUserCounts] = useState({ students: 0, staff: 0 });

  const loadAll = useCallback(async () => {
    try {
      const [repList, counts] = await Promise.all([
        reportService.listAllReports(),
        userService.countByRole(),
      ]);
      setReports(repList);
      setUserCounts(counts);
    } catch {
      // ignore if backend not connected
    }
  }, []);

  useEffect(() => {
    void loadAll();
    return reportService.subscribeToReports(() => {
      void loadAll();
    });
  }, [loadAll]);

  const countStatus = (s: string) => reports.filter((r) => r.status === s).length;

  return (
    <AppShell
      role="admin"
      title="Admin Console"
      subtitle="Live campus waste oversight, task assignment, and verification."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Total Reports"
            value={reports.length}
            icon={<FileText className="h-5 w-5" />}
            accent="forest"
          />
          <StatCard
            label="Pending"
            value={countStatus('pending')}
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            label="Under Review"
            value={countStatus('under_review')}
            icon={<Activity className="h-5 w-5" />}
            accent="neutral"
          />
          <StatCard
            label="Assigned"
            value={countStatus('assigned') + countStatus('accepted')}
            icon={<ClipboardCheck className="h-5 w-5" />}
            accent="neutral"
          />
          <StatCard
            label="In Progress"
            value={countStatus('in_progress')}
            icon={<Activity className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Completed Tasks"
            value={countStatus('completed')}
            hint="Awaiting verification"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Verified"
            value={countStatus('verified')}
            icon={<ShieldCheck className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Resolved"
            value={countStatus('resolved')}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="forest"
          />
          <StatCard
            label="Total Students"
            value={userCounts.students}
            icon={<Users className="h-5 w-5" />}
            accent="forest"
          />
          <StatCard
            label="Cleaning Staff"
            value={userCounts.staff}
            icon={<UserCheck className="h-5 w-5" />}
            accent="emerald"
          />
        </div>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-neutral-900">
                Recent Reports (Realtime)
              </h2>
              <p className="text-xs text-neutral-500">
                New student submissions appear automatically via Supabase Realtime
              </p>
            </div>
            <Link
              to="/admin/reports"
              className="text-xs font-semibold text-forest-700 hover:underline"
            >
              Manage All Reports
            </Link>
          </div>

          {reports.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No waste reports submitted yet"
              description="Submitted reports from MEI students will appear here in real time."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {reports.slice(0, 8).map((r) => (
                <Link
                  key={r.id}
                  to={`/admin/reports/${r.id}`}
                  className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-surface-muted/60"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-neutral-900">
                        {r.reportNumber}
                      </span>
                      <Badge tone={STATUS_BADGE_TONE[r.status]}>
                        {REPORT_STATUS_LABEL[r.status]}
                      </Badge>
                      <span className="text-xs text-neutral-500">
                        {WASTE_CATEGORY_LABEL[r.wasteCategory]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-600">
                      {r.buildingName ?? 'Campus Area'} · Submitted by{' '}
                      {r.studentName ?? 'Student'} · {new Date(r.submittedAt).toLocaleString()}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-neutral-400" />
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
