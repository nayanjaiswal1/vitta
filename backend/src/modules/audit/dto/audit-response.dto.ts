import { AuditAction } from '@database/entities/audit-log.entity';

export class AuditLogDto {
  id: string;
  userId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  oldValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  changes: Record<string, { before: unknown; after: unknown }>;
  ipAddress?: string;
  userAgent?: string;
  description?: string;
  createdAt: Date;
}

export class AuditLogResponseDto {
  logs: AuditLogDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  filters?: {
    action?: string;
    entityType?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  };
}

export class CreateAuditLogDto {
  userId: string;
  action: AuditAction;
  entityType: string;
  entityId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  description?: string;
  householdId?: string; // For household-related audit logs
}

export class UserActivityDto {
  date: string;
  actions: {
    action: AuditAction;
    count: number;
  }[];
  totalActions: number;
}

export class UserActivityResponseDto {
  activities: UserActivityDto[];
  totalActions: number;
  startDate: string;
  endDate: string;
}

export class AuditStatisticsDto {
  total: number;
  today: number;
  thisWeek: number;
  thisMonth: number;
  byAction: {
    action: AuditAction;
    count: number;
  }[];
  byEntity: {
    entityType: string;
    count: number;
  }[];
  recentActivity: {
    hour: number;
    count: number;
  }[];
}
