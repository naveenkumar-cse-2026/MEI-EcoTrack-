import type {
  CampusZoneType,
  ReportStatus,
  TaskPriority,
  WasteCategory,
} from '@/types/domain';

export const INSTITUTION = {
  shortName: 'MEI',
  fullName: 'Mahendra Educational Institutions',
  location: 'Tamil Nadu, India',
  appName: 'MEI EcoTrack',
  tagline: 'Smart Campus. Cleaner Future.',
} as const;

export const WASTE_CATEGORIES: readonly string[] = [
  'Plastic Waste',
  'Food Waste',
  'Paper Waste',
  'Garden Waste',
  'Construction Waste',
  'Mixed Garbage',
  'Overflowing Dustbin',
  'Other',
] as const;

export const WASTE_CATEGORY_OPTIONS: Array<{ value: WasteCategory; label: string }> = [
  { value: 'plastic', label: 'Plastic Waste' },
  { value: 'food', label: 'Food Waste' },
  { value: 'paper', label: 'Paper Waste' },
  { value: 'garden', label: 'Garden Waste' },
  { value: 'construction', label: 'Construction Waste' },
  { value: 'mixed', label: 'Mixed Garbage' },
  { value: 'overflowing_dustbin', label: 'Overflowing Dustbin' },
  { value: 'other', label: 'Other' },
];

export const WASTE_CATEGORY_LABEL: Record<WasteCategory, string> = {
  plastic: 'Plastic Waste',
  food: 'Food Waste',
  paper: 'Paper Waste',
  garden: 'Garden Waste',
  construction: 'Construction Waste',
  mixed: 'Mixed Garbage',
  overflowing_dustbin: 'Overflowing Dustbin',
  other: 'Other',
};

export const REPORT_LIFECYCLE: readonly string[] = [
  'Pending',
  'Under Review',
  'Assigned',
  'Accepted',
  'In Progress',
  'Completed',
  'Verified',
  'Resolved',
] as const;

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  pending: 'Pending',
  under_review: 'Under Review',
  assigned: 'Assigned',
  accepted: 'Accepted',
  in_progress: 'In Progress',
  completed: 'Completed',
  verified: 'Verified',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const CAMPUS_ZONE_TYPES: readonly string[] = [
  'Campus Area',
  'Academic Block',
  'Department',
  'Classroom',
  'Laboratory',
  'Library',
  'Canteen',
  'Hostel',
  'Parking Area',
  'Garden',
  'Sports Ground',
  'Washroom',
  'Waste Collection Point',
] as const;

export const CAMPUS_ZONE_OPTIONS: Array<{ value: CampusZoneType; label: string }> = [
  { value: 'campus_area', label: 'Campus Area' },
  { value: 'academic_block', label: 'Academic Block' },
  { value: 'department', label: 'Department' },
  { value: 'classroom', label: 'Classroom' },
  { value: 'laboratory', label: 'Laboratory' },
  { value: 'library', label: 'Library' },
  { value: 'canteen', label: 'Canteen' },
  { value: 'hostel', label: 'Hostel' },
  { value: 'parking_area', label: 'Parking Area' },
  { value: 'garden', label: 'Garden' },
  { value: 'sports_ground', label: 'Sports Ground' },
  { value: 'washroom', label: 'Washroom' },
  { value: 'waste_collection_point', label: 'Waste Collection Point' },
];

export const CAMPUS_ZONE_LABEL: Record<CampusZoneType, string> = {
  campus_area: 'Campus Area',
  academic_block: 'Academic Block',
  department: 'Department',
  classroom: 'Classroom',
  laboratory: 'Laboratory',
  library: 'Library',
  canteen: 'Canteen',
  hostel: 'Hostel',
  parking_area: 'Parking Area',
  garden: 'Garden',
  sports_ground: 'Sports Ground',
  washroom: 'Washroom',
  waste_collection_point: 'Waste Collection Point',
};

export const STATUS_BADGE_TONE: Record<
  ReportStatus,
  'neutral' | 'info' | 'warning' | 'success' | 'danger'
> = {
  pending: 'warning',
  under_review: 'info',
  assigned: 'info',
  accepted: 'info',
  in_progress: 'warning',
  completed: 'success',
  verified: 'success',
  resolved: 'success',
  rejected: 'danger',
};

export const STATUS_MARKER_COLOR: Record<ReportStatus, string> = {
  pending: '#D97706',
  under_review: '#0284C7',
  assigned: '#2563EB',
  accepted: '#4F46E5',
  in_progress: '#EA580C',
  completed: '#0D9488',
  verified: '#059669',
  resolved: '#166534',
  rejected: '#DC2626',
};
