import { Job } from 'bull';
import { ReportsService } from './reports.service';
import { ReportSchedulerService } from './services/report-scheduler.service';
export declare class ReportsProcessor {
    private reportsService;
    private reportSchedulerService;
    private readonly logger;
    constructor(reportsService: ReportsService, reportSchedulerService: ReportSchedulerService);
    handleGenerateReport(job: Job): Promise<void>;
    handleScheduledReport(job: Job): Promise<void>;
}
