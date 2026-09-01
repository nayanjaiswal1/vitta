import { Repository } from 'typeorm';
import { Queue } from 'bull';
import { Report, GeneratedReport } from '@database/entities';
import { ReportGeneratorService } from './report-generator.service';
import { ReportExportService } from './report-export.service';
import { MailService } from '../../mail/mail.service';
export declare class ReportSchedulerService {
    private reportRepository;
    private generatedReportRepository;
    private reportQueue;
    private reportGeneratorService;
    private reportExportService;
    private readonly mailService;
    private readonly logger;
    constructor(reportRepository: Repository<Report>, generatedReportRepository: Repository<GeneratedReport>, reportQueue: Queue, reportGeneratorService: ReportGeneratorService, reportExportService: ReportExportService, mailService: MailService);
    checkScheduledReports(): Promise<void>;
    scheduleReportGeneration(report: Report): Promise<void>;
    private calculateNextRun;
    processScheduledReport(reportId: string, userId: string): Promise<void>;
    cleanupExpiredReports(): Promise<void>;
    updateSchedule(reportId: string, schedule: any): Promise<void>;
    private getReportPeriodString;
}
