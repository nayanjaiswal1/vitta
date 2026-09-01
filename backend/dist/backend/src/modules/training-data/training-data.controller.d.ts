import { TrainingDataService } from './training-data.service';
export declare class TrainingDataController {
    private readonly trainingDataService;
    constructor(trainingDataService: TrainingDataService);
    exportTrainingData(qualityLevel?: 'low' | 'medium' | 'high' | 'gold', minConfidence?: number, dateFrom?: string, dateTo?: string, bankName?: string, extractionMethod?: string, isValidForTraining?: boolean, wasEdited?: boolean): Promise<import("./training-data.service").TrainingDataExportFormat[]>;
    getStatistics(): Promise<{
        totalRecords: number;
        byQuality: Record<string, number>;
        byMethod: Record<string, number>;
        byBank: Record<string, number>;
        averageConfidence: number;
        editedRecords: number;
        validForTraining: number;
    }>;
    updateTrainingValidity(body: {
        ids: string[];
        isValid: boolean;
    }): Promise<{
        success: boolean;
        message: string;
    }>;
    deleteLowQualityData(minConfidence?: number): Promise<{
        success: boolean;
        deletedCount: number;
        message: string;
    }>;
}
