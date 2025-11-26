import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrainingDataService } from './training-data.service';
import { TrainingDataController } from './training-data.controller';
import { BankStatementTrainingData } from '@database/entities/bank-statement-training-data.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BankStatementTrainingData])],
  controllers: [TrainingDataController],
  providers: [TrainingDataService],
  exports: [TrainingDataService],
})
export class TrainingDataModule {}
