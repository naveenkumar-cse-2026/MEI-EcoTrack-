import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Building2, CheckCircle2, MapPin, Plus } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { CampusMap } from '@/components/map/CampusMap';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import { CAMPUS_ZONE_LABEL, CAMPUS_ZONE_OPTIONS } from '@/lib/constants';
import { ADMIN_NAV } from '@/pages/AdminDashboardPage';
import {
  campusService,
  getCampusMapConfig,
  saveCampusMapConfig,
} from '@/services/campusService';
import type { Building, CampusZone, CampusZoneType } from '@/types/domain';

export function CampusSettingsPage() {
  const { profile } = useAuth();
  const initialConfig = getCampusMapConfig();

  const [centerLat, setCenterLat] = useState(String(initialConfig.centerLat));
  const [centerLng, setCenterLng] = useState(String(initialConfig.centerLng));
  const [boundaryNotes, setBoundaryNotes] = useState(initialConfig.boundaryNotes);
  const [configSaved, setConfigSaved] = useState(false);

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [zones, setZones] = useState<CampusZone[]>([]);

  // New building form
  const [bName, setBName] = useState('');
  const [bCode, setBCode] = useState('');
  const [bLat, setBLat] = useState<number | null>(null);
  const [bLng, setBLng] = useState<number | null>(null);

  // New zone form
  const [zName, setZName] = useState('');
  const [zType, setZType] = useState<CampusZoneType>('academic_block');
  const [zBuildingId, setZBuildingId] = useState('');

  const loadLocations = useCallback(async () => {
    const [bList, zList] = await Promise.all([
      campusService.listBuildings(true).catch(() => []),
      campusService.listZones(undefined, true).catch(() => []),
    ]);
    setBuildings(bList);
    setZones(zList);
  }, []);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  function handleSaveMapConfig(e: FormEvent) {
    e.preventDefault();
    const lat = Number(centerLat);
    const lng = Number(centerLng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;
    saveCampusMapConfig({
      centerLat: lat,
      centerLng: lng,
      defaultZoom: 16,
      boundaryNotes,
    });
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 2500);
  }

  async function handleCreateBuilding(e: FormEvent) {
    e.preventDefault();
    if (!profile || !bName.trim() || !bCode.trim()) return;
    await campusService.createBuilding({
      buildingName: bName,
      buildingCode: bCode,
      latitude: bLat,
      longitude: bLng,
      createdBy: profile.id,
    });
    setBName('');
    setBCode('');
    setBLat(null);
    setBLng(null);
    await loadLocations();
  }

  async function handleCreateZone(e: FormEvent) {
    e.preventDefault();
    if (!profile || !zName.trim()) return;
    await campusService.createZone({
      buildingId: zBuildingId || null,
      zoneName: zName,
      zoneType: zType,
      createdBy: profile.id,
    });
    setZName('');
    await loadLocations();
  }

  return (
    <AppShell
      role="admin"
      title="Campus Configuration & Buildings"
      subtitle="Configure actual MEI campus coordinates, buildings, departments, hostels, and waste collection points."
      navItems={ADMIN_NAV}
    >
      <div className="space-y-6">
        {/* Campus Center Config */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-forest-700" />
              <h2 className="text-base font-semibold text-neutral-900">
                Campus Coordinates & Boundaries
              </h2>
            </div>
            {configSaved && (
              <Badge tone="success">
                <CheckCircle2 className="h-3 w-3" /> Saved
              </Badge>
            )}
          </div>

          <form onSubmit={handleSaveMapConfig} className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-700">
                Campus Center Latitude
              </label>
              <input
                type="text"
                value={centerLat}
                onChange={(e) => setCenterLat(e.target.value)}
                className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-700">
                Campus Center Longitude
              </label>
              <input
                type="text"
                value={centerLng}
                onChange={(e) => setCenterLng(e.target.value)}
                className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-700">
                Boundary Notes
              </label>
              <input
                type="text"
                value={boundaryNotes}
                onChange={(e) => setBoundaryNotes(e.target.value)}
                className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" size="sm">
                Save Campus Map Center
              </Button>
            </div>
          </form>
        </Card>

        {/* Buildings */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-forest-700" />
              <h2 className="text-base font-semibold text-neutral-900">Add Campus Building</h2>
            </div>

            <form onSubmit={handleCreateBuilding} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={bName}
                  onChange={(e) => setBName(e.target.value)}
                  placeholder="Building Name (e.g., Main Block)"
                  className="h-10 rounded-xl border border-neutral-200 px-3 text-xs"
                  required
                />
                <input
                  type="text"
                  value={bCode}
                  onChange={(e) => setBCode(e.target.value)}
                  placeholder="Code (e.g., MEI-MB)"
                  className="h-10 rounded-xl border border-neutral-200 px-3 text-xs uppercase"
                  required
                />
              </div>
              <p className="text-xs text-neutral-500">
                Tap the map to pin building coordinates:{' '}
                {bLat != null && bLng != null ? `${bLat}, ${bLng}` : 'Optional'}
              </p>
              <CampusMap
                buildings={buildings}
                selectedLat={bLat}
                selectedLng={bLng}
                onSelectCoordinates={(lat, lng) => {
                  setBLat(lat);
                  setBLng(lng);
                }}
                heightClassName="h-48"
              />
              <Button type="submit" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
                Add Building
              </Button>
            </form>

            <div className="divide-y divide-neutral-100 pt-2">
              {buildings.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-neutral-900">{b.buildingName}</span>{' '}
                    <span className="text-neutral-400">({b.buildingCode})</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void campusService
                        .toggleBuildingActive(b.id, !b.isActive)
                        .then(loadLocations)
                    }
                  >
                    {b.isActive ? 'Disable' : 'Enable'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          {/* Campus Zones */}
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-neutral-900">
              Add Campus Zone / Collection Point
            </h2>

            <form onSubmit={handleCreateZone} className="space-y-3">
              <input
                type="text"
                value={zName}
                onChange={(e) => setZName(e.target.value)}
                placeholder="Zone Name (e.g., CSE Lab Corridor, Boys Hostel Gate)"
                className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-xs"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={zType}
                  onChange={(e) => setZType(e.target.value as CampusZoneType)}
                  className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs"
                >
                  {CAMPUS_ZONE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <select
                  value={zBuildingId}
                  onChange={(e) => setZBuildingId(e.target.value)}
                  className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs"
                >
                  <option value="">Standalone / Outdoor</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.buildingName}
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
                Add Campus Zone
              </Button>
            </form>

            <div className="divide-y divide-neutral-100 pt-2">
              {zones.map((z) => (
                <div key={z.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-neutral-900">{z.zoneName}</span>{' '}
                    <Badge tone="neutral">{CAMPUS_ZONE_LABEL[z.zoneType]}</Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void campusService.toggleZoneActive(z.id, !z.isActive).then(loadLocations)
                    }
                  >
                    {z.isActive ? 'Disable' : 'Enable'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
