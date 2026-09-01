import { AuditAction } from '@database/entities';
export declare class AuditFiltersDto {
    startDate?: string;
    endDate?: string;
    action?: AuditAction;
    entityType?: string;
    entityId?: string;
    search?: string;
    page?: number;
    limit?: number;
}
