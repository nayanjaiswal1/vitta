import { ReportKind, ReportFormat } from '@database/entities';
export declare class CreateReportDto {
    name: string;
    kind: ReportKind;
    format: ReportFormat;
    config?: Record<string, unknown>;
    isScheduled?: boolean;
    recurrenceRuleId?: string;
}
