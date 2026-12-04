import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download, Printer } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { REPORT_STATUS_LABEL, WASTE_CATEGORY_OPTIONS } from '@/lib/constants';
import { ADMIN_NAV } from '@/pages/AdminDashboardPage';
import {
  computeAnalyticsFromReports,
  exportReportsToCsv,
} from '@/services/analyticsService';
import { campusService } from '@/services/campusService';
import { reportService, type ReportWithRelations } from '@/services/reportService';
import type { Building } from '@/types/domain';

const PIE_COLORS = ['#234D36', '#10B981', '#427D5C', '#0284C7', '#D97706', '#6B7280', '#EA580C', '#0D9488'];

export function AdminAnalyticsPage() {
  const [reports, setReports] = useState<ReportWithRelations[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);

  const [rangePreset, setRangePreset] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadData = useCallback(async () => {
    const [repList, bList] = await Promise.all([
      reportService.listAllReports().catch(() => []),
      campusService.listBuildings(true).catch(() => []),
    ]);
    setReports(repList);
    setBuildings(bList);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredReports = useMemo(() => {
    const now = new Date();
    return reports.filter((r) => {
      const dt = new Date(r.submittedAt);
      if (rangePreset === 'today') {
        if (dt.toISOString().slice(0, 10) !== now.toISOString().slice(0, 10)) return false;
      } else if (rangePreset === '7d') {
        if (now.getTime() - dt.getTime() > 7 * 86400000) return false;
      } else if (rangePreset === '30d') {
        if (now.getTime() - dt.getTime() > 30 * 86400000) return false;
      } else if (rangePreset === 'custom') {
        const dStr = dt.toISOString().slice(0, 10);
        if (startDate && dStr < startDate) return false;
        if (endDate && dStr > endDate) return false;
      }

      if (buildingFilter !== 'all' && r.buildingId !== buildingFilter) return false;
      if (categoryFilter !== 'all' && r.wasteCategory !== categoryFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [reports, rangePreset, startDate, endDate, buildingFilter, categoryFilter, statusFilter]);

  const analytics = useMemo(
    () => computeAnalyticsFromReports(filteredReports),
    [filteredReports],
  );

  return (
    <AppShell
      role="admin"
      title="Analytics & Exports"
      subtitle="Live Supabase metrics, trends, and audit-ready CSV exports."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-6">
        {/* Filters & Export Bar */}
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['today', 'Today'],
                  ['7d', 'Last 7 Days'],
                  ['30d', 'Last 30 Days'],
                  ['all', 'All Time'],
                  ['custom', 'Custom'],
                ] as const
              ).map(([val, lbl]) => (
                <Button
                  key={val}
                  size="sm"
                  variant={rangePreset === val ? 'primary' : 'outline'}
                  onClick={() => setRangePreset(val)}
                >
                  {lbl}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                icon={<Download className="h-3.5 w-3.5" />}
                disabled={filteredReports.length === 0}
                onClick={() => exportReportsToCsv(filteredReports, false)}
              >
                CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                icon={<Download className="h-3.5 w-3.5" />}
                disabled={filteredReports.length === 0}
                onClick={() => exportReportsToCsv(filteredReports, true)}
              >
                Excel CSV
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={<Printer className="h-3.5 w-3.5" />}
                onClick={() => window.print()}
              >
                Print
              </Button>
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {rangePreset === 'custom' && (
              <>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 rounded-xl border border-neutral-200 px-2.5 text-xs"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9 rounded-xl border border-neutral-200 px-2.5 text-xs"
                />
              </>
            )}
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
          </div>
        </Card>

        {/* Summary KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Filtered Reports" value={analytics.total} icon={<BarChart3 className="h-5 w-5" />} />
          <StatCard label="Pending / Review" value={analytics.pending} icon={<BarChart3 className="h-5 w-5" />} accent="amber" />
          <StatCard label="Resolved" value={analytics.resolved} icon={<BarChart3 className="h-5 w-5" />} accent="emerald" />
          <StatCard
            label="Avg Resolution (hrs)"
            value={analytics.avgResolutionHours ?? '—'}
            icon={<BarChart3 className="h-5 w-5" />}
          />
        </div>

        {analytics.total === 0 ? (
          <Card>
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No analytics data for this filter"
              description="Charts render exclusively from real Supabase report records. Submit or adjust filters to view trends."
            />
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Line Chart: Submission vs Resolution Trend */}
            <Card>
              <h3 className="mb-4 text-sm font-semibold text-neutral-900">
                Daily Submission & Resolution Trend
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.byDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="submitted" stroke="#234D36" strokeWidth={2} name="Submitted" />
                    <Line type="monotone" dataKey="resolved" stroke="#10B981" strokeWidth={2} name="Resolved" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Pie Chart: Category Distribution */}
            <Card>
              <h3 className="mb-4 text-sm font-semibold text-neutral-900">
                Waste Category Distribution
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.byCategory}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      label
                    >
                      {analytics.byCategory.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Bar Chart: Building-wise Reports */}
            <Card>
              <h3 className="mb-4 text-sm font-semibold text-neutral-900">
                Building-Wise Waste Reports
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byBuilding}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#234D36" radius={[6, 6, 0, 0]} name="Reports" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Area Chart: Cumulative Volume */}
            <Card>
              <h3 className="mb-4 text-sm font-semibold text-neutral-900">
                Daily Report Volume
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.byDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="submitted"
                      stroke="#234D36"
                      fill="#E0ECE4"
                      name="Submitted"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
