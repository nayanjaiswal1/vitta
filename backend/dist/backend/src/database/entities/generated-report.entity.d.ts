import { BaseEntity } from '../common/base.entity';
import { GeneratedReportStatus, ReportFormat } from './enums';
import { Report } from './report.entity';
import { User } from './user.entity';
export declare class GeneratedReport extends BaseEntity {
    userId: string;
    user: User;
    reportId: string | null;
    report: Report | null;
    format: ReportFormat;
    status: GeneratedReportStatus;
    filePath: string | null;
    fileSizeBytes: string | null;
    errorMessage: string | null;
    completedAt: Date | null;
    expiresAt: Date | null;
}
