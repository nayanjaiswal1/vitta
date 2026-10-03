"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var ReportsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = exports.DEFAULT_MONTHLY_REVIEW_NAME = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const report_generator_service_1 = require("./services/report-generator.service");
const report_export_service_1 = require("./services/report-export.service");
const report_scheduler_service_1 = require("./services/report-scheduler.service");
const report_templates_1 = require("./templates/report-templates");
const bull_1 = require("@nestjs/bull");
exports.DEFAULT_MONTHLY_REVIEW_NAME = 'Monthly Review';
const PREVIEW_ROW_LIMIT = 200;
function withMonth(config, month) {
    const base = config ?? {};
    return month && base.period !== 'year' && !base.filters?.dateRange ? { ...base, month } : base;
}
let ReportsService = ReportsService_1 = class ReportsService {
    constructor(reportRepository, generatedReportRepository, reportQueue, reportGeneratorService, reportExportService, reportSchedulerService) {
        this.reportRepository = reportRepository;
        this.generatedReportRepository = generatedReportRepository;
        this.reportQueue = reportQueue;
        this.reportGeneratorService = reportGeneratorService;
        this.reportExportService = reportExportService;
        this.reportSchedulerService = reportSchedulerService;
        this.logger = new common_1.Logger(ReportsService_1.name);
    }
    async create(createReportDto, userId) {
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
    async findAll(query, userId) {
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
    async ensureDefaultMonthlyReview(userId) {
        if ((await this.reportRepository.count({ where: { userId } })) > 0)
            return;
        await this.reportRepository.save(this.reportRepository.create({
            userId,
            name: exports.DEFAULT_MONTHLY_REVIEW_NAME,
            kind: entities_1.ReportKind.MONTHLY_SUMMARY,
            format: entities_1.ReportFormat.PDF,
            config: { period: 'month', includeCharts: true },
        }));
    }
    async findOne(id, userId) {
        const report = await this.reportRepository.findOne({
            where: { id, userId },
        });
        if (!report) {
            throw new common_1.NotFoundException(`Report with ID ${id} not found`);
        }
        return report;
    }
    async update(id, updateReportDto, userId) {
        const report = await this.findOne(id, userId);
        Object.assign(report, updateReportDto);
        const updatedReport = await this.reportRepository.save(report);
        if (updatedReport.isScheduled !== undefined) {
            await this.reportSchedulerService.updateSchedule(id, updatedReport.isScheduled);
        }
        return updatedReport;
    }
    async remove(id, userId) {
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
    async duplicate(id, userId) {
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
    async generateReport(id, generateReportDto, userId) {
        const report = await this.findOne(id, userId);
        this.logger.log(`Generating report ${id} for user ${userId} in format ${generateReportDto.format}`);
        const generatedReport = this.generatedReportRepository.create({
            reportId: report.id,
            userId,
            format: generateReportDto.format,
            status: entities_1.GeneratedReportStatus.PENDING,
        });
        const savedGeneratedReport = await this.generatedReportRepository.save(generatedReport);
        await this.reportQueue.add('generate-report', {
            generatedReportId: savedGeneratedReport.id,
            reportId: report.id,
            userId,
            format: generateReportDto.format,
            overrideConfig: generateReportDto.month
                ? { ...generateReportDto.overrideConfig, month: generateReportDto.month }
                : generateReportDto.overrideConfig,
        }, {
            attempts: 3,
            backoff: { type: 'exponential', delay: 2000 },
        });
        return savedGeneratedReport;
    }
    async processReportGeneration(jobData) {
        const { generatedReportId, reportId, userId, format, overrideConfig } = jobData;
        try {
            this.logger.log(`Processing report generation: ${generatedReportId}`);
            await this.generatedReportRepository.update(generatedReportId, {
                status: entities_1.GeneratedReportStatus.GENERATING,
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
                status: entities_1.GeneratedReportStatus.COMPLETED,
                filePath: exportResult.filePath,
                fileSizeBytes: exportResult.fileSize != null ? String(exportResult.fileSize) : null,
                completedAt: new Date(),
                expiresAt,
            });
            this.logger.log(`Successfully generated report: ${generatedReportId}`);
        }
        catch (error) {
            this.logger.error(`Failed to generate report: ${generatedReportId}`, error);
            await this.generatedReportRepository.update(generatedReportId, {
                status: entities_1.GeneratedReportStatus.FAILED,
                errorMessage: error.message,
                completedAt: new Date(),
            });
            throw error;
        }
    }
    async getGeneratedReports(reportId, userId) {
        await this.findOne(reportId, userId);
        return this.generatedReportRepository.find({
            where: { reportId },
            order: { createdAt: 'DESC' },
            take: 20,
        });
    }
    async getGeneratedReport(id, userId) {
        const generatedReport = await this.generatedReportRepository.findOne({
            where: { id },
            relations: ['report'],
        });
        if (!generatedReport) {
            throw new common_1.NotFoundException(`Generated report with ID ${id} not found`);
        }
        if (generatedReport.report.userId !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this report');
        }
        return generatedReport;
    }
    async deleteGeneratedReport(id, userId) {
        const generatedReport = await this.getGeneratedReport(id, userId);
        if (generatedReport.filePath) {
            await this.reportExportService.deleteReportFile(generatedReport.filePath);
        }
        await this.generatedReportRepository.remove(generatedReport);
    }
    async previewReport(id, userId, month, period) {
        const report = await this.findOne(id, userId);
        const config = period ? { ...report.config, period } : report.config;
        const previewReport = { ...report, config: withMonth(config, month) };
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
    getTemplates() {
        return (0, report_templates_1.getAllTemplates)();
    }
    getTemplate(type) {
        const template = (0, report_templates_1.getTemplateByType)(type);
        if (!template) {
            throw new common_1.NotFoundException(`Template with type ${type} not found`);
        }
        return template;
    }
    async createFromTemplate(type, userId, customName) {
        const template = this.getTemplate(type);
        const report = this.reportRepository.create({
            name: customName || template.name,
            kind: template.kind || template.type,
            format: entities_1.ReportFormat.PDF,
            config: template.defaultConfig,
            userId,
        });
        return this.reportRepository.save(report);
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = ReportsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Report)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.GeneratedReport)),
    __param(2, (0, bull_1.InjectQueue)('reports')),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository, Object, report_generator_service_1.ReportGeneratorService,
        report_export_service_1.ReportExportService,
        report_scheduler_service_1.ReportSchedulerService])
], ReportsService);
