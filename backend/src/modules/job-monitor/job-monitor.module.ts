import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { ScheduleModule } from '@nestjs/schedule';
import { JobMonitorController } from './job-monitor.controller';
import { JobMonitorService } from './job-monitor.service';
import { JobSchedulerService } from './schedulers/job-scheduler.service';
import { Job, JobLog, User, EmailConnection } from '@database/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([Job, JobLog, User, EmailConnection]),
    BullModule.registerQueue(
      { name: 'reports' },
      { name: 'insights' },
      { name: 'email' },
      { name: 'transaction-jobs' },
      { name: 'statement-processing' },
      { name: 'category-recalibration' },
    ),
    ScheduleModule.forRoot(),
  ],
  controllers: [JobMonitorController],
  providers: [JobMonitorService, JobSchedulerService],
  exports: [JobMonitorService],
})
export class JobMonitorModule {}
