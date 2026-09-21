import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { SeedCategoriesController } from './seed-categories.controller';
import { CategoryRecalibrationProcessor } from './category-recalibration.processor';
import { Category, UserCategoryPreference } from '@database/entities';
import { AiModule } from '../ai/ai.module';
import { JobMonitorModule } from '../job-monitor/job-monitor.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Category, UserCategoryPreference]),
    BullModule.registerQueue({
      name: 'category-recalibration',
      defaultJobOptions: {
        attempts: 2,
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    }),
    AiModule,
    JobMonitorModule,
  ],
  controllers: [CategoriesController, SeedCategoriesController],
  providers: [CategoriesService, CategoryRecalibrationProcessor],
  exports: [CategoriesService],
})
export class CategoriesModule {}
