import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell, type NavItem } from '@/components/layout/AppShell';
import { CampusMap } from '@/components/map/CampusMap';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import {
  REPORT_STATUS_LABEL,
  STATUS_MARKER_COLOR,
  WASTE_CATEGORY_OPTIONS,
} from '@/lib/constants';
import { assignmentService } from '@/services/assignmentService';
import { campusService } from '@/services/campusService';
import { reportService, type ReportWithRelations } from '@/services/reportService';
import type { Building, ReportStatus, UserRole } from '@/types/domain';

interface CampusMapPageProps {
  role: UserRole;
  navItems: NavItem[];
}

export function CampusMapPage({ role, navItems }: CampusMapPageProps) {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [reports, setReports] = useState<ReportWithRelations[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);

  const [buildingFilter, setBuildingFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const loadMapData = useCallback(async () => {
    if (!profile) return;
    const bList = await campusService.listBuildings().catch(() => []);
    setBuildings(bList);

    if (role === 'admin') {
      const all = await reportService.listAllReports().catch(() => []);
      setReports(all);
    } else if (role === 'staff') {
      const tasks = await assignmentService.listTasksForStaff(profile.id).catch(() => []);
      setReports(
        tasks.map((t) => ({
          id: t.report.id,
          reportNumber: t.report.reportNumber,
          studentId: '',
          buildingId: null,
          zoneId: null,
          wasteCategory: t.report.wasteCategory,
          description: t.report.description,
          latitude: t.report.latitude,
          longitude: t.report.longitude,
          priority: t.report.priority,
          status: t.report.status,
          submittedAt: t.report.submittedAt,
          createdAt: t.report.submittedAt,
          updatedAt: t.report.submittedAt,
          buildingName: t.report.buildingName,
          zoneName: t.report.zoneName,
        })),
      );
    } else {
      const mine = await reportService.listStudentReports(profile.id).catch(() => []);
      setReports(mine);
    }
  }, [profile, role]);

  useEffect(() => {
    void loadMapData();
  }, [loadMapData]);

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (buildingFilter !== 'all' && r.buildingId !== buildingFilter) return false;
      if (categoryFilter !== 'all' && r.wasteCategory !== categoryFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (dateFilter && !r.submittedAt.startsWith(dateFilter)) return false;
      return true;
    });
  }, [reports, buildingFilter, categoryFilter, statusFilter, priorityFilter, dateFilter]);

  return (
    <AppShell
      role={role}
      title="Interactive Campus Map"
      subtitle="Live OpenStreetMap view of campus buildings, waste reports, and task locations."
      navItems={navItems}
    >
      <div className="space-y-4">
        {role === 'admin' && (
          <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <select
                value={buildingFilter}
                onChange={(e) => setBuildingFilter(e.target.value)}
                className="h-9 rounded-xl border border-neutral-200 bg-white px-2.5 text-xs"
              >
                <option value="all">All Buildings</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.buildingName}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-xl border border-neutral-200 bg-white px-2.5 text-xs"
              >
                <option value="all">All Categories</option>
                {WASTE_CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-xl border border-neutral-200 bg-white px-2.5 text-xs"
              >
                <option value="all">All Statuses</option>
                {Object.entries(REPORT_STATUS_LABEL).map(([val, lbl]) => (
                  <option key={val} value={val}>
                    {lbl}
                  </option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="h-9 rounded-xl border border-neutral-200 bg-white px-2.5 text-xs"
              >
                <option value="all">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="h-9 rounded-xl border border-neutral-200 px-2.5 text-xs"
              />
            </div>
          </Card>
        )}

        <Card className="p-4">
          <CampusMap
            reports={filtered}
            buildings={buildings}
            onReportClick={(id) => navigate(`/${role}/reports/${id}`)}
            heightClassName="h-[520px]"
          />

          {/* Status Legend */}
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-neutral-600">
            {(Object.entries(REPORT_STATUS_LABEL) as Array<[ReportStatus, string]>).map(
              ([status, label]) => (
                <span key={status} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_MARKER_COLOR[status] }}
                  />
                  {label}
                </span>
              ),
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
