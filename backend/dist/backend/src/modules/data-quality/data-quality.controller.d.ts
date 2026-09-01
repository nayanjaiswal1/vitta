import { DataQualityService, CategorizationMetrics, CategoryMetrics, ValidationResult } from './data-quality.service';
declare class ValidateTransactionDto {
    amount: number;
    date: string;
    description: string;
    category?: string;
}
export declare class DataQualityController {
    private readonly dataQualityService;
    constructor(dataQualityService: DataQualityService);
    getMetrics(userId: string): Promise<CategorizationMetrics>;
    getMetricsByCategory(userId: string): Promise<CategoryMetrics[]>;
    validateTransaction(dto: ValidateTransactionDto): Promise<ValidationResult>;
}
export {};
