import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  ImagePlus,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  User,
} from 'lucide-react';
import { AppShell, type NavItem } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/contexts/AuthContext';
import {
  REPORT_LIFECYCLE,
  REPORT_STATUS_LABEL,
  STATUS_BADGE_TONE,
  WASTE_CATEGORY_LABEL,
} from '@/lib/constants';
import { reportService, type ReportWithRelations } from '@/services/reportService';

export const STUDENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/student/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Report Waste', to: '/student/report', icon: <ImagePlus className="h-4 w-4" /> },
  { label: 'My Reports', to: '/student/my-reports', icon: <FileText className="h-4 w-4" /> },
  { label: 'Map', to: '/student/map', icon: <MapPin className="h-4 w-4" /> },
  { label: 'Profile', to: '/student/profile', icon: <User className="h-4 w-4" /> },
];

export function StudentDashboardPage() {
  const { profile } = useAuth();
  const [reports, setReports] = useState<ReportWithRelations[]>([]);

  const loadReports = useCallback(async () => {
    if (!profile) return;
    try {
      const list = await reportService.listStudentReports(profile.id);
      setReports(list);
    } catch {
      // ignore if backend not connected yet
    }
  }, [profile]);

  useEffect(() => {
    void loadReports();
    return reportService.subscribeToReports(() => {
      void loadReports();
    });
  }, [loadReports]);

  const total = reports.length;
  const pending = reports.filter(
    (r) =>
      r.status === 'pending' ||
      r.status === 'under_review' ||
      r.status === 'assigned' ||
      r.status === 'accepted' ||
      r.status === 'in_progress',
  ).length;
  const resolved = reports.filter(
    (r) => r.status === 'resolved' || r.status === 'verified',
  ).length;

  return (
    <AppShell
      role="student"
      title="Student Dashboard"
      subtitle="Report campus waste, track live resolution status, and view campus cleanliness."
      navItems={STUDENT_NAV}
    >
      <div className="space-y-6">
        <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="forest">Mahendra Educational Institutions</Badge>
              {profile?.registerNumber && <Badge tone="neutral">{profile.registerNumber}</Badge>}
            </div>
            <h2 className="mt-2.5 text-xl font-semibold tracking-tight text-neutral-900">
              Welcome, {profile?.fullName ?? 'Student'}
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Help keep the MEI campus clean by reporting waste with photo proof and GPS location.
            </p>
          </div>
          <Link to="/student/report">
            <Button variant="primary" size="lg" icon={<PlusCircle className="h-4 w-4" />}>
              Report Waste
            </Button>
          </Link>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Reports"
            value={total}
            hint="Submitted to MEI EcoTrack"
            icon={<FileText className="h-5 w-5" />}
            accent="forest"
          />
          <StatCard
            label="Active / Pending"
            value={pending}
            hint="In review, assigned, or cleaning"
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            label="Verified & Resolved"
            value={resolved}
            hint="Completed and verified by Admin"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-neutral-900">Recent Reports</h3>
                <p className="text-xs text-neutral-500">Live updates from Supabase</p>
              </div>
              <Link to="/student/my-reports" className="text-xs font-semibold text-forest-700 hover:underline">
                View All
              </Link>
            </div>

            {reports.length === 0 ? (
              <EmptyState
                icon={<ImagePlus className="h-5 w-5" />}
                title="No submitted reports yet"
                description="Upload a waste photo from your device, attach GPS coordinates, choose a campus building, and submit."
                action={
                  <Link to="/student/report">
                    <Button size="sm">Report Waste</Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-neutral-100">
                {reports.slice(0, 5).map((r) => (
                  <Link
                    key={r.id}
                    to={`/student/reports/${r.id}`}
                    className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-surface-muted/60"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-neutral-900">
                          {r.reportNumber}
                        </span>
                        <Badge tone={STATUS_BADGE_TONE[r.status]}>
                          {REPORT_STATUS_LABEL[r.status]}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-neutral-600">
                        {WASTE_CATEGORY_LABEL[r.wasteCategory]} · {r.buildingName ?? 'Campus Area'}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-neutral-400" />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-neutral-900">Report Tracking</h3>
                <p className="text-xs text-neutral-500">8-stage verified status lifecycle</p>
              </div>
              <MapPin className="h-4 w-4 text-forest-700" />
            </div>
            <ol className="space-y-2">
              {REPORT_LIFECYCLE.map((stage, idx) => (
                <li
                  key={stage}
                  className="flex items-center justify-between rounded-xl border border-neutral-100 bg-surface-muted px-3 py-2 text-xs"
                >
                  <span className="font-medium text-neutral-800">
                    {idx + 1}. {stage}
                  </span>
                  <span className="text-[11px] text-neutral-400">Timestamped</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
