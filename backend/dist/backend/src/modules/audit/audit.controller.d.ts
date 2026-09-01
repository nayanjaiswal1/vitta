import { AuditService } from './audit.service';
import { AuditFiltersDto } from './dto/audit-filters.dto';
export declare class AuditController {
    private readonly auditService;
    constructor(auditService: AuditService);
    getAuditLogs(req: any, filters: AuditFiltersDto): Promise<import("./dto/audit-response.dto").AuditLogResponseDto>;
    getEntityAuditLogs(req: any, entityType: string, entityId: string): Promise<import("./dto/audit-response.dto").AuditLogDto[]>;
    getTransactionHistory(req: any, transactionId: string): Promise<import("./dto/audit-response.dto").AuditLogDto[]>;
    getUserActivity(req: any, startDate?: string, endDate?: string): Promise<import("./dto/audit-response.dto").UserActivityResponseDto>;
    getStatistics(req: any): Promise<import("./dto/audit-response.dto").AuditStatisticsDto>;
}
