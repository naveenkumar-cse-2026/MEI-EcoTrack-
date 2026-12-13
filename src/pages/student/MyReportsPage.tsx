import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CloudUpload,
  FileText,
  ImagePlus,
  Loader2,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import {
  REPORT_STATUS_LABEL,
  STATUS_BADGE_TONE,
  WASTE_CATEGORY_LABEL,
} from '@/lib/constants';
import { offlineDraftsStore, type OfflineReportDraft } from '@/lib/offlineDrafts';
import { STUDENT_NAV } from '@/pages/StudentDashboardPage';
import { reportService, type ReportWithRelations } from '@/services/reportService';

const DRAFT_BADGE: Record<
  OfflineReportDraft['syncState'],
  { label: string; tone: 'warning' | 'info' | 'success' | 'danger' }
> = {
  saved_offline: { label: 'Saved Offline', tone: 'warning' },
  waiting_sync: { label: 'Waiting for Sync', tone: 'info' },
  uploading: { label: 'Uploading…', tone: 'info' },
  synced: { label: 'Successfully Submitted', tone: 'success' },
  sync_failed: { label: 'Sync Failed', tone: 'danger' },
};

export function MyReportsPage() {
  const { profile } = useAuth();
  const [reports, setReports] = useState<ReportWithRelations[]>([]);
  const [drafts, setDrafts] = useState<OfflineReportDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const [repList, draftList] = await Promise.all([
        reportService.listStudentReports(profile.id).catch(() => []),
        offlineDraftsStore.listByStudent(profile.id).catch(() => []),
      ]);
      setReports(repList);
      setDrafts(draftList);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function syncDraft(draft: OfflineReportDraft) {
    if (!profile || !navigator.onLine || syncingId) return;
    if (!draft.photoBlob) {
      await offlineDraftsStore.saveDraft({
        ...draft,
        syncState: 'sync_failed',
        lastError: 'Draft has no photograph attached. Please recreate with a photo.',
        updatedAt: new Date().toISOString(),
      });
      await loadData();
      return;
    }

    setSyncingId(draft.localId);
    try {
      await offlineDraftsStore.saveDraft({
        ...draft,
        syncState: 'uploading',
        updatedAt: new Date().toISOString(),
      });
      await loadData();

      const file = new File(
        [draft.photoBlob],
        draft.photoFilename || 'offline-draft.jpg',
        { type: draft.photoMimeType || 'image/jpeg' },
      );

      await reportService.createReport({
        studentId: profile.id,
        wasteCategory: draft.wasteCategory,
        buildingId: draft.buildingId,
        zoneId: draft.zoneId,
        description: draft.description,
        latitude: draft.latitude,
        longitude: draft.longitude,
        photoFile: file,
      });

      await offlineDraftsStore.deleteDraft(draft.localId);
      await loadData();
    } catch (err) {
      await offlineDraftsStore.saveDraft({
        ...draft,
        syncState: 'sync_failed',
        lastError: err instanceof Error ? err.message : 'Sync failed',
        updatedAt: new Date().toISOString(),
      });
      await loadData();
    } finally {
      setSyncingId(null);
    }
  }

  async function removeDraft(localId: string) {
    await offlineDraftsStore.deleteDraft(localId);
    await loadData();
  }

  return (
    <AppShell
      role="student"
      title="My Reports"
      subtitle="Track your submitted campus reports and manage offline drafts."
      navItems={STUDENT_NAV}
    >
      <div className="space-y-6">
        {/* Offline Drafts Section (Clearly Separated) */}
        {drafts.length > 0 && (
          <Card className="border-amber-200/80 bg-amber-50/40">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <WifiOff className="h-4 w-4 text-amber-700" />
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900">
                    Offline Drafts (Not Yet Submitted)
                  </h2>
                  <p className="text-xs text-neutral-600">
                    Stored locally on this device until synced to Supabase.
                  </p>
                </div>
              </div>
              <Badge tone="warning">{drafts.length} Drafts</Badge>
            </div>

            <div className="space-y-3">
              {drafts.map((d) => {
                const badge = DRAFT_BADGE[d.syncState];
                return (
                  <div
                    key={d.localId}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200/70 bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                        <span className="text-xs font-medium text-neutral-700">
                          {WASTE_CATEGORY_LABEL[d.wasteCategory]}
                        </span>
                      </div>
                      <p className="text-sm text-neutral-800">{d.description}</p>
                      {d.lastError && <p className="text-xs text-rose-700">{d.lastError}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={syncingId === d.localId || !navigator.onLine}
                        icon={
                          syncingId === d.localId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CloudUpload className="h-3.5 w-3.5" />
                          )
                        }
                        onClick={() => void syncDraft(d)}
                      >
                        Sync Now
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void removeDraft(d.localId)}
                        icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Submitted Reports */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-neutral-900">Submitted Reports</h2>
              <p className="text-xs text-neutral-500">Confirmed records in Supabase PostgreSQL</p>
            </div>
            <Link to="/student/report">
              <Button size="sm" icon={<ImagePlus className="h-3.5 w-3.5" />}>
                New Report
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-neutral-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading reports…
            </div>
          ) : reports.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No submitted reports yet"
              description="Reports you submit will appear here with their unique report number and live status history."
              action={
                <Link to="/student/report">
                  <Button size="sm">Report Waste</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-neutral-100">
              {reports.map((r) => (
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
                      <span className="text-xs text-neutral-500">
                        {WASTE_CATEGORY_LABEL[r.wasteCategory]}
                      </span>
                    </div>
                    <p className="line-clamp-1 text-sm text-neutral-600">{r.description}</p>
                    <p className="text-xs text-neutral-400">
                      {r.buildingName ?? 'Campus Area'} ·{' '}
                      {new Date(r.submittedAt).toLocaleString()}
                    </p>
                  </div>

                  <Link to={`/student/reports/${r.id}`}>
                    <Button variant="outline" size="sm">
                      View Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
