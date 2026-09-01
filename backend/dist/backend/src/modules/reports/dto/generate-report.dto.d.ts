import { ReportFormat } from '@database/entities';
export declare class GenerateReportDto {
    format: ReportFormat;
    emailTo?: string;
    overrideConfig?: Record<string, any>;
}
