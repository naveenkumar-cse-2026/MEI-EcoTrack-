import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Compass,
  ImagePlus,
  Loader2,
  MapPin,
  RefreshCw,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { CampusMap } from '@/components/map/CampusMap';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import { WASTE_CATEGORY_OPTIONS } from '@/lib/constants';
import { compressImageIfNeeded, validateImageFile } from '@/lib/imageUtils';
import { offlineDraftsStore } from '@/lib/offlineDrafts';
import { STUDENT_NAV } from '@/pages/StudentDashboardPage';
import { campusService } from '@/services/campusService';
import { reportService } from '@/services/reportService';
import type { Building, CampusZone, WasteCategory } from '@/types/domain';

export function ReportWastePage() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [zones, setZones] = useState<CampusZone[]>([]);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [wasteCategory, setWasteCategory] = useState<WasteCategory>('plastic');
  const [buildingId, setBuildingId] = useState<string>('');
  const [zoneId, setZoneId] = useState<string>('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'requesting' | 'captured' | 'denied'>('idle');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [uploadStage, setUploadStage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submittedNumber, setSubmittedNumber] = useState<string | null>(null);
  const [savedDraftNotice, setSavedDraftNotice] = useState(false);

  useEffect(() => {
    void campusService.listBuildings().then(setBuildings).catch(() => {});
  }, []);

  useEffect(() => {
    if (!buildingId) {
      setZones([]);
      setZoneId('');
      return;
    }
    void campusService
      .listZones(buildingId)
      .then((list) => {
        setZones(list);
        setZoneId('');
      })
      .catch(() => {});
  }, [buildingId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function requestGps() {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setGpsStatus('captured');
      },
      () => {
        setGpsStatus('denied');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  useEffect(() => {
    requestGps();
  }, []);

  async function handleFileSelection(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    const compressed = await compressImageIfNeeded(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhotoFile(compressed);
    setPreviewUrl(URL.createObjectURL(compressed));
  }

  function clearPhoto() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhotoFile(null);
    setPreviewUrl(null);
  }

  async function handleSaveOfflineDraft() {
    if (!profile) return;
    setError(null);

    if (description.trim().length < 5) {
      setError('Please add a brief description before saving an offline draft.');
      return;
    }

    await offlineDraftsStore.saveDraft({
      localId: crypto.randomUUID(),
      studentId: profile.id,
      wasteCategory,
      buildingId: buildingId || null,
      zoneId: zoneId || null,
      description: description.trim(),
      latitude,
      longitude,
      photoBlob: photoFile,
      photoFilename: photoFile?.name ?? null,
      photoMimeType: photoFile?.type ?? null,
      syncState: 'saved_offline',
      lastError: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    setSavedDraftNotice(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!profile || submitting) return;

    setError(null);

    if (!photoFile) {
      setError('Please capture or upload a waste photograph.');
      return;
    }

    if (description.trim().length < 8) {
      setError('Please describe the waste location and issue (at least 8 characters).');
      return;
    }

    if (!navigator.onLine) {
      await handleSaveOfflineDraft();
      return;
    }

    setSubmitting(true);
    setUploadStage('Saving report & uploading photograph…');
    try {
      const created = await reportService.createReport({
        studentId: profile.id,
        wasteCategory,
        buildingId: buildingId || null,
        zoneId: zoneId || null,
        description,
        latitude,
        longitude,
        photoFile,
      });

      setSubmittedNumber(created.reportNumber);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to submit report to server. You can save it as an offline draft.',
      );
    } finally {
      setSubmitting(false);
      setUploadStage(null);
    }
  }

  if (submittedNumber) {
    return (
      <AppShell
        role="student"
        title="Report Submitted"
        subtitle="Confirmed by MEI EcoTrack backend"
        navItems={STUDENT_NAV}
      >
        <Card className="mx-auto max-w-lg p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-neutral-900">
            Waste Report Confirmed
          </h2>
          <p className="mt-2 text-sm text-neutral-600">
            Your report has been saved to PostgreSQL with status <strong>Pending</strong>.
          </p>
          <div className="mt-4 inline-flex items-center rounded-xl border border-forest-200 bg-forest-50 px-4 py-2 text-sm font-semibold text-forest-800">
            {submittedNumber}
          </div>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button variant="primary" onClick={() => navigate('/student/my-reports')}>
              View My Reports
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSubmittedNumber(null);
                clearPhoto();
                setDescription('');
              }}
            >
              Submit Another Report
            </Button>
          </div>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      role="student"
      title="Report Waste"
      subtitle="Capture a photo, attach campus location, and submit in real time."
      navItems={STUDENT_NAV}
    >
      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-5" noValidate>
        {/* Left: Photo & Map */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-900">1. Waste Photograph</h2>
              <Badge tone="neutral">Max 10 MB</Badge>
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleFileSelection}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelection}
              className="hidden"
            />

            {previewUrl ? (
              <div className="space-y-3">
                <img
                  src={previewUrl}
                  alt="Selected waste preview"
                  className="h-56 w-full rounded-2xl border border-neutral-200 object-cover"
                />
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span className="truncate">{photoFile?.name}</span>
                  <span>{((photoFile?.size ?? 0) / 1024).toFixed(0)} KB</span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    icon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => galleryInputRef.current?.click()}
                  >
                    Replace
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                    onClick={clearPhoto}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-neutral-300 bg-surface-muted px-4 py-8 text-xs font-medium text-neutral-700 transition-colors hover:border-forest-500 hover:bg-forest-50/40"
                >
                  <Camera className="h-6 w-6 text-forest-700" />
                  Open Camera
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-neutral-300 bg-surface-muted px-4 py-8 text-xs font-medium text-neutral-700 transition-colors hover:border-forest-500 hover:bg-forest-50/40"
                >
                  <ImagePlus className="h-6 w-6 text-forest-700" />
                  Choose Gallery
                </button>
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-forest-700" />
                <h2 className="text-sm font-semibold text-neutral-900">2. GPS Location</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={requestGps} icon={<Compass className="h-3.5 w-3.5" />}>
                Detect GPS
              </Button>
            </div>

            {gpsStatus === 'requesting' && (
              <p className="mb-2 text-xs text-neutral-500">Requesting GPS coordinates…</p>
            )}
            {gpsStatus === 'denied' && (
              <p className="mb-2 text-xs text-amber-700">
                GPS permission denied or unavailable. Tap the map below to pin location manually, or
                select a campus building.
              </p>
            )}
            {latitude != null && longitude != null && (
              <p className="mb-2 text-xs font-medium text-forest-700">
                Pinned: {latitude}, {longitude}
              </p>
            )}

            <CampusMap
              buildings={buildings}
              selectedLat={latitude}
              selectedLng={longitude}
              onSelectCoordinates={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
                setGpsStatus('captured');
              }}
              heightClassName="h-56"
            />
          </Card>
        </div>

        {/* Right: Category, Building, Description, Submit */}
        <Card className="space-y-5 lg:col-span-3">
          <h2 className="text-base font-semibold text-neutral-900">3. Report Details</h2>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {savedDraftNotice && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <span className="flex items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0" />
                Saved locally as an <strong>Offline Draft</strong> (not yet submitted).
              </span>
              <Link to="/student/my-reports" className="font-semibold underline">
                View Drafts
              </Link>
            </div>
          )}

          <div>
            <label htmlFor="waste-cat" className="mb-1.5 block text-xs font-medium text-neutral-700">
              Waste Category
            </label>
            <select
              id="waste-cat"
              value={wasteCategory}
              onChange={(e) => setWasteCategory(e.target.value as WasteCategory)}
              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm focus:border-forest-600 focus:outline-none"
            >
              {WASTE_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="building" className="mb-1.5 block text-xs font-medium text-neutral-700">
                Campus Building
              </label>
              <select
                id="building"
                value={buildingId}
                onChange={(e) => setBuildingId(e.target.value)}
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm focus:border-forest-600 focus:outline-none"
              >
                <option value="">Select building (optional)</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.buildingName} ({b.buildingCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="zone" className="mb-1.5 block text-xs font-medium text-neutral-700">
                Campus Zone
              </label>
              <select
                id="zone"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                disabled={!buildingId || zones.length === 0}
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm focus:border-forest-600 focus:outline-none disabled:bg-neutral-50"
              >
                <option value="">
                  {zones.length === 0 ? 'No zones configured' : 'Select zone (optional)'}
                </option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.zoneName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="desc" className="mb-1.5 block text-xs font-medium text-neutral-700">
              Description
            </label>
            <textarea
              id="desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the waste issue, landmark, or urgency (e.g., overflowing bin near Ground Floor corridor)."
              className="w-full rounded-xl border border-neutral-200 p-3.5 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
              required
            />
          </div>

          {uploadStage && (
            <div className="flex items-center gap-2 text-xs font-medium text-forest-700">
              <Loader2 className="h-4 w-4 animate-spin" />
              {uploadStage}
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-neutral-100 pt-4 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="outline"
              icon={<WifiOff className="h-4 w-4" />}
              onClick={() => void handleSaveOfflineDraft()}
              disabled={submitting}
            >
              Save Offline Draft
            </Button>

            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting…
                </>
              ) : (
                'Submit Waste Report'
              )}
            </Button>
          </div>
        </Card>
      </form>
    </AppShell>
  );
}
