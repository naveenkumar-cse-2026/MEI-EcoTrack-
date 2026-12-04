export type UserRole = 'student' | 'staff' | 'admin';

export type ReportStatus =
  | 'pending'
  | 'under_review'
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'verified'
  | 'resolved'
  | 'rejected';

export type WasteCategory =
  | 'plastic'
  | 'food'
  | 'paper'
  | 'garden'
  | 'construction'
  | 'mixed'
  | 'overflowing_dustbin'
  | 'other';

export type CampusZoneType =
  | 'academic_block'
  | 'department'
  | 'classroom'
  | 'laboratory'
  | 'library'
  | 'canteen'
  | 'hostel'
  | 'parking_area'
  | 'garden'
  | 'sports_ground'
  | 'washroom'
  | 'waste_collection_point'
  | 'campus_area';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type AssignmentStatus =
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  department?: string | null;
  registerNumber?: string | null;
  yearOfStudy?: string | null;
  phoneNumber?: string | null;
  staffCode?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Building {
  id: string;
  buildingName: string;
  buildingCode: string;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isActive: boolean;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampusZone {
  id: string;
  buildingId: string | null;
  zoneName: string;
  zoneType: CampusZoneType;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isActive: boolean;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WasteReport {
  id: string;
  reportNumber: string;
  studentId: string;
  buildingId: string | null;
  zoneId: string | null;
  wasteCategory: WasteCategory;
  description: string;
  latitude: number | null;
  longitude: number | null;
  priority: TaskPriority;
  status: ReportStatus;
  rejectionReason?: string | null;
  submittedAt: string;
  assignedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  verifiedAt?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportStatusHistoryItem {
  id: string;
  reportId: string;
  previousStatus: ReportStatus | null;
  newStatus: ReportStatus;
  changedBy: string;
  remarks?: string | null;
  createdAt: string;
}

export interface StaffAssignment {
  id: string;
  reportId: string;
  staffId: string;
  assignedBy: string;
  assignmentStatus: AssignmentStatus;
  assignedAt: string;
  acceptedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  remarks?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportImage {
  id: string;
  reportId: string;
  uploadedBy: string;
  imageType: 'before' | 'after';
  storagePath: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  notificationType: string;
  relatedReportId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLogItem {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface ReportComment {
  id: string;
  reportId: string;
  userId: string;
  comment: string;
  createdAt: string;
}
