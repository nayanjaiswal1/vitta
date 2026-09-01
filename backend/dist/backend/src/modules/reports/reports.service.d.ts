import { Repository } from 'typeorm';
import { Report, GeneratedReport } from '@database/entities';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { GenerateReportDto } from './dto/generate-report.dto';
import { QueryReportsDto } from './dto/query-reports.dto';
import { ReportGeneratorService } from './services/report-generator.service';
import { ReportExportService } from './services/report-export.service';
import { ReportSchedulerService } from './services/report-scheduler.service';
import { Queue } from 'bull';
export declare class ReportsService {
    private reportRepository;
    private generatedReportRepository;
    private reportQueue;
    private reportGeneratorService;
    private reportExportService;
    private reportSchedulerService;
    private readonly logger;
    constructor(reportRepository: Repository<Report>, generatedReportRepository: Repository<GeneratedReport>, reportQueue: Queue, reportGeneratorService: ReportGeneratorService, reportExportService: ReportExportService, reportSchedulerService: ReportSchedulerService);
    create(createReportDto: CreateReportDto, userId: string): Promise<Report>;
    findAll(query: QueryReportsDto, userId: string): Promise<{
        reports: Report[];
        total: number;
    }>;
    findOne(id: string, userId: string): Promise<Report>;
    update(id: string, updateReportDto: UpdateReportDto, userId: string): Promise<Report>;
    remove(id: string, userId: string): Promise<void>;
    duplicate(id: string, userId: string): Promise<Report>;
    generateReport(id: string, generateReportDto: GenerateReportDto, userId: string): Promise<GeneratedReport>;
    processReportGeneration(jobData: any): Promise<void>;
    getGeneratedReports(reportId: string, userId: string): Promise<GeneratedReport[]>;
    getGeneratedReport(id: string, userId: string): Promise<GeneratedReport>;
    deleteGeneratedReport(id: string, userId: string): Promise<void>;
    previewReport(id: string, userId: string): Promise<any>;
    getTemplates(): any[];
    getTemplate(type: string): any;
    createFromTemplate(type: string, userId: string, customName?: string): Promise<Report>;
}
