import { supabase } from '@/lib/supabase';
import type { Building, CampusZone, CampusZoneType } from '@/types/domain';

export interface CampusMapConfig {
  centerLat: number;
  centerLng: number;
  defaultZoom: number;
  boundaryNotes: string;
  isConfigured: boolean;
}

const CAMPUS_CONFIG_STORAGE_KEY = 'mei-ecotrack-campus-map-config';

// Neutral Tamil Nadu regional fallback view until Admin configures exact MEI coordinates
const DEFAULT_CAMPUS_CONFIG: CampusMapConfig = {
  centerLat: 11.48,
  centerLng: 78.0,
  defaultZoom: 15,
  boundaryNotes: 'Configure actual Mahendra Educational Institutions (MEI) campus coordinates in Campus Settings.',
  isConfigured: false,
};

export function getCampusMapConfig(): CampusMapConfig {
  try {
    const raw = localStorage.getItem(CAMPUS_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_CAMPUS_CONFIG;
    const parsed = JSON.parse(raw) as Partial<CampusMapConfig>;
    if (typeof parsed.centerLat === 'number' && typeof parsed.centerLng === 'number') {
      return {
        centerLat: parsed.centerLat,
        centerLng: parsed.centerLng,
        defaultZoom: parsed.defaultZoom ?? 16,
        boundaryNotes: parsed.boundaryNotes ?? '',
        isConfigured: true,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CAMPUS_CONFIG;
}

export function saveCampusMapConfig(config: Omit<CampusMapConfig, 'isConfigured'>): CampusMapConfig {
  const next: CampusMapConfig = { ...config, isConfigured: true };
  localStorage.setItem(CAMPUS_CONFIG_STORAGE_KEY, JSON.stringify(next));
  return next;
}

interface BuildingRow {
  id: string;
  building_name: string;
  building_code: string;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface ZoneRow {
  id: string;
  building_id: string | null;
  zone_name: string;
  zone_type: CampusZoneType;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

function mapBuilding(r: BuildingRow): Building {
  return {
    id: r.id,
    buildingName: r.building_name,
    buildingCode: r.building_code,
    description: r.description,
    latitude: r.latitude,
    longitude: r.longitude,
    isActive: r.is_active,
    createdBy: r.created_by,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapZone(r: ZoneRow): CampusZone {
  return {
    id: r.id,
    buildingId: r.building_id,
    zoneName: r.zone_name,
    zoneType: r.zone_type,
    description: r.description,
    latitude: r.latitude,
    longitude: r.longitude,
    isActive: r.is_active,
    createdBy: r.created_by,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

export const campusService = {
  async listBuildings(includeInactive = false): Promise<Building[]> {
    if (!supabase) return [];
    let query = supabase
      .from('buildings')
      .select('*')
      .order('building_name', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query.returns<BuildingRow[]>();
    if (error) throw error;
    return (data ?? []).map(mapBuilding);
  },

  async createBuilding(input: {
    buildingName: string;
    buildingCode: string;
    description?: string;
    latitude?: number | null;
    longitude?: number | null;
    createdBy: string;
  }): Promise<Building> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('buildings')
      .insert({
        building_name: input.buildingName.trim(),
        building_code: input.buildingCode.trim().toUpperCase(),
        description: input.description?.trim() || null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        created_by: input.createdBy,
      })
      .select('*')
      .single<BuildingRow>();
    if (error) throw error;
    return mapBuilding(data);
  },

  async toggleBuildingActive(id: string, isActive: boolean): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.from('buildings').update({ is_active: isActive }).eq('id', id);
    if (error) throw error;
  },

  async listZones(buildingId?: string, includeInactive = false): Promise<CampusZone[]> {
    if (!supabase) return [];
    let query = supabase
      .from('campus_zones')
      .select('*')
      .order('zone_name', { ascending: true });

    if (buildingId) {
      query = query.eq('building_id', buildingId);
    }
    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query.returns<ZoneRow[]>();
    if (error) throw error;
    return (data ?? []).map(mapZone);
  },

  async createZone(input: {
    buildingId: string | null;
    zoneName: string;
    zoneType: CampusZoneType;
    description?: string;
    latitude?: number | null;
    longitude?: number | null;
    createdBy: string;
  }): Promise<CampusZone> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('campus_zones')
      .insert({
        building_id: input.buildingId,
        zone_name: input.zoneName.trim(),
        zone_type: input.zoneType,
        description: input.description?.trim() || null,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        created_by: input.createdBy,
      })
      .select('*')
      .single<ZoneRow>();
    if (error) throw error;
    return mapZone(data);
  },

  async toggleZoneActive(id: string, isActive: boolean): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from('campus_zones')
      .update({ is_active: isActive })
      .eq('id', id);
    if (error) throw error;
  },
};
