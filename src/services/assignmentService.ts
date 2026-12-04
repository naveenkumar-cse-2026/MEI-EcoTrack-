import { supabase } from '@/lib/supabase';
import { storageService } from '@/services/storageService';
import type {
  AssignmentStatus,
  ReportStatus,
  StaffAssignment,
  TaskPriority,
  WasteCategory,
} from '@/types/domain';

export interface StaffWorkloadSummary {
  staffId: string;
  fullName: string;
  email: string;
  staffCode: string | null;
  activeCount: number;
}

export interface StaffTaskItem {
  assignment: StaffAssignment;
  report: {
    id: string;
    reportNumber: string;
    wasteCategory: WasteCategory;
    description: string;
    latitude: number | null;
    longitude: number | null;
    priority: TaskPriority;
    status: ReportStatus;
    submittedAt: string;
    buildingName: string | null;
    zoneName: string | null;
  };
  beforeImageUrl: string | null;
  afterImageUrl: string | null;
}

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

export const assignmentService = {
  async listStaffWithWorkload(): Promise<StaffWorkloadSummary[]> {
    if (!supabase) return [];

    const [{ data: staffRows, error: staffErr }, { data: activeAssignments }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, email, staff_code')
        .eq('role', 'staff')
        .eq('is_active', true)
        .order('full_name', { ascending: true }),
      supabase
        .from('staff_assignments')
        .select('staff_id, assignment_status')
        .in('assignment_status', ['assigned', 'accepted', 'in_progress']),
    ]);

    if (staffErr) throw staffErr;

    const counts = new Map<string, number>();
    for (const row of activeAssignments ?? []) {
      const sid = String((row as { staff_id: string }).staff_id);
      counts.set(sid, (counts.get(sid) ?? 0) + 1);
    }

    return (staffRows ?? []).map((s: Record<string, unknown>) => ({
      staffId: String(s.id),
      fullName: String(s.full_name),
      email: String(s.email),
      staffCode: (s.staff_code as string | null) ?? null,
      activeCount: counts.get(String(s.id)) ?? 0,
    }));
  },

  async assignStaffToReport(input: {
    reportId: string;
    staffId: string;
    assignedBy: string;
    priority: TaskPriority;
    remarks?: string;
  }): Promise<void> {
    const client = requireSupabase();

    // Cancel any previous active assignment for reassignment
    await client
      .from('staff_assignments')
      .update({ assignment_status: 'cancelled' })
      .eq('report_id', input.reportId)
      .in('assignment_status', ['assigned', 'accepted', 'in_progress']);

    const { error: assignErr } = await client.from('staff_assignments').insert({
      report_id: input.reportId,
      staff_id: input.staffId,
      assigned_by: input.assignedBy,
      assignment_status: 'assigned',
      remarks: input.remarks?.trim() || null,
    });
    if (assignErr) throw assignErr;

    const { error: reportErr } = await client
      .from('reports')
      .update({ status: 'assigned', priority: input.priority })
      .eq('id', input.reportId);
    if (reportErr) throw reportErr;
  },

  async listTasksForStaff(staffId: string): Promise<StaffTaskItem[]> {
    if (!supabase) return [];

    const { data, error } = await supabase
      .from('staff_assignments')
      .select(
        `*, reports!inner(
          id, report_number, waste_category, description, latitude, longitude,
          priority, status, submitted_at,
          buildings(building_name),
          campus_zones(zone_name)
        )`,
      )
      .eq('staff_id', staffId)
      .neq('assignment_status', 'cancelled')
      .order('assigned_at', { ascending: false });

    if (error) throw error;

    const rows = (data ?? []) as Array<Record<string, unknown>>;

    const tasks = await Promise.all(
      rows.map(async (row) => {
        const rep = row.reports as Record<string, unknown>;
        const reportId = String(rep.id);

        const { data: imgRows } = await supabase!
          .from('report_images')
          .select('image_type, storage_path')
          .eq('report_id', reportId);

        let beforeImageUrl: string | null = null;
        let afterImageUrl: string | null = null;

        for (const img of (imgRows ?? []) as Array<{
          image_type: 'before' | 'after';
          storage_path: string;
        }>) {
          if (img.image_type === 'before' && !beforeImageUrl) {
            beforeImageUrl = await storageService.getSignedUrl(
              'waste-before-photos',
              img.storage_path,
            );
          } else if (img.image_type === 'after' && !afterImageUrl) {
            afterImageUrl = await storageService.getSignedUrl(
              'waste-after-photos',
              img.storage_path,
            );
          }
        }

        return {
          assignment: {
            id: String(row.id),
            reportId,
            staffId: String(row.staff_id),
            assignedBy: String(row.assigned_by),
            assignmentStatus: row.assignment_status as AssignmentStatus,
            assignedAt: String(row.assigned_at),
            acceptedAt: (row.accepted_at as string | null) ?? null,
            startedAt: (row.started_at as string | null) ?? null,
            completedAt: (row.completed_at as string | null) ?? null,
            remarks: (row.remarks as string | null) ?? null,
            createdAt: String(row.created_at),
            updatedAt: String(row.updated_at),
          },
          report: {
            id: reportId,
            reportNumber: String(rep.report_number),
            wasteCategory: rep.waste_category as WasteCategory,
            description: String(rep.description),
            latitude: (rep.latitude as number | null) ?? null,
            longitude: (rep.longitude as number | null) ?? null,
            priority: rep.priority as TaskPriority,
            status: rep.status as ReportStatus,
            submittedAt: String(rep.submitted_at),
            buildingName: (rep.buildings as { building_name?: string } | null)?.building_name ?? null,
            zoneName: (rep.campus_zones as { zone_name?: string } | null)?.zone_name ?? null,
          },
          beforeImageUrl,
          afterImageUrl,
        };
      }),
    );

    return tasks;
  },

  async acceptTask(assignmentId: string, reportId: string): Promise<void> {
    const client = requireSupabase();
    const { error: aErr } = await client
      .from('staff_assignments')
      .update({ assignment_status: 'accepted' })
      .eq('id', assignmentId);
    if (aErr) throw aErr;

    const { error: rErr } = await client
      .from('reports')
      .update({ status: 'accepted' })
      .eq('id', reportId);
    if (rErr) throw rErr;
  },

  async startCleaning(assignmentId: string, reportId: string): Promise<void> {
    const client = requireSupabase();
    const { error: aErr } = await client
      .from('staff_assignments')
      .update({ assignment_status: 'in_progress' })
      .eq('id', assignmentId);
    if (aErr) throw aErr;

    const { error: rErr } = await client
      .from('reports')
      .update({ status: 'in_progress' })
      .eq('id', reportId);
    if (rErr) throw rErr;
  },

  async completeCleaningWithPhoto(input: {
    assignmentId: string;
    reportId: string;
    staffId: string;
    afterPhotoFile: File;
    remarks?: string;
  }): Promise<void> {
    const client = requireSupabase();

    // 1. Upload required after-cleaning photo to private bucket
    const { storagePath } = await storageService.uploadPrivateImage({
      bucket: 'waste-after-photos',
      userId: input.staffId,
      folderId: input.reportId,
      file: input.afterPhotoFile,
    });

    // 2. Save image metadata
    const { error: imgErr } = await client.from('report_images').insert({
      report_id: input.reportId,
      uploaded_by: input.staffId,
      image_type: 'after',
      storage_path: storagePath,
      original_filename: input.afterPhotoFile.name,
      mime_type: input.afterPhotoFile.type,
      file_size: input.afterPhotoFile.size,
    });
    if (imgErr) throw imgErr;

    // 3. Update assignment & report status to completed
    const { error: aErr } = await client
      .from('staff_assignments')
      .update({
        assignment_status: 'completed',
        remarks: input.remarks?.trim() || null,
      })
      .eq('id', input.assignmentId);
    if (aErr) throw aErr;

    const { error: rErr } = await client
      .from('reports')
      .update({ status: 'completed' })
      .eq('id', input.reportId);
    if (rErr) throw rErr;
  },

  subscribeToAssignments(staffId: string, onChange: () => void): () => void {
    if (!supabase) return () => {};
    const channel = supabase
      .channel(`staff-assignments-${staffId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'staff_assignments',
          filter: `staff_id=eq.${staffId}`,
        },
        () => onChange(),
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  },
};
