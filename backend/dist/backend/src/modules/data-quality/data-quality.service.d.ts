import { Repository } from 'typeorm';
import { Transaction, AiCategorizationFeedback, Category } from '@database/entities';
import { z } from 'zod';
export declare const TransactionValidationSchema: z.ZodObject<{
    amount: z.ZodNumber;
    date: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    description: z.ZodString;
    category: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    date?: string;
    description?: string;
    amount?: number;
    category?: string;
}, {
    date?: string;
    description?: string;
    amount?: number;
    category?: string;
}>;
export type TransactionValidation = z.infer<typeof TransactionValidationSchema>;
export interface CategorizationMetrics {
    totalCategorized: number;
    autoCategorized: number;
    manualCategorized: number;
    highConfidenceCount: number;
    mediumConfidenceCount: number;
    lowConfidenceCount: number;
    accuracyRate: number;
    topCategories: Array<{
        category: string;
        categoryId: string;
        count: number;
        accuracy: number;
    }>;
}
export interface CategoryMetrics {
    categoryId: string;
    categoryName: string;
    totalTransactions: number;
    autoCategorized: number;
    manualCategorized: number;
    accuracy: number;
}
export interface ValidationResult {
    valid: boolean;
    errors: string[];
}
export declare class DataQualityService {
    private transactionRepository;
    private feedbackRepository;
    private categoryRepository;
    constructor(transactionRepository: Repository<Transaction>, feedbackRepository: Repository<AiCategorizationFeedback>, categoryRepository: Repository<Category>);
    getMetrics(userId: string): Promise<CategorizationMetrics>;
    getMetricsByCategory(userId: string): Promise<CategoryMetrics[]>;
    calculateAccuracy(userId: string, days?: number): Promise<number>;
    validateTransaction(data: unknown): ValidationResult;
    validateTransactionWithCategory(data: unknown): Promise<ValidationResult>;
}
