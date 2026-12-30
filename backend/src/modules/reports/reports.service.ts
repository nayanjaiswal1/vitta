import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Report,
  GeneratedReport,
  ReportFormat,
  GeneratedReportStatus,
  ReportKind,
} from '@database/entities';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { GenerateReportDto } from './dto/generate-report.dto';
import { QueryReportsDto } from './dto/query-reports.dto';
import { ReportGeneratorService } from './services/report-generator.service';
import { ReportExportService } from './services/report-export.service';
import { ReportSchedulerService } from './services/report-scheduler.service';
import { getAllTemplates, getTemplateByType } from './templates/report-templates';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

/** Name of the report every user gets by default. */
export const DEFAULT_MONTHLY_REVIEW_NAME = 'Monthly Review';

/** Rows returned by a preview; totals still cover the whole period. */
const PREVIEW_ROW_LIMIT = 200;

/** `month` (YYYY-MM) re-targets a monthly report; yearly and fixed-date reports keep their range. */
function withMonth(config: Record<string, any> | null, month?: string): Record<string, any> {
  const base = config ?? {};
  return month && base.period !== 'year' && !base.filters?.dateRange ? { ...base, month } : base;
}

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    @InjectRepository(Report)
    private reportRepository: Repository<Report>,
    @InjectRepository(GeneratedReport)
    private generatedReportRepository: Repository<GeneratedReport>,
    @InjectQueue('reports')
    private reportQueue: Queue,
    private reportGeneratorService: ReportGeneratorService,
    private reportExportService: ReportExportService,
    private reportSchedulerService: ReportSchedulerService,
  ) {}

  async create(createReportDto: CreateReportDto, userId: string): Promise<Report> {
    this.logger.log(`Creating new report for user: ${userId}`);

    const report = this.reportRepository.create({
      ...createReportDto,
      userId,
    });

    const savedReport = await this.reportRepository.save(report);

    if (savedReport.isScheduled) {
      await this.reportSchedulerService.updateSchedule(savedReport.id, savedReport.isScheduled);
    }

    return savedReport;
  }

  async findAll(
    query: QueryReportsDto,
    userId: string,
  ): Promise<{ reports: Report[]; total: number }> {
    const { kind, isScheduled, search, page = 1, limit = 20 } = query;
    await this.ensureDefaultMonthlyReview(userId);

    const queryBuilder = this.reportRepository
      .createQueryBuilder('report')
      .where('report.userId = :userId', { userId });

    if (kind) {
      queryBuilder.andWhere('report.kind = :kind', { kind });
    }

    if (isScheduled !== undefined) {
      queryBuilder.andWhere('report.isScheduled = :isScheduled', { isScheduled });
    }

    if (search) {
      queryBuilder.andWhere('report.name ILIKE :search', { search: `%${search}%` });
    }

    queryBuilder.orderBy('report.updatedAt', 'DESC');

    const [reports, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { reports, total };
  }

  /**
   * Every user starts with a "Monthly Review" report: no fixed dates, so it always covers the
   * current month (or any month picked in the preview). Only added while the user has no
   * reports at all, so deleting it sticks once they have others.
   */
  private async ensureDefaultMonthlyReview(userId: string): Promise<void> {
    if ((await this.reportRepository.count({ where: { userId } })) > 0) return;
    await this.reportRepository.save(
      this.reportRepository.create({
        userId,
        name: DEFAULT_MONTHLY_REVIEW_NAME,
        kind: ReportKind.MONTHLY_SUMMARY,
        format: ReportFormat.PDF,
        config: { period: 'month', includeCharts: true },
      }),
    );
  }

  async findOne(id: string, userId: string): Promise<Report> {
    const report = await this.reportRepository.findOne({
      where: { id, userId },
    });

    if (!report) {
      throw new NotFoundException(`Report with ID ${id} not found`);
    }

    return report;
  }

  async update(id: string, updateReportDto: UpdateReportDto, userId: string): Promise<Report> {
    const report = await this.findOne(id, userId);

    Object.assign(report, updateReportDto);

    const updatedReport = await this.reportRepository.save(report);

    if (updatedReport.isScheduled !== undefined) {
      await this.reportSchedulerService.updateSchedule(id, updatedReport.isScheduled);
    }

    return updatedReport;
  }

  async remove(id: string, userId: string): Promise<void> {
    const report = await this.findOne(id, userId);

    const generatedReports = await this.generatedReportRepository.find({
      where: { reportId: id },
    });

    for (const genReport of generatedReports) {
      if (genReport.filePath) {
        await this.reportExportService.deleteReportFile(genReport.filePath);
      }
    }

    await this.reportRepository.remove(report);
  }

  async duplicate(id: string, userId: string): Promise<Report> {
    const originalReport = await this.findOne(id, userId);

    const duplicatedReport = this.reportRepository.create({
      ...originalReport,
      id: undefined,
      name: `${originalReport.name} (Copy)`,
      isScheduled: false,
      createdAt: undefined,
      updatedAt: undefined,
    });

    return this.reportRepository.save(duplicatedReport);
  }

  async generateReport(
    id: string,
    generateReportDto: GenerateReportDto,
    userId: string,
  ): Promise<GeneratedReport> {
    const report = await this.findOne(id, userId);

    this.logger.log(
      `Generating report ${id} for user ${userId} in format ${generateReportDto.format}`,
    );

    const generatedReport = this.generatedReportRepository.create({
      reportId: report.id,
      userId,
      format: generateReportDto.format,
      status: GeneratedReportStatus.PENDING,
    });

    const savedGeneratedReport = await this.generatedReportRepository.save(generatedReport);

    await this.reportQueue.add(
      'generate-report',
      {
        generatedReportId: savedGeneratedReport.id,
        reportId: report.id,
        userId,
        format: generateReportDto.format,
        overrideConfig: generateReportDto.month
          ? { ...generateReportDto.overrideConfig, month: generateReportDto.month }
          : generateReportDto.overrideConfig,
      },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      },
    );

    return savedGeneratedReport;
  }

  async processReportGeneration(jobData: any): Promise<void> {
    const { generatedReportId, reportId, userId, format, overrideConfig } = jobData;

    try {
      this.logger.log(`Processing report generation: ${generatedReportId}`);

      await this.generatedReportRepository.update(generatedReportId, {
        status: GeneratedReportStatus.GENERATING,
      });

      const report = await this.reportRepository.findOne({
        where: { id: reportId, userId },
      });

      if (!report) {
        throw new Error(`Report not found: ${reportId}`);
      }

      if (overrideConfig) {
        const { month, ...rest } = overrideConfig;
        report.config = withMonth({ ...report.config, ...rest }, month);
      }

      const reportData = await this.reportGeneratorService.generateReportData(report, userId);

      const exportResult = await this.reportExportService.exportReport(report, reportData, format);

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await this.generatedReportRepository.update(generatedReportId, {
        status: GeneratedReportStatus.COMPLETED,
        filePath: exportResult.filePath,
        fileSizeBytes: exportResult.fileSize != null ? String(exportResult.fileSize) : null,
        completedAt: new Date(),
        expiresAt,
      });

      this.logger.log(`Successfully generated report: ${generatedReportId}`);
    } catch (error) {
      this.logger.error(`Failed to generate report: ${generatedReportId}`, error);

      await this.generatedReportRepository.update(generatedReportId, {
        status: GeneratedReportStatus.FAILED,
        errorMessage: error.message,
        completedAt: new Date(),
      });

      throw error;
    }
  }

  async getGeneratedReports(reportId: string, userId: string): Promise<GeneratedReport[]> {
    await this.findOne(reportId, userId);

    return this.generatedReportRepository.find({
      where: { reportId },
      order: { createdAt: 'DESC' },
      take: 20,
    });
  }

  async getGeneratedReport(id: string, userId: string): Promise<GeneratedReport> {
    const generatedReport = await this.generatedReportRepository.findOne({
      where: { id },
      relations: { report: true },
    });

    if (!generatedReport) {
      throw new NotFoundException(`Generated report with ID ${id} not found`);
    }

    if (generatedReport.report.userId !== userId) {
      throw new ForbiddenException('You do not have access to this report');
    }

    return generatedReport;
  }

  async deleteGeneratedReport(id: string, userId: string): Promise<void> {
    const generatedReport = await this.getGeneratedReport(id, userId);

    if (generatedReport.filePath) {
      await this.reportExportService.deleteReportFile(generatedReport.filePath);
    }

    await this.generatedReportRepository.remove(generatedReport);
  }

  /** `month` (YYYY-MM) previews a monthly report for that month instead of the current one. */
  /** `period` is a one-off view choice; it is never written to the saved report. */
  async previewReport(
    id: string,
    userId: string,
    month?: string,
    period?: 'month' | 'year',
  ): Promise<any> {
    const report = await this.findOne(id, userId);
    const config = period ? { ...report.config, period } : report.config;
    const previewReport = { ...report, config: withMonth(config, month) };

    // Totals cover the whole period; only the row list is capped.
    const reportData = await this.reportGeneratorService.generateReportData(previewReport, userId);

    return {
      summary: reportData.summary,
      details: reportData.details.slice(0, PREVIEW_ROW_LIMIT),
      review: reportData.review,
      expenses: reportData.expenses,
      charts: reportData.charts,
      metadata: reportData.metadata,
    };
  }

  getTemplates(): any[] {
    return getAllTemplates();
  }

  getTemplate(type: string): any {
    const template = getTemplateByType(type as any);
    if (!template) {
      throw new NotFoundException(`Template with type ${type} not found`);
    }
    return template;
  }

  async createFromTemplate(type: string, userId: string, customName?: string): Promise<Report> {
    const template = this.getTemplate(type);

    const report = this.reportRepository.create({
      name: customName || template.name,
      kind: template.kind || template.type,
      format: ReportFormat.PDF,
      config: template.defaultConfig,
      userId,
    });

    return this.reportRepository.save(report);
  }
}
