import { ReportFormat } from '@database/entities';
import { Report } from '@database/entities';
interface ReportData {
    summary: Record<string, any>;
    details: any[];
    charts?: any[];
    metadata: {
        generatedAt: Date;
        dataRange: {
            start: Date;
            end: Date;
        };
        recordCount: number;
    };
}
export declare class ReportExportService {
    private readonly logger;
    private readonly uploadDir;
    constructor();
    exportReport(report: Report, reportData: ReportData, format: ReportFormat): Promise<{
        filePath: string;
        fileName: string;
        fileSize: number;
    }>;
    private exportToPDF;
    private exportToExcel;
    private exportToCSV;
    private exportToJSON;
    private objectToCSV;
    private formatNumber;
    deleteReportFile(filePath: string): Promise<void>;
}
export {};
