import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Search,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import {
  PRIORITY_LABEL,
  REPORT_STATUS_LABEL,
  STATUS_BADGE_TONE,
  WASTE_CATEGORY_LABEL,
  WASTE_CATEGORY_OPTIONS,
} from '@/lib/constants';
import { ADMIN_NAV } from '@/pages/AdminDashboardPage';
import {
  assignmentService,
  type StaffWorkloadSummary,
} from '@/services/assignmentService';
import { campusService } from '@/services/campusService';
import { reportService, type ReportWithRelations } from '@/services/reportService';
import type { Building, ReportStatus, TaskPriority } from '@/types/domain';

export function AdminReportsPage() {
  const { profile } = useAuth();
  const [reports, setReports] = useState<ReportWithRelations[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [staffList, setStaffList] = useState<StaffWorkloadSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [buildingFilter, setBuildingFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  // Active action panel
  const [selectedReport, setSelectedReport] = useState<ReportWithRelations | null>(null);
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignPriority, setAssignPriority] = useState<TaskPriority>('medium');
  const [assignRemarks, setAssignRemarks] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [repList, bList, sList] = await Promise.all([
        reportService.listAllReports(),
        campusService.listBuildings(true),
        assignmentService.listStaffWithWorkload(),
      ]);
      setReports(repList);
      setBuildings(bList);
      setStaffList(sList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    return reportService.subscribeToReports(() => {
      void loadData();
    });
  }, [loadData]);

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && r.wasteCategory !== categoryFilter) return false;
      if (buildingFilter !== 'all' && r.buildingId !== buildingFilter) return false;
      if (dateFilter && !r.submittedAt.startsWith(dateFilter)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          r.reportNumber.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          (r.studentName ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [reports, statusFilter, categoryFilter, buildingFilter, dateFilter, search]);

  async function handleStatusAction(reportId: string, status: ReportStatus, reason?: string) {
    setBusy(true);
    setError(null);
    try {
      await reportService.updateReportAdmin(reportId, {
        status,
        rejectionReason: reason ?? null,
      });
      setSelectedReport(null);
      setRejectReason('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAssign() {
    if (!selectedReport || !profile || !assignStaffId) return;
    setBusy(true);
    setError(null);
    try {
      await assignmentService.assignStaffToReport({
        reportId: selectedReport.id,
        staffId: assignStaffId,
        assignedBy: profile.id,
        priority: assignPriority,
        remarks: assignRemarks,
      });
      setSelectedReport(null);
      setAssignStaffId('');
      setAssignRemarks('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assignment failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      role="admin"
      title="Report Management"
      subtitle="Review student reports, assign cleaning staff, verify completed work, and resolve."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Filters */}
        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, student, note…"
                className="h-10 w-full rounded-xl border border-neutral-200 pl-9 pr-3 text-xs focus:border-forest-600 focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs"
            >
              <option value="all">All Statuses</option>
              {Object.entries(REPORT_STATUS_LABEL).map(([val, lbl]) => (
                <option key={val} value={val}>
                  {lbl}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs"
            >
              <option value="all">All Categories</option>
              {WASTE_CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs"
            >
              <option value="all">All Buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.buildingName}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-10 rounded-xl border border-neutral-200 px-3 text-xs"
            />
          </div>
        </Card>

        {/* Action Drawer for Selected Report */}
        {selectedReport && (
          <Card className="border-forest-200 bg-forest-50/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">
                  Manage {selectedReport.reportNumber}
                </h3>
                <p className="text-xs text-neutral-600">{selectedReport.description}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedReport(null)}>
                Close
              </Button>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {/* Staff Assignment */}
              <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
                  <UserPlus className="h-3.5 w-3.5 text-forest-700" />
                  Assign / Reassign Cleaning Staff
                </h4>
                <select
                  value={assignStaffId}
                  onChange={(e) => setAssignStaffId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-xs"
                >
                  <option value="">Select staff member…</option>
                  {staffList.map((s) => (
                    <option key={s.staffId} value={s.staffId}>
                      {s.fullName} ({s.activeCount} active tasks)
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={assignPriority}
                    onChange={(e) => setAssignPriority(e.target.value as TaskPriority)}
                    className="h-9 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                    <option value="urgent">Urgent Priority</option>
                  </select>
                  <input
                    type="text"
                    value={assignRemarks}
                    onChange={(e) => setAssignRemarks(e.target.value)}
                    placeholder="Instructions (optional)"
                    className="h-9 rounded-lg border border-neutral-200 px-2.5 text-xs"
                  />
                </div>

                <Button
                  size="sm"
                  disabled={!assignStaffId || busy}
                  onClick={() => void handleAssign()}
                >
                  Assign Staff
                </Button>
              </div>

              {/* Workflow & Verification Actions */}
              <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4">
                <h4 className="text-xs font-semibold text-neutral-900">
                  Review, Verification & Resolution
                </h4>
                <div className="flex flex-wrap gap-2">
                  {selectedReport.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void handleStatusAction(selectedReport.id, 'under_review')}
                    >
                      Approve (Under Review)
                    </Button>
                  )}
                  {selectedReport.status === 'completed' && (
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busy}
                      icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() => void handleStatusAction(selectedReport.id, 'verified')}
                    >
                      Verify Cleaning
                    </Button>
                  )}
                  {(selectedReport.status === 'completed' ||
                    selectedReport.status === 'verified') && (
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busy}
                      onClick={() => void handleStatusAction(selectedReport.id, 'resolved')}
                    >
                      Mark Resolved
                    </Button>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Mandatory reason to reject…"
                    className="h-9 flex-1 rounded-lg border border-neutral-200 px-2.5 text-xs"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!rejectReason.trim() || busy}
                    icon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                    onClick={() =>
                      void handleStatusAction(selectedReport.id, 'rejected', rejectReason)
                    }
                  >
                    Reject
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Reports List */}
        <Card>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-neutral-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading reports…
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching reports"
              description="Adjust your filters or wait for new student submissions."
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {filtered.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-neutral-900">
                        {r.reportNumber}
                      </span>
                      <Badge tone={STATUS_BADGE_TONE[r.status]}>
                        {REPORT_STATUS_LABEL[r.status]}
                      </Badge>
                      <Badge tone="neutral">{PRIORITY_LABEL[r.priority]}</Badge>
                      <span className="text-xs text-neutral-500">
                        {WASTE_CATEGORY_LABEL[r.wasteCategory]}
                      </span>
                    </div>
                    <p className="line-clamp-1 text-sm text-neutral-600">{r.description}</p>
                    <p className="text-xs text-neutral-400">
                      {r.buildingName ?? 'Campus Area'} · {r.studentName ?? 'Student'} ·{' '}
                      {new Date(r.submittedAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setSelectedReport(r);
                        setAssignPriority(r.priority);
                      }}
                    >
                      Manage
                    </Button>
                    <Link to={`/admin/reports/${r.id}`}>
                      <Button size="sm" variant="outline">
                        Details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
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
