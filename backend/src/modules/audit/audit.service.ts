import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, FindOptionsWhere } from 'typeorm';
import { AuditLog, AuditAction, AuditEntityKind } from '@database/entities';
import { AuditFiltersDto } from './dto/audit-filters.dto';
import {
  AuditLogDto,
  AuditLogResponseDto,
  CreateAuditLogDto,
  UserActivityResponseDto,
  UserActivityDto,
  AuditStatisticsDto,
} from './dto/audit-response.dto';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  /**
   * Get audit logs for a user with filters and pagination
   */
  async getAuditLogs(userId: string, filters: AuditFiltersDto): Promise<AuditLogResponseDto> {
    const {
      page = 1,
      limit = 50,
      startDate,
      endDate,
      action,
      entityType,
      entityId,
      search,
    } = filters;

    const where: FindOptionsWhere<AuditLog> = {
      userId,
    };

    if (startDate && endDate) {
      where.createdAt = Between(new Date(startDate), new Date(endDate));
    }

    if (action) {
      where.action = action;
    }

    if (entityType) {
      where.entityKind = entityType as any;
    }

    if (entityId) {
      where.entityId = entityId;
    }

    const skip = (page - 1) * limit;

    let queryBuilder = this.auditLogRepository.createQueryBuilder('audit').where(where);

    // Add search filter if provided
    if (search) {
      queryBuilder = queryBuilder.andWhere(
        '(audit.description ILIKE :search OR audit.entityId = :searchExact)',
        { search: `%${search}%`, searchExact: search },
      );
    }

    const [logs, total] = await queryBuilder
      .orderBy('audit.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const data = logs.map((log) => this.mapToDto(log));
    const totalPages = Math.ceil(total / limit);

    return {
      logs: data,
      total,
      page,
      limit,
      totalPages,
      hasMore: page < totalPages,
      filters: {
        action,
        entityType,
        startDate,
        endDate,
        search,
      },
    };
  }

  /**
   * Get audit logs for a specific entity
   */
  async getEntityAuditLogs(
    userId: string,
    entityType: string,
    entityId: string,
  ): Promise<AuditLogDto[]> {
    const logs = await this.auditLogRepository.find({
      where: {
        userId,
        entityKind: entityType as any,
        entityId,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return logs.map((log) => this.mapToDto(log));
  }

  /**
   * Get full history of a transaction with detailed changes
   */
  async getTransactionHistory(userId: string, transactionId: string): Promise<AuditLogDto[]> {
    return this.getEntityAuditLogs(userId, 'Transaction', transactionId);
  }

  /**
   * Create an audit log entry
   */
  async createAuditLog(data: CreateAuditLogDto): Promise<AuditLog> {
    // entityType is a loose string at call sites (some pass 'Budget'/'Account', others
    // 'budget'/'account') but entity_kind is a real Postgres enum of lowercase values —
    // a mismatch throws AFTER the caller's own DB write already committed, since this call
    // always runs last. Normalize here once instead of auditing every call site's casing.
    const auditLog = this.auditLogRepository.create({
      userId: data.userId,
      action: data.action,
      entityKind: data.entityType?.toLowerCase() as any,
      entityId: data.entityId ?? '',
      oldValue: data.oldValues ?? null,
      newValue: data.newValues ?? null,
      ipAddress: data.ipAddress ?? null,
      userAgent: data.userAgent ?? null,
      metadata: data.description ? { description: data.description } : null,
    });
    return this.auditLogRepository.save(auditLog);
  }

  /**
   * Log audit entry (alias for createAuditLog)
   */
  async log(data: CreateAuditLogDto): Promise<AuditLog> {
    return this.createAuditLog(data);
  }

  /**
   * Get user's recent activity summary
   */
  async getUserActivity(
    userId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<UserActivityResponseDto> {
    const logs = await this.auditLogRepository.find({
      where: {
        userId,
        createdAt: Between(startDate, endDate),
      },
      order: {
        createdAt: 'DESC',
      },
    });

    // LedgerGroup by date
    const activitiesByDate = new Map<string, Map<AuditAction, number>>();

    logs.forEach((log) => {
      const dateKey = log.createdAt.toISOString().split('T')[0];

      if (!activitiesByDate.has(dateKey)) {
        activitiesByDate.set(dateKey, new Map());
      }

      const dateActions = activitiesByDate.get(dateKey);
      const currentCount = dateActions.get(log.action) || 0;
      dateActions.set(log.action, currentCount + 1);
    });

    // Convert to response format
    const activities: UserActivityDto[] = Array.from(activitiesByDate.entries())
      .map(([date, actionsMap]) => {
        const actions = Array.from(actionsMap.entries()).map(([action, count]) => ({
          action,
          count,
        }));

        const totalActions = actions.reduce((sum, a) => sum + a.count, 0);

        return {
          date,
          actions,
          totalActions,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    return {
      activities,
      totalActions: logs.length,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    };
  }

  /**
   * Map AuditLog entity to DTO with computed changes
   */
  private mapToDto(log: AuditLog): AuditLogDto {
    const changes = this.computeChanges(log.oldValue, log.newValue);

    return {
      id: log.id,
      userId: log.userId,
      action: log.action,
      entityType: log.entityKind,
      entityId: log.entityId,
      oldValues: log.oldValue,
      newValues: log.newValue,
      changes,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      description: (log.metadata as any)?.description ?? null,
      createdAt: log.createdAt,
    };
  }

  /**
   * Compute field-level changes between old and new values
   */
  private computeChanges(
    oldValues: Record<string, unknown>,
    newValues: Record<string, unknown>,
  ): Record<string, { before: unknown; after: unknown }> {
    const changes: Record<string, { before: unknown; after: unknown }> = {};

    if (!oldValues || !newValues) {
      return changes;
    }

    // Get all unique keys from both objects
    const allKeys = new Set([...Object.keys(oldValues), ...Object.keys(newValues)]);

    allKeys.forEach((key) => {
      const oldValue = oldValues[key];
      const newValue = newValues[key];

      // Skip if values are the same
      if (JSON.stringify(oldValue) === JSON.stringify(newValue)) {
        return;
      }

      changes[key] = {
        before: oldValue,
        after: newValue,
      };
    });

    return changes;
  }

  /**
   * Create audit log for transaction operations
   */
  async logTransactionChange(
    userId: string,
    action: AuditAction,
    transactionId: string,
    oldValues?: Record<string, unknown>,
    newValues?: Record<string, unknown>,
    description?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action,
      entityType: AuditEntityKind.TRANSACTION,
      entityId: transactionId,
      oldValues,
      newValues,
      description,
    });
  }

  /**
   * Get audit log statistics for a user
   */
  async getStatistics(userId: string): Promise<AuditStatisticsDto> {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // One scan for all four counters (all bounded above by `now`, as before)
    const counts = await this.auditLogRepository
      .createQueryBuilder('audit')
      .select('COUNT(*)', 'total')
      .addSelect('COUNT(*) FILTER (WHERE audit.createdAt BETWEEN :startOfToday AND :now)', 'today')
      .addSelect('COUNT(*) FILTER (WHERE audit.createdAt BETWEEN :startOfWeek AND :now)', 'week')
      .addSelect('COUNT(*) FILTER (WHERE audit.createdAt BETWEEN :startOfMonth AND :now)', 'month')
      .where('audit.userId = :userId', { userId })
      .setParameters({ startOfToday, startOfWeek, startOfMonth, now })
      .getRawOne();
    const total = parseInt(counts.total, 10);
    const today = parseInt(counts.today, 10);
    const thisWeek = parseInt(counts.week, 10);
    const thisMonth = parseInt(counts.month, 10);

    // Get counts by action
    const byActionQuery = await this.auditLogRepository
      .createQueryBuilder('audit')
      .select('audit.action', 'action')
      .addSelect('COUNT(*)', 'count')
      .where('audit.userId = :userId', { userId })
      .groupBy('audit.action')
      .getRawMany();

    const byAction = byActionQuery.map((row) => ({
      action: row.action,
      count: parseInt(row.count, 10),
    }));

    // Get counts by entity type
    const byEntityQuery = await this.auditLogRepository
      .createQueryBuilder('audit')
      .select('audit.entityKind', 'entityType')
      .addSelect('COUNT(*)', 'count')
      .where('audit.userId = :userId', { userId })
      .groupBy('audit.entityKind')
      .orderBy('count', 'DESC')
      .getRawMany();

    const byEntity = byEntityQuery.map((row) => ({
      entityType: row.entityType,
      count: parseInt(row.count, 10),
    }));

    // Get recent activity by hour (last 24 hours)
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const recentLogs = await this.auditLogRepository.find({
      where: {
        userId,
        createdAt: Between(last24Hours, now),
      },
      order: {
        createdAt: 'ASC',
      },
    });

    // LedgerGroup by hour
    const hourCounts = new Map<number, number>();
    recentLogs.forEach((log) => {
      const hour = log.createdAt.getHours();
      hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
    });

    const recentActivity = Array.from(hourCounts.entries())
      .map(([hour, count]) => ({ hour, count }))
      .sort((a, b) => a.hour - b.hour);

    return {
      total,
      today,
      thisWeek,
      thisMonth,
      byAction,
      byEntity,
      recentActivity,
    };
  }
}
