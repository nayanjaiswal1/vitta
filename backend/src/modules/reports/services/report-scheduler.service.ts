import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Report, GeneratedReport, ReportFormat, GeneratedReportStatus } from '@database/entities';
import { ReportGeneratorService } from './report-generator.service';
import { ReportExportService } from './report-export.service';
import { MailService } from '../../mail/mail.service';

@Injectable()
export class ReportSchedulerService {
  private readonly logger = new Logger(ReportSchedulerService.name);

  constructor(
    @InjectRepository(Report)
    private reportRepository: Repository<Report>,
    @InjectRepository(GeneratedReport)
    private generatedReportRepository: Repository<GeneratedReport>,
    @InjectQueue('reports')
    private reportQueue: Queue,
    private reportGeneratorService: ReportGeneratorService,
    private reportExportService: ReportExportService,
    private readonly mailService: MailService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async checkScheduledReports() {
    this.logger.log('Checking for scheduled reports...');

    const now = new Date();

    const scheduledReports = await this.reportRepository
      .createQueryBuilder('report')
      .where('report.isScheduled = true')
      .andWhere(
        `(report.config->>'nextRun' IS NULL OR (report.config->>'nextRun')::timestamptz <= :now)`,
        { now: now.toISOString() },
      )
      .getMany();

    this.logger.log(`Found ${scheduledReports.length} reports to generate`);

    for (const report of scheduledReports) {
      await this.scheduleReportGeneration(report);
    }
  }

  async scheduleReportGeneration(report: Report): Promise<void> {
    this.logger.log(`Scheduling report generation for report: ${report.id}`);

    await this.reportQueue.add(
      'generate-scheduled-report',
      { reportId: report.id, userId: report.userId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      },
    );

    const config = (report.config as any) ?? {};
    const frequency: string = config.frequency ?? 'DAILY';
    const nextRun = this.calculateNextRun(frequency, config);

    await this.reportRepository.update(report.id, {
      config: {
        ...config,
        lastRun: new Date().toISOString(),
        nextRun: nextRun.toISOString(),
      },
    });
  }

  private calculateNextRun(frequency: string, schedule: any): Date {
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

  async processScheduledReport(reportId: string, userId: string): Promise<void> {
    this.logger.log(`Processing scheduled report: ${reportId}`);

    try {
      const report = await this.reportRepository.findOne({
        where: { id: reportId, userId },
      });

      if (!report) {
        throw new Error(`Report not found: ${reportId}`);
      }

      const reportData = await this.reportGeneratorService.generateReportData(report, userId);
      const format = ReportFormat.PDF;

      const generatedReport = this.generatedReportRepository.create({
        reportId: report.id,
        userId,
        format,
        status: GeneratedReportStatus.GENERATING,
      });

      await this.generatedReportRepository.save(generatedReport);

      const exportResult = await this.reportExportService.exportReport(report, reportData, format);

      generatedReport.status = GeneratedReportStatus.COMPLETED;
      generatedReport.filePath = exportResult.filePath;
      generatedReport.completedAt = new Date();

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      generatedReport.expiresAt = expiresAt;

      await this.generatedReportRepository.save(generatedReport);

      const config = (report.config as any) ?? {};
      const emailRecipients: string[] = config.emailRecipients ?? [];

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
          } catch (error) {
            this.logger.error(
              `Failed to send scheduled report email to ${recipientEmail}: ${error.message}`,
            );
          }
        }

        this.logger.log(
          `Successfully processed report emails for ${emailRecipients.length} recipients`,
        );
      }

      this.logger.log(`Successfully generated scheduled report: ${reportId}`);
    } catch (error) {
      this.logger.error(`Failed to process scheduled report: ${reportId}`, error);
      throw error;
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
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
      } catch (error) {
        this.logger.error(`Failed to delete expired report: ${report.id}`, error);
      }
    }
  }

  async updateSchedule(reportId: string, schedule: any): Promise<void> {
    const report = await this.reportRepository.findOne({ where: { id: reportId } });

    if (!report) {
      throw new Error(`Report not found: ${reportId}`);
    }

    const config = (report.config as any) ?? {};
    const frequency: string = schedule.frequency ?? 'NONE';

    let nextRun: string | null = null;
    if (schedule.enabled && frequency !== 'NONE') {
      nextRun = this.calculateNextRun(frequency, schedule).toISOString();
    }

    await this.reportRepository.update(reportId, {
      isScheduled: !!schedule.enabled,
      config: { ...config, ...schedule, nextRun },
    });

    this.logger.log(`Updated schedule for report: ${reportId}`);
  }

  private getReportPeriodString(report: Report): string {
    const now = new Date();
    const config = (report.config as any) ?? {};
    const frequency: string = config.frequency ?? '';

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
}
