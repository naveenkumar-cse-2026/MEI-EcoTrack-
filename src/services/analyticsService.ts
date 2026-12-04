import { WASTE_CATEGORY_LABEL } from '@/lib/constants';
import type { ReportWithRelations } from '@/services/reportService';

export interface AnalyticsSummary {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  avgResolutionHours: number | null;
  byCategory: Array<{ name: string; count: number }>;
  byBuilding: Array<{ name: string; count: number }>;
  byDay: Array<{ date: string; submitted: number; resolved: number }>;
}

export function computeAnalyticsFromReports(reports: ReportWithRelations[]): AnalyticsSummary {
  const total = reports.length;
  let pending = 0;
  let inProgress = 0;
  let resolved = 0;
  let rejected = 0;
  let resolutionHoursSum = 0;
  let resolutionCount = 0;

  const categoryMap = new Map<string, number>();
  const buildingMap = new Map<string, number>();
  const dayMap = new Map<string, { submitted: number; resolved: number }>();

  for (const r of reports) {
    if (r.status === 'pending' || r.status === 'under_review') pending++;
    else if (r.status === 'assigned' || r.status === 'accepted' || r.status === 'in_progress') {
      inProgress++;
    } else if (r.status === 'verified' || r.status === 'resolved' || r.status === 'completed') {
      resolved++;
    } else if (r.status === 'rejected') {
      rejected++;
    }

    if (r.resolvedAt && r.submittedAt) {
      const diffMs = new Date(r.resolvedAt).getTime() - new Date(r.submittedAt).getTime();
      if (diffMs >= 0) {
        resolutionHoursSum += diffMs / (1000 * 60 * 60);
        resolutionCount++;
      }
    }

    const catLabel = WASTE_CATEGORY_LABEL[r.wasteCategory] ?? r.wasteCategory;
    categoryMap.set(catLabel, (categoryMap.get(catLabel) ?? 0) + 1);

    const bName = r.buildingName || 'Unassigned / Outdoor';
    buildingMap.set(bName, (buildingMap.get(bName) ?? 0) + 1);

    const dayKey = r.submittedAt.slice(0, 10);
    const existing = dayMap.get(dayKey) ?? { submitted: 0, resolved: 0 };
    existing.submitted += 1;
    if (r.status === 'resolved' || r.status === 'verified') {
      existing.resolved += 1;
    }
    dayMap.set(dayKey, existing);
  }

  return {
    total,
    pending,
    inProgress,
    resolved,
    rejected,
    avgResolutionHours:
      resolutionCount > 0 ? Number((resolutionHoursSum / resolutionCount).toFixed(1)) : null,
    byCategory: Array.from(categoryMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    byBuilding: Array.from(buildingMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    byDay: Array.from(dayMap.entries())
      .map(([date, counts]) => ({ date, ...counts }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export function exportReportsToCsv(reports: ReportWithRelations[], excelCompatible = false): void {
  const headers = [
    'Report Number',
    'Category',
    'Status',
    'Priority',
    'Building',
    'Zone',
    'Student',
    'Latitude',
    'Longitude',
    'Submitted At',
    'Resolved At',
    'Description',
  ];

  const escapeCsv = (val: unknown) => {
    const str = val == null ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = reports.map((r) =>
    [
      r.reportNumber,
      WASTE_CATEGORY_LABEL[r.wasteCategory] ?? r.wasteCategory,
      r.status,
      r.priority,
      r.buildingName ?? '',
      r.zoneName ?? '',
      r.studentName ?? '',
      r.latitude ?? '',
      r.longitude ?? '',
      r.submittedAt,
      r.resolvedAt ?? '',
      r.description,
    ]
      .map(escapeCsv)
      .join(','),
  );

  const csvBody = [headers.join(','), ...rows].join('\n');
  const content = excelCompatible ? `\uFEFF${csvBody}` : csvBody;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `mei-ecotrack-reports-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
