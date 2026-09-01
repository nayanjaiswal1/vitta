import { Repository } from 'typeorm';
import { AuditLog, AuditAction } from '@database/entities';
import { AuditFiltersDto } from './dto/audit-filters.dto';
import { AuditLogDto, AuditLogResponseDto, CreateAuditLogDto, UserActivityResponseDto, AuditStatisticsDto } from './dto/audit-response.dto';
export declare class AuditService {
    private auditLogRepository;
    constructor(auditLogRepository: Repository<AuditLog>);
    getAuditLogs(userId: string, filters: AuditFiltersDto): Promise<AuditLogResponseDto>;
    getEntityAuditLogs(userId: string, entityType: string, entityId: string): Promise<AuditLogDto[]>;
    getTransactionHistory(userId: string, transactionId: string): Promise<AuditLogDto[]>;
    createAuditLog(data: CreateAuditLogDto): Promise<AuditLog>;
    log(data: CreateAuditLogDto): Promise<AuditLog>;
    getUserActivity(userId: string, startDate: Date, endDate: Date): Promise<UserActivityResponseDto>;
    private mapToDto;
    private computeChanges;
    logTransactionChange(userId: string, action: AuditAction, transactionId: string, oldValues?: Record<string, unknown>, newValues?: Record<string, unknown>, description?: string): Promise<void>;
    getStatistics(userId: string): Promise<AuditStatisticsDto>;
}
