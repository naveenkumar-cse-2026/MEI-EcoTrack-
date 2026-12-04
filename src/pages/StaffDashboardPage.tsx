import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react';
import { AppShell, type NavItem } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/contexts/AuthContext';
import {
  PRIORITY_LABEL,
  REPORT_STATUS_LABEL,
  STATUS_BADGE_TONE,
  WASTE_CATEGORY_LABEL,
} from '@/lib/constants';
import { assignmentService, type StaffTaskItem } from '@/services/assignmentService';

export const STAFF_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/staff/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Tasks', to: '/staff/tasks', icon: <ClipboardList className="h-4 w-4" /> },
  { label: 'Map', to: '/staff/map', icon: <MapPin className="h-4 w-4" /> },
  { label: 'Profile', to: '/staff/profile', icon: <User className="h-4 w-4" /> },
];

export function StaffDashboardPage() {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState<StaffTaskItem[]>([]);

  const loadTasks = useCallback(async () => {
    if (!profile) return;
    try {
      const list = await assignmentService.listTasksForStaff(profile.id);
      setTasks(list);
    } catch {
      // ignore if not connected
    }
  }, [profile]);

  useEffect(() => {
    void loadTasks();
    if (!profile) return;
    return assignmentService.subscribeToAssignments(profile.id, () => {
      void loadTasks();
    });
  }, [loadTasks, profile]);

  const countStatus = (s: string) =>
    tasks.filter((t) => t.assignment.assignmentStatus === s).length;
  const highPriority = tasks.filter(
    (t) =>
      (t.report.priority === 'high' || t.report.priority === 'urgent') &&
      t.assignment.assignmentStatus !== 'completed',
  ).length;

  return (
    <AppShell
      role="staff"
      title="Cleaning Staff Dashboard"
      subtitle="View assigned tasks, navigate to campus locations, and submit after-cleaning proof."
      navItems={STAFF_NAV}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="My Assigned Tasks"
            value={tasks.length}
            icon={<ClipboardList className="h-5 w-5" />}
            accent="forest"
          />
          <StatCard
            label="New Assignments"
            value={countStatus('assigned')}
            icon={<Sparkles className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            label="Accepted Tasks"
            value={countStatus('accepted')}
            icon={<Clock className="h-5 w-5" />}
            accent="neutral"
          />
          <StatCard
            label="In Progress"
            value={countStatus('in_progress')}
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            label="Completed Tasks"
            value={countStatus('completed')}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="High Priority"
            value={highPriority}
            icon={<AlertTriangle className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-neutral-900">Active Task Queue</h2>
              <p className="text-xs text-neutral-500">Real-time assignments from MEI Admin</p>
            </div>
            <Link to="/staff/tasks" className="text-xs font-semibold text-forest-700 hover:underline">
              Open Task Workspace
            </Link>
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" />}
              title="No assigned tasks"
              description="New cleaning tasks assigned by an Admin will appear here automatically."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {tasks.slice(0, 6).map((t) => (
                <Link
                  key={t.assignment.id}
                  to="/staff/tasks"
                  className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-surface-muted/60"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-neutral-900">
                        {t.report.reportNumber}
                      </span>
                      <Badge tone={STATUS_BADGE_TONE[t.report.status]}>
                        {REPORT_STATUS_LABEL[t.report.status]}
                      </Badge>
                      <Badge tone="neutral">{PRIORITY_LABEL[t.report.priority]}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-600">
                      {WASTE_CATEGORY_LABEL[t.report.wasteCategory]} ·{' '}
                      {t.report.buildingName ?? 'Campus Area'}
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
