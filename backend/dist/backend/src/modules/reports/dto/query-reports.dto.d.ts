import { ReportKind } from '@database/entities';
export declare class QueryReportsDto {
    kind?: ReportKind;
    isScheduled?: boolean;
    search?: string;
    page?: number;
    limit?: number;
}
