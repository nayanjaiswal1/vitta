import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Transaction, Category, Budget, Tag } from '@database/entities';
import { AutoCategorizeDto, ParseReceiptDto, DetectDuplicatesDto, GenerateInsightsDto, NaturalLanguageQueryDto, GenerateBudgetDto } from './dto/ai.dto';
import { CategoryRecalibrationSuggestions } from '../categories/dto/recalibration.dto';
export declare class AiService {
    private transactionRepository;
    private categoryRepository;
    private budgetRepository;
    private tagRepository;
    private configService;
    private readonly logger;
    private openai;
    private model;
    constructor(transactionRepository: Repository<Transaction>, categoryRepository: Repository<Category>, budgetRepository: Repository<Budget>, tagRepository: Repository<Tag>, configService: ConfigService);
    private sanitizeForPrompt;
    autoCategorize(userId: string, dto: AutoCategorizeDto): Promise<{
        suggestedCategory: string;
        categoryId: string;
        confidence: string;
    }>;
    parseReceipt(dto: ParseReceiptDto): Promise<{
        success: boolean;
        data: Record<string, unknown>;
    }>;
    extractTransactionData(fileBuffer: Buffer, mimeType: string): Promise<any>;
    detectDuplicates(userId: string, dto: DetectDuplicatesDto): Promise<{
        totalGroups: number;
        groups: {
            transactions: Array<{
                id: string;
                description: string;
                amount: number;
                date: Date;
                accountId: string;
                accountName: string;
                categoryId: string;
                categoryName: string;
                confidence: number;
            }>;
            confidence: number;
        }[];
    }>;
    private calculateDuplicateConfidence;
    private normalizeDescription;
    generateInsights(userId: string, dto: GenerateInsightsDto): Promise<{
        period: {
            startDate: string;
            endDate: string;
        };
        summary: {
            income: number;
            expenses: number;
            netCashFlow: number;
            savingsRate: number;
        };
        insights: string[];
        generatedAt: string;
    }>;
    processNaturalLanguageQuery(userId: string, dto: NaturalLanguageQueryDto): Promise<{
        query: string;
        answer: string;
        contextUsed: {
            transactionCount: number;
            dateRange: {
                from: string;
                to: string;
            };
        };
    }>;
    getSmartSuggestions(userId: string, limit?: number): Promise<{
        suggestions: string[];
        analysisDate: string;
        periodAnalyzed: {
            from: string;
            to: string;
        };
    }>;
    generateBudget(userId: string, dto: GenerateBudgetDto): Promise<{
        success: boolean;
        income: number;
        fixedExpenses: {
            savings: number;
            debt: number;
            regular: number;
            total: number;
        };
        availableForBudgets: number;
        budgets: any[];
        summary: unknown;
        recommendations: unknown;
        generatedAt: string;
    }>;
    generateTransactionDisplayName(userId: string, transactionId: string): Promise<{
        aiDisplayName: string;
        aiIconKey: string;
    }>;
    analyzeCategories(userId: string): Promise<CategoryRecalibrationSuggestions>;
    private checkOpenAIAvailability;
    private calculateStringSimilarity;
    private levenshteinDistance;
}
