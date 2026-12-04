import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Loader2, MapPin, MessageSquare, Send } from 'lucide-react';
import { AppShell, type NavItem } from '@/components/layout/AppShell';
import { CampusMap } from '@/components/map/CampusMap';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import {
  PRIORITY_LABEL,
  REPORT_STATUS_LABEL,
  STATUS_BADGE_TONE,
  WASTE_CATEGORY_LABEL,
} from '@/lib/constants';
import { reportService, type ReportDetailBundle } from '@/services/reportService';
import type { UserRole } from '@/types/domain';

interface ReportDetailsPageProps {
  role: UserRole;
  navItems: NavItem[];
  backTo: string;
}

export function ReportDetailsPage({ role, navItems, backTo }: ReportDetailsPageProps) {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const [bundle, setBundle] = useState<ReportDetailBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await reportService.getReportDetails(id);
      setBundle(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load report details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  async function handleComment(e: FormEvent) {
    e.preventDefault();
    if (!id || !profile || !comment.trim() || posting) return;
    setPosting(true);
    try {
      await reportService.addComment(id, profile.id, comment);
      setComment('');
      await loadDetails();
    } finally {
      setPosting(false);
    }
  }

  return (
    <AppShell
      role={role}
      title={bundle ? `Report ${bundle.report.reportNumber}` : 'Report Details'}
      subtitle="Verified photos, GPS location, status history, and comments."
      navItems={navItems}
    >
      <div className="space-y-6">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>

        {loading ? (
          <Card className="flex items-center justify-center py-14 text-xs text-neutral-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading report details…
          </Card>
        ) : error || !bundle ? (
          <Card className="p-6 text-sm text-rose-700">{error ?? 'Report not found.'}</Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-neutral-900">
                      {bundle.report.reportNumber}
                    </h2>
                    <Badge tone={STATUS_BADGE_TONE[bundle.report.status]}>
                      {REPORT_STATUS_LABEL[bundle.report.status]}
                    </Badge>
                    <Badge tone="neutral">{PRIORITY_LABEL[bundle.report.priority]} Priority</Badge>
                  </div>
                  <span className="text-xs text-neutral-500">
                    {new Date(bundle.report.submittedAt).toLocaleString()}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-neutral-700">
                  {bundle.report.description}
                </p>

                {bundle.report.rejectionReason && (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <strong>Rejection Reason:</strong> {bundle.report.rejectionReason}
                  </div>
                )}

                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-neutral-100 pt-4 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-neutral-500">Category</dt>
                    <dd className="mt-0.5 font-medium text-neutral-900">
                      {WASTE_CATEGORY_LABEL[bundle.report.wasteCategory]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Building</dt>
                    <dd className="mt-0.5 font-medium text-neutral-900">
                      {bundle.report.buildingName ?? 'Campus Area'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Zone</dt>
                    <dd className="mt-0.5 font-medium text-neutral-900">
                      {bundle.report.zoneName ?? '—'}
                    </dd>
                  </div>
                </dl>
              </Card>

              {/* Before & After Photos */}
              <Card>
                <h3 className="mb-4 text-sm font-semibold text-neutral-900">
                  Photographic Evidence (Private Signed URLs)
                </h3>
                {bundle.images.length === 0 ? (
                  <p className="text-xs text-neutral-500">No images uploaded.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {bundle.images.map((img) => (
                      <div key={img.id} className="space-y-2">
                        <Badge tone={img.imageType === 'before' ? 'warning' : 'success'}>
                          {img.imageType === 'before' ? 'Before Cleaning' : 'After Cleaning'}
                        </Badge>
                        {img.signedUrl ? (
                          <img
                            src={img.signedUrl}
                            alt={`${img.imageType} waste`}
                            className="h-56 w-full rounded-xl border border-neutral-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-56 items-center justify-center rounded-xl bg-surface-subtle text-xs text-neutral-500">
                            Signed URL unavailable
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Map Location */}
              {bundle.report.latitude != null && bundle.report.longitude != null && (
                <Card>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-neutral-900">
                      <MapPin className="h-4 w-4 text-forest-700" />
                      GPS Coordinates: {bundle.report.latitude}, {bundle.report.longitude}
                    </span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${bundle.report.latitude},${bundle.report.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-forest-700 hover:underline"
                    >
                      Open in Maps
                    </a>
                  </div>
                  <CampusMap
                    reports={[bundle.report]}
                    selectedLat={bundle.report.latitude}
                    selectedLng={bundle.report.longitude}
                    heightClassName="h-60"
                  />
                </Card>
              )}
            </div>

            {/* Right: Status History & Comments */}
            <div className="space-y-6">
              <Card>
                <div className="mb-4 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-forest-700" />
                  <h3 className="text-sm font-semibold text-neutral-900">Status History</h3>
                </div>
                <ol className="space-y-3">
                  {bundle.history.map((h) => (
                    <li key={h.id} className="border-l-2 border-forest-200 pl-3 text-xs">
                      <div className="font-semibold text-neutral-900">
                        {REPORT_STATUS_LABEL[h.newStatus]}
                      </div>
                      <div className="text-neutral-500">
                        {new Date(h.createdAt).toLocaleString()}
                        {h.changedByName ? ` · ${h.changedByName}` : ''}
                      </div>
                      {h.remarks && <div className="mt-1 text-neutral-700">{h.remarks}</div>}
                    </li>
                  ))}
                </ol>
              </Card>

              <Card>
                <div className="mb-4 flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-forest-700" />
                  <h3 className="text-sm font-semibold text-neutral-900">Comments</h3>
                </div>
                <div className="mb-4 max-h-60 space-y-2.5 overflow-y-auto">
                  {bundle.comments.length === 0 ? (
                    <p className="text-xs text-neutral-500">No comments yet.</p>
                  ) : (
                    bundle.comments.map((c) => (
                      <div key={c.id} className="rounded-xl bg-surface-subtle p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-neutral-900">
                            {c.authorName ?? 'User'}
                          </span>
                          <span className="capitalize text-neutral-400">{c.authorRole}</span>
                        </div>
                        <p className="mt-1 text-neutral-700">{c.comment}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleComment} className="flex gap-2">
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Add a remark…"
                    className="h-9 flex-1 rounded-xl border border-neutral-200 px-3 text-xs focus:border-forest-600 focus:outline-none"
                  />
                  <Button type="submit" size="sm" disabled={posting || !comment.trim()}>
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
