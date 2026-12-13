import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MapPin,
  Navigation,
  Play,
  Trash2,
  Upload,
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
} from '@/lib/constants';
import { compressImageIfNeeded, validateImageFile } from '@/lib/imageUtils';
import { STAFF_NAV } from '@/pages/StaffDashboardPage';
import { assignmentService, type StaffTaskItem } from '@/services/assignmentService';

export function StaffTasksPage() {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState<StaffTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Per-task after-cleaning photo + remarks state
  const [afterPhotos, setAfterPhotos] = useState<Record<string, File>>({});
  const [afterPreviews, setAfterPreviews] = useState<Record<string, string>>({});
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  const loadTasks = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const list = await assignmentService.listTasksForStaff(profile.id);
      setTasks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadTasks();
    if (!profile) return;
    return assignmentService.subscribeToAssignments(profile.id, () => {
      void loadTasks();
    });
  }, [loadTasks, profile]);

  async function handleSelectAfterPhoto(assignmentId: string, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    const err = validateImageFile(file);
    if (err) {
      setError(err);
      return;
    }

    const compressed = await compressImageIfNeeded(file);
    setAfterPhotos((prev) => ({ ...prev, [assignmentId]: compressed }));
    setAfterPreviews((prev) => {
      if (prev[assignmentId]) URL.revokeObjectURL(prev[assignmentId]);
      return {
        ...prev,
        [assignmentId]: URL.createObjectURL(compressed),
      };
    });
  }

  function handleRemoveAfterPhoto(assignmentId: string) {
    setAfterPhotos((prev) => {
      const next = { ...prev };
      delete next[assignmentId];
      return next;
    });
    setAfterPreviews((prev) => {
      const next = { ...prev };
      if (next[assignmentId]) URL.revokeObjectURL(next[assignmentId]);
      delete next[assignmentId];
      return next;
    });
  }

  async function handleAccept(t: StaffTaskItem) {
    setBusyId(t.assignment.id);
    setError(null);
    try {
      await assignmentService.acceptTask(t.assignment.id, t.report.id);
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept task.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleStart(t: StaffTaskItem) {
    setBusyId(t.assignment.id);
    setError(null);
    try {
      await assignmentService.startCleaning(t.assignment.id, t.report.id);
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start cleaning.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleComplete(t: StaffTaskItem) {
    if (!profile) return;
    const afterFile = afterPhotos[t.assignment.id];
    if (!afterFile) {
      setError('An after-cleaning photograph is required before submitting completion.');
      return;
    }

    setBusyId(t.assignment.id);
    setError(null);
    try {
      await assignmentService.completeCleaningWithPhoto({
        assignmentId: t.assignment.id,
        reportId: t.report.id,
        staffId: profile.id,
        afterPhotoFile: afterFile,
        remarks: remarksMap[t.assignment.id],
      });
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit completed work.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AppShell
      role="staff"
      title="My Assigned Tasks"
      subtitle="Accept assignments, navigate to location, and upload after-cleaning proof."
      navItems={STAFF_NAV}
    >
      <div className="space-y-6">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <Card className="flex items-center justify-center py-12 text-xs text-neutral-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading assigned tasks…
          </Card>
        ) : tasks.length === 0 ? (
          <Card>
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" />}
              title="No assigned tasks"
              description="When an Admin assigns a campus waste report to you, it will appear here."
            />
          </Card>
        ) : (
          <div className="space-y-5">
            {tasks.map((t) => {
              const status = t.assignment.assignmentStatus;
              const busy = busyId === t.assignment.id;
              const previewAfter = afterPreviews[t.assignment.id] || t.afterImageUrl;

              return (
                <Card key={t.assignment.id} className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-neutral-900">
                          {t.report.reportNumber}
                        </span>
                        <Badge tone={STATUS_BADGE_TONE[t.report.status]}>
                          {REPORT_STATUS_LABEL[t.report.status]}
                        </Badge>
                        <Badge tone="neutral">{PRIORITY_LABEL[t.report.priority]} Priority</Badge>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">
                        {WASTE_CATEGORY_LABEL[t.report.wasteCategory]} ·{' '}
                        {t.report.buildingName ?? 'Campus Area'}
                        {t.report.zoneName ? ` · ${t.report.zoneName}` : ''} · Assigned{' '}
                        {new Date(t.assignment.assignedAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {t.report.latitude != null && t.report.longitude != null && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${t.report.latitude},${t.report.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button size="sm" variant="outline" icon={<Navigation className="h-3.5 w-3.5" />}>
                            Navigate
                          </Button>
                        </a>
                      )}
                      <Link to={`/staff/reports/${t.report.id}`}>
                        <Button size="sm" variant="ghost">
                          Details
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <p className="text-sm text-neutral-700">{t.report.description}</p>

                  {t.report.latitude != null && t.report.longitude != null && (
                    <p className="flex items-center gap-1.5 text-xs text-neutral-500">
                      <MapPin className="h-3.5 w-3.5 text-forest-700" />
                      GPS: {t.report.latitude}, {t.report.longitude}
                    </p>
                  )}

                  {/* Before & After Photos */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-neutral-600">Before Cleaning</span>
                      {t.beforeImageUrl ? (
                        <img
                          src={t.beforeImageUrl}
                          alt="Before cleaning"
                          className="h-44 w-full rounded-xl border border-neutral-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-44 items-center justify-center rounded-xl bg-surface-subtle text-xs text-neutral-400">
                          No before photo
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-neutral-600">
                        After Cleaning {status === 'in_progress' && '(Required)'}
                      </span>
                      {previewAfter ? (
                        <img
                          src={previewAfter}
                          alt="After cleaning"
                          className="h-44 w-full rounded-xl border border-neutral-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-surface-muted text-xs text-neutral-400">
                          Upload after-cleaning photo when finishing
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Staff Actions */}
                  <div className="border-t border-neutral-100 pt-4">
                    {status === 'assigned' && (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleAccept(t)}
                        icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      >
                        {busy ? 'Accepting…' : 'Accept Assignment'}
                      </Button>
                    )}

                    {status === 'accepted' && (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleStart(t)}
                        icon={<Play className="h-3.5 w-3.5" />}
                      >
                        {busy ? 'Starting…' : 'Start Cleaning'}
                      </Button>
                    )}

                    {status === 'in_progress' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50">
                            <Upload className="h-4 w-4 text-forest-700" />
                            Upload After Photo
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                              onChange={(e) => void handleSelectAfterPhoto(t.assignment.id, e)}
                              className="hidden"
                            />
                          </label>
                          {afterPhotos[t.assignment.id] && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                              onClick={() => handleRemoveAfterPhoto(t.assignment.id)}
                            >
                              Remove
                            </Button>
                          )}
                          <input
                            type="text"
                            value={remarksMap[t.assignment.id] ?? ''}
                            onChange={(e) =>
                              setRemarksMap((prev) => ({
                                ...prev,
                                [t.assignment.id]: e.target.value,
                              }))
                            }
                            placeholder="Completion remarks (optional)"
                            className="h-9 flex-1 min-w-[200px] rounded-xl border border-neutral-200 px-3 text-xs"
                          />
                        </div>

                        <Button
                          size="sm"
                          disabled={busy || !afterPhotos[t.assignment.id]}
                          onClick={() => void handleComplete(t)}
                          icon={
                            busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )
                          }
                        >
                          Submit Completed Work for Admin Verification
                        </Button>
                      </div>
                    )}

                    {status === 'completed' && (
                      <p className="text-xs font-medium text-emerald-700">
                        Submitted for Admin verification. Staff cannot self-verify completed tasks.
                      </p>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
