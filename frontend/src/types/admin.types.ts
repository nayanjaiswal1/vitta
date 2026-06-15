/**
 * Consolidated Admin & Job Type Definitions
 * Re-exports from features/admin/types plus additional component prop types
 * Note: AdminUser is now exported from auth.types (see auth.types.ts)
 */

// Re-export AdminUser from auth.types (consolidated with auth/user types)
export type { AdminUser } from '@/types/auth.types';

// Re-export all centralized admin types
export {
  JobStatus,
  JobPriority,
  JobType,
  JobLogLevel,
  QueueAction,
} from '@/features/admin/types';

export type {
  SystemSettings,
  JobProgress,
  JobResult,
  Job,
  JobLog,
  JobStatistics,
  QueueStatus,
  JobQuery,
} from '@/features/admin/types';

// Audit domain types
export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  changes: Record<string, { before: unknown; after: unknown }>;
  description?: string;
  createdAt: string;
}

export interface AuditFilters {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  search?: string;
}

export interface FieldDiffType {
  fieldName: string;
  before: unknown;
  after: unknown;
  type?: 'text' | 'number' | 'date' | 'object' | 'array';
}

// Component prop types
export interface AuditTrailProps {
  entityType: string;
  entityId: string;
  showExport?: boolean;
  maxHeight?: string;
}

export interface FieldDiffProps {
  fieldName: string;
  before: unknown;
  after: unknown;
  type?: 'text' | 'number' | 'date' | 'object' | 'array';
}

export interface ActionButtonProps {
  onClick: () => void;
  icon: any;
  color: string;
  title: string;
}

export interface JobListProps {
  onViewDetails: (job: any) => void;
  onRetryJob: (job: any) => void;
  onCancelJob: (job: any) => void;
}

export interface JobDetailsProps {
  job: any | null;
  open: boolean;
  onClose: () => void;
}

export interface UsersTabProps {
  users: any[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onEditUser: (user: any) => void;
  onEditSubscription: (user: any) => void;
  onSuspendUser: (userId: string, suspend: boolean) => void;
}

export interface SettingsTabProps {
  settings: any;
  onSettingsChange: (settings: any) => void;
  onSave: () => void;
  saving: boolean;
}
