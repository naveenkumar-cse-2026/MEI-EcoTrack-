import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  REPORT_STATUS_LABEL,
  STATUS_MARKER_COLOR,
  WASTE_CATEGORY_LABEL,
} from '@/lib/constants';
import { getCampusMapConfig } from '@/services/campusService';
import type { ReportWithRelations } from '@/services/reportService';
import type { Building } from '@/types/domain';

interface CampusMapProps {
  reports?: ReportWithRelations[];
  buildings?: Building[];
  selectedLat?: number | null;
  selectedLng?: number | null;
  onSelectCoordinates?: (lat: number, lng: number) => void;
  onReportClick?: (reportId: string) => void;
  heightClassName?: string;
}

export function CampusMap({
  reports = [],
  buildings = [],
  selectedLat = null,
  selectedLng = null,
  onSelectCoordinates,
  onReportClick,
  heightClassName = 'h-80',
}: CampusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const config = getCampusMapConfig();
    const initialLat = selectedLat ?? config.centerLat;
    const initialLng = selectedLng ?? config.centerLng;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: config.defaultZoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Click-to-pick coordinates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !onSelectCoordinates) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      onSelectCoordinates(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6)),
      );
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [onSelectCoordinates]);

  // Render markers
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Building markers
    for (const b of buildings) {
      if (b.latitude == null || b.longitude == null) continue;
      L.circleMarker([b.latitude, b.longitude], {
        radius: 7,
        color: '#153223',
        fillColor: '#234D36',
        fillOpacity: 0.85,
        weight: 2,
      })
        .bindPopup(
          `<div style="font-family:Inter,sans-serif;font-size:12px;">
            <strong>${b.buildingName}</strong><br/>
            <span style="color:#6b7280;">Code: ${b.buildingCode}</span>
          </div>`,
        )
        .addTo(group);
    }

    // Report markers
    for (const r of reports) {
      if (r.latitude == null || r.longitude == null) continue;
      const color = STATUS_MARKER_COLOR[r.status] ?? '#234D36';
      const marker = L.circleMarker([r.latitude, r.longitude], {
        radius: 8,
        color: '#ffffff',
        fillColor: color,
        fillOpacity: 0.95,
        weight: 2,
      });

      const dateStr = new Date(r.submittedAt).toLocaleDateString();
      const catLabel = WASTE_CATEGORY_LABEL[r.wasteCategory] ?? r.wasteCategory;
      const statusLabel = REPORT_STATUS_LABEL[r.status] ?? r.status;

      marker.bindPopup(
        `<div style="font-family:Inter,sans-serif;font-size:12px;min-width:170px;">
          <div style="font-weight:600;color:#111827;">${r.reportNumber}</div>
          <div style="color:#374151;margin-top:2px;">${catLabel}</div>
          <div style="color:#6b7280;margin-top:2px;">${r.buildingName ?? 'Campus Area'}${
            r.zoneName ? ` · ${r.zoneName}` : ''
          }</div>
          <div style="margin-top:4px;font-weight:600;color:${color};">${statusLabel}</div>
          <div style="color:#9ca3af;font-size:11px;margin-top:2px;">${dateStr}</div>
        </div>`,
      );

      if (onReportClick) {
        marker.on('click', () => onReportClick(r.id));
      }

      marker.addTo(group);
    }

    // Selected pin marker
    if (selectedLat != null && selectedLng != null) {
      L.circleMarker([selectedLat, selectedLng], {
        radius: 9,
        color: '#ffffff',
        fillColor: '#10B981',
        fillOpacity: 1,
        weight: 3,
      })
        .bindPopup('Selected Location')
        .addTo(group);

      map.setView([selectedLat, selectedLng], Math.max(map.getZoom(), 16));
    }
  }, [reports, buildings, selectedLat, selectedLng, onReportClick]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-neutral-200/80 ${heightClassName}`}
    />
  );
}
