import { Repository } from 'typeorm';
import { BankStatementTrainingData } from '@/database/entities/bank-statement-training-data.entity';
export interface TrainingDataFilters {
    qualityLevel?: 'low' | 'medium' | 'high' | 'gold';
    minConfidence?: number;
    dateFrom?: Date;
    dateTo?: Date;
    bankName?: string;
    extractionMethod?: string;
    isValidForTraining?: boolean;
    wasEdited?: boolean;
}
export interface TrainingDataExportFormat {
    input: {
        rawText: string;
        tables?: any;
        metadata?: any;
    };
    output: any;
    groundTruth?: any;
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
export declare class TrainingDataService {
    private trainingDataRepository;
    private readonly logger;
    constructor(trainingDataRepository: Repository<BankStatementTrainingData>);
    exportTrainingData(filters?: TrainingDataFilters): Promise<TrainingDataExportFormat[]>;
    getStatistics(): Promise<{
        totalRecords: number;
        byQuality: Record<string, number>;
        byMethod: Record<string, number>;
        byBank: Record<string, number>;
        averageConfidence: number;
        editedRecords: number;
        validForTraining: number;
    }>;
    updateTrainingValidity(ids: string[], isValid: boolean): Promise<void>;
    deleteLowQualityData(minConfidence?: number): Promise<number>;
}
