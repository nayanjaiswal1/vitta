import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataQualityService } from './data-quality.service';
import { DataQualityController } from './data-quality.controller';
import { Transaction, AiCategorizationFeedback, Category } from '@database/entities';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, AiCategorizationFeedback, Category])],
  controllers: [DataQualityController],
  providers: [DataQualityService],
  exports: [DataQualityService],
})
export class DataQualityModule {}
