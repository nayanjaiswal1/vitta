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
var ReportSchedulerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportSchedulerService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bull_1 = require("@nestjs/bull");
const schedule_1 = require("@nestjs/schedule");
const entities_1 = require("../../../database/entities");
const report_generator_service_1 = require("./report-generator.service");
const report_export_service_1 = require("./report-export.service");
const mail_service_1 = require("../../mail/mail.service");
let ReportSchedulerService = ReportSchedulerService_1 = class ReportSchedulerService {
    constructor(reportRepository, generatedReportRepository, reportQueue, reportGeneratorService, reportExportService, mailService) {
        this.reportRepository = reportRepository;
        this.generatedReportRepository = generatedReportRepository;
        this.reportQueue = reportQueue;
        this.reportGeneratorService = reportGeneratorService;
        this.reportExportService = reportExportService;
        this.mailService = mailService;
        this.logger = new common_1.Logger(ReportSchedulerService_1.name);
    }
    async checkScheduledReports() {
        this.logger.log('Checking for scheduled reports...');
        const now = new Date();
        const scheduledReports = await this.reportRepository
            .createQueryBuilder('report')
            .where('report.isScheduled = true')
            .andWhere(`(report.config->>'nextRun' IS NULL OR (report.config->>'nextRun')::timestamptz <= :now)`, { now: now.toISOString() })
            .getMany();
        this.logger.log(`Found ${scheduledReports.length} reports to generate`);
        for (const report of scheduledReports) {
            await this.scheduleReportGeneration(report);
        }
    }
    async scheduleReportGeneration(report) {
        this.logger.log(`Scheduling report generation for report: ${report.id}`);
        await this.reportQueue.add('generate-scheduled-report', { reportId: report.id, userId: report.userId }, {
            attempts: 3,
            backoff: { type: 'exponential', delay: 2000 },
        });
        const config = report.config ?? {};
        const frequency = config.frequency ?? 'DAILY';
        const nextRun = this.calculateNextRun(frequency, config);
        await this.reportRepository.update(report.id, {
            config: {
                ...config,
                lastRun: new Date().toISOString(),
                nextRun: nextRun.toISOString(),
            },
        });
    }
    calculateNextRun(frequency, schedule) {
        const now = new Date();
        switch (frequency) {
            case 'DAILY': {
                const next = new Date(now);
                next.setDate(next.getDate() + 1);
                if (schedule.time) {
                    const [hours, minutes] = schedule.time.split(':');
                    next.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                }
                return next;
            }
            case 'WEEKLY': {
                const next = new Date(now);
                const currentDay = next.getDay();
                const targetDay = schedule.dayOfWeek ?? 1;
                const daysUntilTarget = (targetDay - currentDay + 7) % 7 || 7;
                next.setDate(next.getDate() + daysUntilTarget);
                if (schedule.time) {
                    const [hours, minutes] = schedule.time.split(':');
                    next.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                }
                return next;
            }
            case 'MONTHLY': {
                const next = new Date(now);
                next.setMonth(next.getMonth() + 1);
                next.setDate(schedule.dayOfMonth ? Math.min(schedule.dayOfMonth, 28) : 1);
                if (schedule.time) {
                    const [hours, minutes] = schedule.time.split(':');
                    next.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                }
                return next;
            }
            case 'QUARTERLY': {
                const next = new Date(now);
                next.setMonth(next.getMonth() + 3);
                next.setDate(1);
                if (schedule.time) {
                    const [hours, minutes] = schedule.time.split(':');
                    next.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                }
                return next;
            }
            case 'YEARLY': {
                const next = new Date(now);
                next.setFullYear(next.getFullYear() + 1);
                next.setMonth(0);
                next.setDate(1);
                if (schedule.time) {
                    const [hours, minutes] = schedule.time.split(':');
                    next.setHours(parseInt(hours), parseInt(minutes), 0, 0);
                }
                return next;
            }
            default:
                return now;
        }
    }
    async processScheduledReport(reportId, userId) {
        this.logger.log(`Processing scheduled report: ${reportId}`);
        try {
            const report = await this.reportRepository.findOne({
                where: { id: reportId, userId },
            });
            if (!report) {
                throw new Error(`Report not found: ${reportId}`);
            }
            const reportData = await this.reportGeneratorService.generateReportData(report, userId);
            const format = entities_1.ReportFormat.PDF;
            const generatedReport = this.generatedReportRepository.create({
                reportId: report.id,
                userId,
                format,
                status: entities_1.GeneratedReportStatus.GENERATING,
            });
            await this.generatedReportRepository.save(generatedReport);
            const exportResult = await this.reportExportService.exportReport(report, reportData, format);
            generatedReport.status = entities_1.GeneratedReportStatus.COMPLETED;
            generatedReport.filePath = exportResult.filePath;
            generatedReport.completedAt = new Date();
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 30);
            generatedReport.expiresAt = expiresAt;
            await this.generatedReportRepository.save(generatedReport);
            const config = report.config ?? {};
            const emailRecipients = config.emailRecipients ?? [];
            if (emailRecipients.length > 0) {
                this.logger.log(`Sending report to ${emailRecipients.length} recipients`);
                const mailData = {
                    reportName: report.name,
                    period: this.getReportPeriodString(report),
                    summary: 'Your scheduled report is ready for review.',
                    attachmentUrl: generatedReport.filePath,
                };
                const userWithRelation = await this.reportRepository
                    .createQueryBuilder('report')
                    .leftJoinAndSelect('report.user', 'user')
                    .where('report.id = :id', { id: report.id })
                    .getOne();
                const firstName = userWithRelation?.user?.firstName || 'User';
                for (const recipientEmail of emailRecipients) {
                    try {
                        await this.mailService.sendScheduledReport(recipientEmail, firstName, mailData);
                        this.logger.log(`Scheduled report sent to ${recipientEmail}`);
                    }
                    catch (error) {
                        this.logger.error(`Failed to send scheduled report email to ${recipientEmail}: ${error.message}`);
                    }
                }
                this.logger.log(`Successfully processed report emails for ${emailRecipients.length} recipients`);
            }
            this.logger.log(`Successfully generated scheduled report: ${reportId}`);
        }
        catch (error) {
            this.logger.error(`Failed to process scheduled report: ${reportId}`, error);
            throw error;
        }
    }
    async cleanupExpiredReports() {
        this.logger.log('Cleaning up expired reports...');
        const now = new Date();
        const expiredReports = await this.generatedReportRepository
            .createQueryBuilder('generatedReport')
            .where('generatedReport.expiresAt < :now', { now })
            .getMany();
        this.logger.log(`Found ${expiredReports.length} expired reports`);
        for (const report of expiredReports) {
            try {
                if (report.filePath) {
                    await this.reportExportService.deleteReportFile(report.filePath);
                }
                await this.generatedReportRepository.remove(report);
                this.logger.log(`Deleted expired report: ${report.id}`);
            }
            catch (error) {
                this.logger.error(`Failed to delete expired report: ${report.id}`, error);
            }
        }
    }
    async updateSchedule(reportId, schedule) {
        const report = await this.reportRepository.findOne({ where: { id: reportId } });
        if (!report) {
            throw new Error(`Report not found: ${reportId}`);
        }
        const config = report.config ?? {};
        const frequency = schedule.frequency ?? 'NONE';
        let nextRun = null;
        if (schedule.enabled && frequency !== 'NONE') {
            nextRun = this.calculateNextRun(frequency, schedule).toISOString();
        }
        await this.reportRepository.update(reportId, {
            isScheduled: !!schedule.enabled,
            config: { ...config, ...schedule, nextRun },
        });
        this.logger.log(`Updated schedule for report: ${reportId}`);
    }
    getReportPeriodString(report) {
        const now = new Date();
        const config = report.config ?? {};
        const frequency = config.frequency ?? '';
        switch (frequency) {
            case 'DAILY':
                return now.toLocaleDateString();
            case 'WEEKLY': {
                const weekStart = new Date(now);
                weekStart.setDate(now.getDate() - now.getDay());
                const weekEnd = new Date(weekStart);
                weekEnd.setDate(weekStart.getDate() + 6);
                return `${weekStart.toLocaleDateString()} - ${weekEnd.toLocaleDateString()}`;
            }
            case 'MONTHLY':
                return now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
            case 'QUARTERLY': {
                const quarter = Math.floor(now.getMonth() / 3) + 1;
                return `Q${quarter} ${now.getFullYear()}`;
            }
            case 'YEARLY':
                return now.getFullYear().toString();
            default:
                return now.toLocaleDateString();
        }
    }
};
exports.ReportSchedulerService = ReportSchedulerService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ReportSchedulerService.prototype, "checkScheduledReports", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_2AM),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ReportSchedulerService.prototype, "cleanupExpiredReports", null);
exports.ReportSchedulerService = ReportSchedulerService = ReportSchedulerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Report)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.GeneratedReport)),
    __param(2, (0, bull_1.InjectQueue)('reports')),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository, Object, report_generator_service_1.ReportGeneratorService,
        report_export_service_1.ReportExportService,
        mail_service_1.MailService])
], ReportSchedulerService);
//# sourceMappingURL=report-scheduler.service.js.map