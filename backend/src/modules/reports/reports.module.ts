import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportsProcessor } from './reports.processor';
import { ReportGeneratorService } from './services/report-generator.service';
import { ReportExportService } from './services/report-export.service';
import { ReportSchedulerService } from './services/report-scheduler.service';
import {
  Report,
  GeneratedReport,
  Transaction,
  Budget,
  InvestmentLot,
  Account,
  LedgerEntry,
  UserSetting,
} from '@database/entities';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Report,
      GeneratedReport,
      Transaction,
      Budget,
      InvestmentLot,
      Account,
      LedgerEntry,
      UserSetting,
    ]),
    BullModule.registerQueue({ name: 'reports' }),
    MailModule,
  ],
  controllers: [ReportsController],
  providers: [
    ReportsService,
    ReportsProcessor,
    ReportGeneratorService,
    ReportExportService,
    ReportSchedulerService,
  ],
  exports: [ReportsService],
})
export class ReportsModule {}
