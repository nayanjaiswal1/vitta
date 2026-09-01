import { AuditService } from './audit.service';
export declare class SeedAuditLogsController {
    private readonly auditService;
    constructor(auditService: AuditService);
    seedLogs(req: any): Promise<{
        message: string;
        count: number;
    }>;
}
