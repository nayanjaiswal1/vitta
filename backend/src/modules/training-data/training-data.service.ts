import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { BankStatementTrainingData } from '@/database/entities/bank-statement-training-data.entity';

export interface TrainingDataFilters {
  qualityLevel?: 'low' | 'medium' | 'high' | 'gold';
  minConfidence?: number;
  dateFrom?: Date;
  dateTo?: Date;
  bankName?: string;
  extractionMethod?: string;
  isValidForTraining?: boolean;
  wasEdited?: boolean; // Only user-corrected data
}

export interface TrainingDataExportFormat {
  input: {
    rawText: string;
    tables?: any;
    metadata?: any;
  };
  output: any; // Extracted transactions
  groundTruth?: any; // User-corrected data (if available)
  metadata: {
    id: string;
    bankName?: string;
    statementFormat?: string;
    extractionMethod?: string;
    confidence: number;
    transactionCount?: number;
    wasEdited: boolean;
    createdAt: Date;
  };
}

@Injectable()
export class TrainingDataService {
  private readonly logger = new Logger(TrainingDataService.name);

  constructor(
    @InjectRepository(BankStatementTrainingData)
    private trainingDataRepository: Repository<BankStatementTrainingData>,
  ) {}

  /**
   * Export training data in JSONL format for ML training
   */
  async exportTrainingData(
    filters?: TrainingDataFilters,
  ): Promise<TrainingDataExportFormat[]> {
    const query = this.trainingDataRepository.createQueryBuilder('td');

    // Apply filters
    if (filters?.qualityLevel) {
      query.andWhere('td.qualityLevel = :quality', { quality: filters.qualityLevel });
    }

    if (filters?.minConfidence !== undefined) {
      query.andWhere('td.overallConfidence >= :confidence', {
        confidence: filters.minConfidence,
      });
    }

    if (filters?.dateFrom) {
      query.andWhere('td.createdAt >= :dateFrom', { dateFrom: filters.dateFrom });
    }

    if (filters?.dateTo) {
      query.andWhere('td.createdAt <= :dateTo', { dateTo: filters.dateTo });
    }

    if (filters?.bankName) {
      query.andWhere('td.bankName ILIKE :bankName', {
        bankName: `%${filters.bankName}%`,
      });
    }

    if (filters?.extractionMethod) {
      query.andWhere('td.extractionMethod = :method', {
        method: filters.extractionMethod,
      });
    }

    if (filters?.isValidForTraining !== undefined) {
      query.andWhere('td.isValidForTraining = :isValid', {
        isValid: filters.isValidForTraining,
      });
    }

    if (filters?.wasEdited !== undefined) {
      query.andWhere('td.wasEdited = :wasEdited', {
        wasEdited: filters.wasEdited,
      });
    }

    // Only export data with user consent
    query.andWhere('td.userConsentedToTraining = true');

    // Order by quality
    query.orderBy('td.trainingWeight', 'DESC');
    query.addOrderBy('td.overallConfidence', 'DESC');

    const data = await query.getMany();

    this.logger.log(`Exporting ${data.length} training data records`);

    // Format for JSONL export
    return data.map(item => ({
      input: {
        rawText: item.rawPdfText,
        tables: item.extractedTables,
        metadata: item.extendedMetadata,
      },
      output: item.aiExtractedData,
      groundTruth: item.wasEdited ? item.userCorrectedData : undefined,
      metadata: {
        id: item.id,
        bankName: item.bankName,
        statementFormat: item.statementFormat,
        extractionMethod: item.extractionMethod,
        confidence: item.overallConfidence,
        transactionCount: item.transactionCount,
        wasEdited: item.wasEdited,
        createdAt: item.createdAt,
      },
    }));
  }

  /**
   * Get training data statistics
   */
  async getStatistics(): Promise<{
    totalRecords: number;
    byQuality: Record<string, number>;
    byMethod: Record<string, number>;
    byBank: Record<string, number>;
    averageConfidence: number;
    editedRecords: number;
    validForTraining: number;
  }> {
    const query = this.trainingDataRepository.createQueryBuilder('td');

    const totalRecords = await query.getCount();

    // By quality level
    const byQuality = await query
      .select('td.qualityLevel', 'quality')
      .addSelect('COUNT(*)', 'count')
      .groupBy('td.qualityLevel')
      .getRawMany();

    // By extraction method
    const byMethod = await query
      .select('td.extractionMethod', 'method')
      .addSelect('COUNT(*)', 'count')
      .groupBy('td.extractionMethod')
      .getRawMany();

    // By bank
    const byBank = await query
      .select('td.bankName', 'bank')
      .addSelect('COUNT(*)', 'count')
      .where('td.bankName IS NOT NULL')
      .groupBy('td.bankName')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany();

    // Average confidence
    const avgConfidenceResult = await query
      .select('AVG(td.overallConfidence)', 'avg')
      .getRawOne();

    // Edited records count
    const editedRecords = await query
      .where('td.wasEdited = true')
      .getCount();

    // Valid for training count
    const validForTraining = await query
      .where('td.isValidForTraining = true')
      .getCount();

    return {
      totalRecords,
      byQuality: Object.fromEntries(
        byQuality.map(item => [item.quality || 'unknown', parseInt(item.count)]),
      ),
      byMethod: Object.fromEntries(
        byMethod.map(item => [item.method || 'unknown', parseInt(item.count)]),
      ),
      byBank: Object.fromEntries(
        byBank.map(item => [item.bank, parseInt(item.count)]),
      ),
      averageConfidence: parseFloat(avgConfidenceResult.avg) || 0,
      editedRecords,
      validForTraining,
    };
  }

  /**
   * Mark specific records as valid/invalid for training
   */
  async updateTrainingValidity(
    ids: string[],
    isValid: boolean,
  ): Promise<void> {
    await this.trainingDataRepository
      .createQueryBuilder()
      .update()
      .set({ isValidForTraining: isValid })
      .whereInIds(ids)
      .execute();

    this.logger.log(
      `Updated ${ids.length} records, isValidForTraining=${isValid}`,
    );
  }

  /**
   * Delete low quality training data
   */
  async deleteLowQualityData(minConfidence: number = 50): Promise<number> {
    const result = await this.trainingDataRepository
      .createQueryBuilder()
      .delete()
      .where('overallConfidence < :minConfidence', { minConfidence })
      .andWhere('wasEdited = false') // Keep edited data even if low confidence
      .execute();

    this.logger.log(
      `Deleted ${result.affected} low quality records (confidence < ${minConfidence})`,
    );

    return result.affected || 0;
  }
}
